"""Free text -> draft Intake. The draft must be confirmed (or edited) by the user before assessment."""
from __future__ import annotations

import json
import re

from ..intake import Intake, fit_assumptions, schema_for_prompt
from ..text import fit_text
from ..redact import redact
from .providers import Provider

PROMPT_VERSION = "extract-4"
SYSTEM = ("You convert a description of an AI agent use case into a JSON intake record for a governance rules engine. "
          "Use only the allowed values. Choose each value from the evidence in the text. "
          "Decide the agent type in this order: first test for an open / ambient agent (always on, starts its own tasks, "
          "standing goals, open channels, marketplace skills); only if it is not open, decide coding, platform or engineered "
          "from how it is built, and give agent_type_reason. Split money actions: commits_spend (orders, bids, contracts), "
          "issues_credit_refund (credits, refunds) and moves_money (pays out, transfers, charges a card), with any stated "
          "limit in money_limits. Set operates_critical_function only when the agent itself runs or materially affects an "
          "essential service; a telecom or utility customer-care agent does not. "
          "When the text gives no evidence for a value, say so in `assumptions` and choose the cautious value. "
          "Do not add read_only or write_internal to actions unless the text supports them (e.g. it reads records, "
          "or it updates internal systems); list only actions the text describes. "
          "The description must restate only facts in the text: put anything you infer (consequences, timing, gaps) in "
          "`assumptions`, never in the description. If you score D1-D10 dimensions, give a short verbatim quote from the text "
          "in dimension_evidence for every score of 2 or 3. Output JSON only, no prose.")


def _norm(t: str) -> str:
    return " ".join(re.sub(r"[^\w\s]", " ", t.lower()).split())


def enforce_evidence(d: Intake, text: str) -> list[str]:
    """Drop proposed D-scores of 2 or 3 that lack a verbatim quote from the text (the derived value is used instead).
    Returns the dimensions dropped."""
    src = _norm(text)
    dropped = []
    for k, v in list(d.dimensions.items()):
        if v < 2:
            continue
        q = _norm(d.dimension_evidence.get(k, ""))
        if not q or q not in src:
            dropped.append(k)
            d.dimensions.pop(k)
            d.dimension_evidence.pop(k, None)
    for k in list(d.dimension_evidence):
        if k not in d.dimensions:
            d.dimension_evidence.pop(k)
    if dropped:
        d.assumptions = fit_assumptions([f"dimensions = derived for {', '.join(dropped)}: proposed without a quote from the "
                                         "text"] + d.assumptions)
    return dropped


def draft_intake(text: str, provider: Provider | None = None, redact_terms: list[str] | None = None,
                 use_redaction: bool = False) -> tuple[Intake, dict]:
    """Return (draft_intake, info). Falls back to keyword heuristics when no provider is available
    or the LLM output cannot be parsed. info = {"method", "sent_text", "redactions", "raw"}."""
    sent, counts = (redact(text, redact_terms) if use_redaction else (text, {}))
    info = {"method": "heuristic", "sent_text": None, "redactions": counts, "raw": None}
    if provider is not None and provider.available:
        prompt = f"{schema_for_prompt()}\n\nUse case description:\n\"\"\"\n{sent}\n\"\"\""
        raw = provider.chat(SYSTEM, prompt)
        info.update(sent_text=sent, raw=raw)
        parsed = _parse_json(raw)
        if parsed is not None:
            try:
                parsed.pop("source_text", None)
                d = Intake.from_dict(parsed, strict=False)
                info["method"] = f"llm:{provider.cfg.name}"
                if not d.description:
                    d.description = text.strip()[:300]
                d.source_text = text
                info["evidence_dropped"] = enforce_evidence(d, text)
                return d, info
            except Exception:  # noqa: BLE001 - fall back to heuristics
                pass
    return heuristic_intake(text), info


def _parse_json(raw: str) -> dict | None:
    m = re.search(r"\{.*\}", raw or "", re.S)
    if not m:
        return None
    try:
        v = json.loads(m.group(0))
        return v if isinstance(v, dict) else None
    except json.JSONDecodeError:
        return None


