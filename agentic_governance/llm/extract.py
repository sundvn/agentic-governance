"""Free text -> draft Intake. The draft must be confirmed (or edited) by the user before assessment."""
from __future__ import annotations

import json
import re

from ..intake import Intake, schema_for_prompt
from ..redact import redact
from .providers import Provider

PROMPT_VERSION = "extract-3"
SYSTEM = ("You convert a description of an AI agent use case into a JSON intake record for a governance rules engine. "
          "Use only the allowed values. Choose each value from the evidence in the text. "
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
        d.assumptions = (d.assumptions + [f"{', '.join(dropped)}: proposed without a quote from the text; the derived score is used"])[:8]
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
        ("payments", r"\b(pay|payment|invoice|refund|disburse|transfer|upi|purchase order|accounts payable)\w*"),
        ("decisions_about_people", r"\b(hiring|recruit|candidate|screen\w* (cv|resume|applica)|credit|loan|lending|underwrit|claim|eligib|benefit|approve or (reject|decline))\w*"),
        ("public_service_delivery", r"\b(citizen|public service|government service|scheme|welfare)\w*"),
        ("production_change", r"\b(production|deploy|restart|rollback|runbook|infrastructure|sre|incident remediation)\w*"),
        ("code_execution", r"\b(code|repository|repo|pull request|commit|script|terminal|shell)\w*"),
        ("external_messages", r"\b(send|sends|sending|reply|replies|respond|responds|outreach|whatsapp|sms|chat with|answers? (customer|citizen)|customer quer)\w*"),
        ("write_internal", r"\b(update|create ticket|crm|record|write to|book meeting|schedule)\w*"),
    ],
    "external_connections": [
        ("dpi", r"\b(dpi|aadhaar|upi|digilocker|account aggregator|ondc|digital public infrastructure)\b"),
        ("external_agents", r"\b(supplier agents?|other agents|their agents|agent-to-agent|a2a|external agents?)\b"),
        ("internet", r"\b(web|internet|browse|search online)\b"),
        ("third_party_apis", r"\b(api|saas|crm|erp|bureau|vendor system)s?\b"),
    ],
}
_SECTOR = [("bfsi", r"\b(bank|lending|loan|credit|nbfc|fintech|bfsi)\w*"), ("insurance", r"\binsur\w*"), ("hr", r"\b(hr|recruit|hiring|employee)\w*"),
           ("public_sector", r"\b(citizen|government|public sector|ministry|municipal)\w*"), ("health", r"\b(health|patient|hospital|clinic)\w*"),
           ("critical_infrastructure", r"\b(power grid|telecom network|critical infrastructure)\b"), ("technology", r"\b(software|engineering|devops|sre|it operations)\b")]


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
    rev = "irreversible" if "payments" in acts and autonomy != "approve_each" else ("reversible" if acts == ["read_only"] else "partly_reversible")
    if re.search(r"\b(hermes|openclaw|open ?claw|ambient|open[- ]source autonomous|personal agent|always[- ]on agent|self[- ]directed)\b", t):
        agent = "open"
    elif re.search(r"\b(copilot studio|agentforce|no[- ]code|low[- ]code|gpt builder|custom gpts?|agent builder|built in the (ui|platform)|platform agent)\b", t):
        agent = "platform"
    elif re.search(r"\b(langgraph|langchain|crewai|autogen|agents? sdk|semantic kernel|llamaindex|framework)\b", t):
        agent = "engineered"
    elif "code_execution" in acts and "production_change" not in acts:
        agent = "coding"
    elif re.search(r"\b(chat|assistant|copilot|chatbot)\b", t) or "public_service_delivery" in acts or acts == ["read_only"]:
        agent = "platform"
    else:
        agent = "engineered"
    provider = bool(re.search(r"\b(we (sell|offer|provide|license)|our (product|platform|marketplace|saas)|for (our )?clients|to other (organisations|organizations|companies)|white[- ]label|resell)\b", t))
    own_use = bool(re.search(r"\b(in[- ]house|internal(ly)?|our own (team|staff|employees|operations)|we (also )?use it)\b", t))
    role = "both" if provider and own_use else ("provider" if provider else "deployer")
    juris = ["IN"] + (["EU"] if re.search(r"\b(eu|europe|gdpr)\b", t) else []) + (["SG"] if "singapore" in t else []) + (["HK"] if "hong kong" in t else [])
    lines = [x.strip() for x in text.strip().split("\n") if x.strip()]
    first = (lines[0][:80] if lines else "") or "Unnamed use case"
    body = " ".join(lines[1:]) if len(lines) > 1 else (lines[0] if lines else "")
    return Intake(name=first, description=_short(body), agent_type=agent, role=role, autonomy=autonomy, actions=acts,
                  data_sensitivity=data, sector=sector, users_affected=users, external_connections=conns,
                  reversibility=rev, vendor_model=True, jurisdictions=juris,
                  source_text=text).validate()


def _short(s: str, limit: int = 320) -> str:
    if len(s) <= limit:
        return s
    cut = s.rfind(". ", 0, limit)
    return s[: cut + 1] if cut > 80 else s[:limit].rsplit(" ", 1)[0] + "…"