_KW = {
    "actions": [
        ("moves_money", r"\b(pays?|paid|paying|payouts?|disburse\w*|transfers? (funds|money)|fund transfers?|upi payments?|"
                        r"saved card|corporate card|charges? (a|the|her|his|their) card|makes? payments?|payments? api|"
                        r"settles? (claims?|invoices?)|(schedules?|makes?|sends?|releases?|executes?) (\w+ )?payments?|payments? to (suppliers?|vendors?))\b"),
        ("commits_spend", r"\b((raises?|creates?|issues?|places?|approves?|cuts?|generates?) (\w+ )?(purchase orders?|pos?)\b|raises? (pos?|orders?)|places? (orders?|bids?)|orders? (\w+ )?(supplies|stock|parts)|"
                          r"orders? [\w ]{0,30}from (online )?(stores?|suppliers?)|bids?|bidding|accepts? quotes?|"
                          r"signs? contracts?|posts? (the |supplier )?invoices?|books? (travel|flights?|hotels?)|trading limit|spend limits?)\b"),
        ("issues_credit_refund", r"\b(refunds?|bill credits?|issues? credits?|goodwill (credits?|gestures?)|waives? (fees?|charges?)|"
                                 r"credit notes?)\b"),
        ("decisions_about_people", r"\b(hiring|recruit|candidate|screen\w* (cv|resume|applica)|loan|lending|underwrit|claims?\b|"
                                   r"eligib|approve or (reject|decline)|shortlist)\w*"),
        ("public_service_delivery", r"\b(citizen|public service|government service|scheme|welfare)\w*"),
        ("production_change", r"\b(production|deploy|restart|rollback|runbook|infrastructure remediation|sre|incident remediation|"
                              r"isolates? endpoints|disables? (user )?accounts|blocks? ip|revokes?|adjusts? (air conditioning|hvac|"
                              r"lighting|battery))\w*"),
        ("code_execution", r"\b(code|repository|repositories|repo|pull request|commit|script|terminal|shell|sql|dbt)\w*"),
        ("external_messages", r"\b(send|sends|sending|reply|replies|respond|responds|outreach|whatsapp|sms|chat with|"
                              r"answers? (customer|citizen|billing)|customer quer|submission to|submit\w* to)\w*"),
        ("write_internal", r"\b(update|create ticket|raises? tickets?|crm|record|write to|writes?|book meeting|schedule|posts?|"
                           r"cmdb)\w*"),
    ],
    "external_connections": [
        ("dpi", r"\b(dpi|aadhaar|upi|digilocker|account aggregator|ondc|digital public infrastructure)\b"),
        ("external_agents", r"\b(supplier agents?|other agents|their (own )?(\w+ )?agents|agent-to-agent|a2a|external agents?|"
                            r"other people's assistants|other vendors' agents)\b"),
        ("internet", r"\b(web|internet|browse|search online|online stores?|marketplace)\b"),
        ("third_party_apis", r"\b(api|saas|crm|erp|bureau|vendor system|sap|salesforce|workday|servicenow|snowflake|"
                             r"entra id|exchange|database)s?\b"),
    ],
}
# R2-2: telecom is a sector, not critical infrastructure; whether the agent OPERATES a critical function is a separate flag.
_SECTOR = [("pharma_life_sciences", r"\b(pharma\w*|pharmacovigilance|drug safety|life sciences|clinical trials?)\b"),
           ("telecom", r"\b(telecom\w*|telco|mobile operator|broadband|prepaid and postpaid)\b"),
           ("energy_utilities", r"\b(energy exchange|power (grid|market|trading|utility)|electricity|utilit(y|ies)|"
                                r"solar|battery storage|discom)\b"),
           ("health", r"\b(health|patient|hospital|clinic|cardiologist|doctor)\w*"),
           ("insurance", r"\binsur\w*"),
           ("bfsi", r"\b(bank(?! account)|lending|loan|credit (?!notes?)|nbfc|fintech|bfsi|payments company)\w*"),
           ("manufacturing", r"\b(manufactur\w*|factory|factories|plant floor)\b"),
           ("retail", r"\b(retail\w*|consumer goods|fmcg|e-?commerce|shopping malls?)\b"),
           ("education", r"\b(school|university|universities|students?|education\w*)\b"),
           ("hr", r"\b(hr|recruit|hiring|employee)\w*"),
           ("public_sector", r"\b(citizen|government|public sector|ministry|municipal)\w*"),
           ("critical_infrastructure", r"\b(critical infrastructure|water (treatment|supply)|air traffic|rail signalling|"
                                       r"defence systems?)\b"),
           ("technology", r"\b(software|saas|engineering|devops|sre|it operations|security provider)\b")]
# The agent controls or materially affects an essential service (not merely serves customers of one).
_CRITICAL = (r"\b(energy exchange|power (grid|market|exchange)|grid (operations|balancing|frequency)|scada|substations?|"
             r"network operations cent\w*|water (treatment|supply)|air traffic|rail signalling|dispatch\w* (power|battery)|"
             r"bids? [\w ]{0,40}(power|electricity|energy))")
_AMBIENT = [
    ("always_on", r"\b(always[- ]on|24/7|24x7|around the clock|round the clock|continuous(ly)?|every few minutes|runs all the time)\b"),
    ("self_initiated", r"\b(on its own|without asking|when it judges|its own initiative|proactive\w*|decides (itself|for itself)|"
                       r"acts? (on its own|without))"),
    ("standing_goals", r"\b(long[- ]term memory|standing (goals?|instructions?)|adjusts? its strategy|learns from|over time|"
                       r"ongoing goals?)\b"),
    ("open_channels", r"\b(email|whatsapp|telegram|slack|messages|other people's assistants|other vendors' agents)\b"),
    ("marketplace_skills", r"\b(marketplace|clawhub|install\w* (new )?(skills|plugins|tools)|community skills)\b"),
]
_AMOUNT = re.compile(r"(?:(inr|rs\.?|₹|usd|us\$|\$|eur|€|gbp|£|sgd|hkd)\s?(\d[\d,\.]*)\s?(k|lakh|lakhs|crore|million|m)?\b"
                     r"|(\d[\d,\.]*)\s?(k|lakh|lakhs|crore|million)?\s?(rupees|inr|usd|dollars|euros?))", re.I)
_CUR = {"inr": "INR", "rs": "INR", "₹": "INR", "rupees": "INR", "usd": "USD", "us$": "USD", "$": "USD",
        "dollars": "USD", "eur": "EUR", "€": "EUR", "euro": "EUR", "euros": "EUR", "gbp": "GBP", "£": "GBP", "sgd": "SGD",
        "hkd": "HKD"}
_MULT = {"k": 1e3, "lakh": 1e5, "lakhs": 1e5, "crore": 1e7, "million": 1e6, "m": 1e6}
_PER = [("PO", r"purchase orders?|\bpos?\b"), ("claim", r"claims?"), ("day", r"daily|per day|a day"), ("credit", r"credits?"),
        ("order", r"orders?")]


def money_limits_from_text(text: str, acts: list) -> dict:
    """{money action: {limit, currency, per}} for amounts stated as a limit ('up to', 'within', 'limit of') after a
    money action. The amount is tied to the nearest preceding money action."""
    t = text.lower()
    out: dict = {}
    money = [a for a in ("commits_spend", "issues_credit_refund", "moves_money") if a in acts]
    if not money:
        return out
    rx_by = dict(_KW["actions"])
    for m in _AMOUNT.finditer(t):
        cur = (m.group(1) or m.group(6) or "usd").lower().rstrip(".")
        cur = _CUR.get(cur, "USD")
        num = (m.group(2) or m.group(4) or "").replace(",", "").rstrip(".")
        try:
            val = float(num) * _MULT.get((m.group(3) or m.group(5) or "").lower(), 1)
        except ValueError:
            continue
        before = t[max(0, m.start() - 200): m.start()]
        if not re.search(r"(up to|within|limit of|limit|below|under|maximum of|max|cap of|capped at)\s*$", before.rstrip()[-30:] + " ".rstrip()):
            if not re.search(r"(up to|within|limit of|below|under|maximum of|capped at)\s+$", before[-25:]):
                continue
        best, pos = None, -1
        for a in money:
            for mm in re.finditer(rx_by[a], before):
                if mm.start() > pos:
                    best, pos = a, mm.start()
        best = best or money[-1]
        if best in out:
            continue
        ctx = before[-120:] + " " + t[m.end(): m.end() + 30]
        per = next((p for p, rx in _PER if re.search(rx, ctx)), "")
        out[best] = {"limit": val, "currency": cur, **({"per": per} if per else {})}
    return out


def ambient_signals(text: str) -> list:
    t = text.lower()
    return [k for k, rx in _AMBIENT if re.search(rx, t)]


def heuristic_intake(text: str) -> Intake:
    """Keyword-based offline draft. Deliberately cautious; the user is expected to review it."""
    t = text.lower()
    acts = [k for k, rx in _KW["actions"] if re.search(rx, t)] or ["read_only"]
    conns = [k for k, rx in _KW["external_connections"] if re.search(rx, t)]
    sector = next((k for k, rx in _SECTOR if re.search(rx, t)), "general")
    if re.search(r"\b(autonomous|on its own|without (human )?approval|automatically)\b", t):
        autonomy = "act_within_limits"
    elif re.search(r"\b(approv|review|human in the loop|recommend|suggest|draft)\w*", t):
        autonomy = "approve_each"
    else:
        autonomy = "act_within_limits" if set(acts) - {"read_only"} else "suggest"
    if re.search(r"\b(health|medical|biometric|aadhaar|financial|salary|credit score|children)\b", t):
        data = "sensitive_personal"
    elif re.search(r"\b(customer|candidate|citizen|personal|employee|applicant|patient)s?\b", t):
        data = "personal"
    else:
        data = "confidential"
    if re.search(r"\b(citizens|millions|nationwide)\b", t):
        users = "citizens_at_scale"
    elif re.search(r"\b(customers|public|applicants|candidates|prospects)\b", t):
        users = "external_large"
    elif re.search(r"\b(suppliers|vendors|partners)\b", t):
        users = "external_small"
    else:
        users = "internal_large"
    money = set(acts) & {"moves_money", "commits_spend"}
    rev = "irreversible" if (money or re.search(r"\b(isolat|revok|disabl|submi|deploy)\w*", t)) and autonomy != "approve_each" \
        else ("reversible" if acts == ["read_only"] else "partly_reversible")
    from ..intake import is_ambient
    signals = ambient_signals(text)
    m_open = re.search(r"\b(hermes|openclaw|open ?claw|ambient|open[- ]source autonomous|always[- ]on (\w+ )?agent|self[- ]directed)\b", t)
    m_plat = re.search(r"\b(copilot studio|agentforce|servicenow ai agents?|joule|workday'?s? ai agents?|no[- ]code|low[- ]code|"
                       r"gpt builder|custom gpts?|agent builder|built in the (ui|platform)|platform agent)\b", t)
    m_code = re.search(r"\b(coding agent|claude code|copilot coding agent|cursor agent|codex)\b", t)
    m_eng = re.search(r"\b(langgraph|langchain|crewai|autogen|agents? sdk|semantic kernel|llamaindex|framework|multi-agent)\b", t)
    if is_ambient(signals) or m_open:
        agent = "open"
        reason = (f"open / ambient signals: {', '.join(signals)}" if is_ambient(signals) else f"named as '{m_open.group(0)}'") + \
            " (tested before the build method)"
    elif m_plat:
        agent, reason = "platform", f"built on an AI platform ('{m_plat.group(0)}')"
    elif m_code:
        agent, reason = "coding", f"a coding agent ('{m_code.group(0)}')"
    elif m_eng:
        agent, reason = "engineered", f"built with code and an agent framework ('{m_eng.group(0)}')"
    elif "code_execution" in acts and "production_change" not in acts:
        agent, reason = "coding", "runs code without changing production (keyword fallback)"
    elif re.search(r"\b(chat|assistant|copilot|chatbot)\b", t) or "public_service_delivery" in acts or acts == ["read_only"]:
        agent, reason = "platform", "a chat assistant (keyword fallback)"
    else:
        agent, reason = "engineered", "no platform, coding or open signals (keyword fallback)"
    provider = bool(re.search(r"\b(we (sell|offer|provide|license)|our (product|platform|marketplace|saas)|for (our )?clients|to other (organisations|organizations|companies)|white[- ]label|resell)\b", t))
    own_use = bool(re.search(r"\b(in[- ]house|internal(ly)?|our own (team|staff|employees|operations)|we (also )?use it)\b", t))
    role = "both" if provider and own_use else ("provider" if provider else "deployer")
    juris = ["IN"] + (["EU"] if re.search(r"\b(eu|europe|gdpr)\b", t) else []) + (["SG"] if "singapore" in t else []) + (["HK"] if "hong kong" in t else [])
    lines = [x.strip() for x in text.strip().split("\n") if x.strip()]
    first = (lines[0][:80] if lines else "") or "Unnamed use case"
    body = " ".join(lines[1:]) if len(lines) > 1 else (lines[0] if lines else "")
    from ..domains import infer_domain
    crit = bool(re.search(_CRITICAL, t)) or sector == "critical_infrastructure"
    assumptions = []
    if crit:
        assumptions.append("operates_critical_function = true: the text describes operating an essential service; confirm.")
    limits = money_limits_from_text(text, acts)
    for a_ in sorted(money):
        if a_ not in limits:
            assumptions.append(f"money_limits = none for {a_}: no limit is stated; band 1 (USD 1k-25k) is assumed.")
    return Intake(name=first, description=_short(body), agent_type=agent, role=role, autonomy=autonomy, actions=acts,
                  data_sensitivity=data, sector=sector, users_affected=users, external_connections=conns,
                  reversibility=rev, vendor_model=True, jurisdictions=juris, domain=infer_domain(text),
                  operates_critical_function=crit, money_limits=limits, ambient_signals=signals,
                  agent_type_reason=fit_text(reason, 200), assumptions=fit_assumptions(assumptions),
                  source_text=text).validate()


def _short(s: str, limit: int = 320) -> str:
    """Whole sentences up to `limit` (R2-5: never mid-word, never an ellipsis)."""
    return fit_text(s, limit)
