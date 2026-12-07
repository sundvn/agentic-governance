"""Deterministic rules engine: Intake -> Assessment. No LLM involved.

Scoring follows the D1-D10 spirit of the NASSCOM tiering (autonomy, impact, reversibility,
scale, users, data, tools, environment, sector, consequences), simplified to seven factors
plus floors for situations that always need more scrutiny. Thresholds are in one place
(THRESHOLDS, FLOORS) so that a fork can recalibrate them.
"""
from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field

from . import data as D
from . import context as C
from .intake import AGENT_TYPES, ROLES, Intake

W_AUTONOMY = {"suggest": 0, "approve_each": 1, "act_within_limits": 2, "fully_autonomous": 3}
W_ACTION = {"read_only": 0, "write_internal": 1, "external_messages": 1, "code_execution": 2,
            "production_change": 2, "payments": 3, "decisions_about_people": 3, "public_service_delivery": 3}
W_DATA = {"public": 0, "internal": 0, "confidential": 1, "personal": 1, "sensitive_personal": 2}
W_SECTOR = {"general": 0, "technology": 0, "hr": 1, "bfsi": 2, "insurance": 2, "health": 2,
            "public_sector": 2, "critical_infrastructure": 3}
W_USERS = {"internal_small": 0, "internal_large": 1, "external_small": 1, "external_large": 2, "citizens_at_scale": 3}
W_CONN = {"internet": 1, "third_party_apis": 1, "external_agents": 2, "dpi": 2}
W_REV = {"reversible": 0, "partly_reversible": 1, "irreversible": 2}
THRESHOLDS = [(4, 1), (8, 2), (12, 3)]  # score <= limit -> tier; above the last -> 4

DISTINCTIVE = {"payments", "decisions_about_people", "public_service_delivery", "production_change", "code_execution"}
REGULATED = {"hr", "bfsi", "insurance", "health", "public_sector", "critical_infrastructure"}
ACTING = {"act_within_limits", "fully_autonomous"}


@dataclass
class Assessment:
    intake: dict
    tier: int
    tier_name: str
    score: int
    breakdown: dict
    tier_reasons: list
    categories: list            # [{id, name, weight}]
    steps: list                 # must-have controls as steps [{id, title, family, step, why}]
    also_applies: list          # all other applicable controls [{id, title}] (full list; JSON export)
    cf: list                    # [{code, name}]
    approver: str
    owner: str
    role_duties: dict           # role -> [control ids]
    reporting: str
    audit: str
    hooks_india: list           # [{src, label, url, text}]
    hooks_global: list
    red_flags: list
    stop: str
    closest_guide: dict | None
    data_sha256: str = ""
    warnings: list = field(default_factory=list)
    agent_focus: str = ""          # one line on what this agent type changes
    role_framing: str = ""         # provider / deployer framing
    role_obligations: list = field(default_factory=list)   # [{who, text, gc, src}]
    trustable: list = field(default_factory=list)          # [{id, letter, name, kind, line, score}]
    guide_used: str = ""           # name of the curated guide that supplied steps, owners and hooks
    also_applies_shown: list = field(default_factory=list)  # top ALSO_CAP of also_applies, ranked by top-risk overlap (rendered)
    annex_iii: list = field(default_factory=list)          # [{point, area, definitive}] EU AI Act Annex III areas (EU in scope)

    def to_dict(self) -> dict:
        return asdict(self)


# ---------------------------------------------------------------- tier

def score_tier(i: Intake) -> tuple[int, int, dict, list]:
    b = {
        "Autonomy": W_AUTONOMY[i.autonomy],
        "Actions / tools": max(W_ACTION[a] for a in i.actions),
        "Data sensitivity": W_DATA[i.data_sensitivity],
        "Sector": W_SECTOR[i.sector],
        "Users affected / scale": W_USERS[i.users_affected],
        "External connections": max([W_CONN[c] for c in i.external_connections] or [0]),
        "Reversibility": W_REV[i.reversibility],
    }
    score = sum(b.values())
    tier = next((t for lim, t in THRESHOLDS if score <= lim), 4)
    reasons = [f"Score {score}/18 across seven factors gives Tier {tier}."]

    def floor(min_tier: int, why: str) -> None:
        nonlocal tier
        if tier < min_tier:
            tier = min_tier
            reasons.append(f"Raised to Tier {min_tier}: {why}.")

    acts = set(i.actions)
    conns = set(i.external_connections)
    if "decisions_about_people" in acts:
        floor(3, "it makes or shapes decisions about people")
    if "dpi" in conns:
        floor(3, "it connects to digital public infrastructure")
    if i.reversibility == "irreversible" and i.autonomy in ACTING:
        floor(3, "it can take irreversible actions without per-action approval")
    if i.sector == "critical_infrastructure" and i.autonomy in ACTING:
        floor(4, "it acts autonomously in critical infrastructure")
    if "payments" in acts and i.autonomy == "fully_autonomous":
        floor(4, "it moves money with broad discretion")
    if "dpi" in conns and i.users_affected == "citizens_at_scale" and i.autonomy in ACTING:
        floor(4, "it acts for citizens at scale through DPI without per-action approval")
    for min_tier, why in C.type_floor(i.agent_type, i.autonomy, acts, i.role, i.users_affected):
        floor(min_tier, why)
    return tier, score, b, reasons


# ---------------------------------------------------------------- categories

def rank_categories(i: Intake, top: int = 6) -> list:
    w = {n: 0 for n in range(1, 19)}

    def add(*pairs):
        for n, v in pairs:
            w[n] += v

    add((14, 1), (2, 1))
    acts, conns = set(i.actions), set(i.external_connections)
    if i.autonomy in ACTING:
        add((12, 2), (13, 1))
    if i.autonomy == "fully_autonomous":
        add((7, 2))
    if "payments" in acts:
        add((13, 2), (6, 2), (15, 1), (1, 1), (17, 1))
    if "external_messages" in acts:
        add((8, 2), (18, 1), (17, 1))
    if "code_execution" in acts:
        add((6, 2), (16, 2), (10, 1), (11, 1), (5, 1))
    if "production_change" in acts:
        add((10, 2), (13, 1), (16, 1), (6, 1), (7, 1))
    if "decisions_about_people" in acts:
        add((13, 2), (4, 2), (3, 1), (18, 1), (12, 1), (17, 1))
    if "public_service_delivery" in acts:
        add((13, 2), (8, 1), (18, 1))
    if "write_internal" in acts:
        add((6, 1), (9, 1))
    if "read_only" in acts:
        add((3, 2), (4, 1), (17, 1))
    if i.data_sensitivity in ("personal", "sensitive_personal"):
        add((3, 2), (18, 1), (11, 1))
    if "external_agents" in conns:
        add((1, 2), (11, 1), (8, 1))
    if "dpi" in conns:
        add((1, 2), (16, 2), (11, 1))
    if conns & {"internet", "third_party_apis"}:
        add((11, 1), (3, 1))
    if i.vendor_model:
        add((5, 1), (10, 1))
    add(*C.TYPE_PROFILE[i.agent_type]["cats"])
    if i.role in ("provider", "both"):
        add((5, 1), (17, 1), (14, 1))   # capability claims, honest reporting to deployers, downstream governance
    if i.role in ("deployer", "both"):
        add((12, 1), (13, 1))           # oversight in use, impact on the people affected
    ranked = sorted(w.items(), key=lambda kv: (-kv[1], kv[0]))[:top]
    det = D.risk_details()
    return [{"id": n, "name": D.category_name(n), "weight": v, "question": det.get(n, {}).get("question", ""),
             "examples": det.get(n, {}).get("failureTypes", [])[:3]} for n, v in ranked if v > 0]


def cf_entry(code: str, tier: int) -> dict:
    """A technical control family with its purpose and what it expects at this tier."""
    d = D.cf_details().get(code, {})
    ladder = d.get("tierLadder", [])
    return {"code": code, "name": D.cf_name(code), "purpose": d.get("purpose", ""), "owner": d.get("owner", ""),
            "nature": d.get("nature", ""), "at_tier": ladder[tier - 1] if len(ladder) >= tier else ""}


# ---------------------------------------------------------------- controls

def _conditions(i: Intake, tier: int) -> dict:
    """Return {control_id: (include: bool, why: str)} for controls with special rules."""
    acts, conns = set(i.actions), set(i.external_connections)
    personal = i.data_sensitivity in ("personal", "sensitive_personal")
    vendor = i.vendor_model or bool(conns & {"third_party_apis", "external_agents"})
    high_risk_like = bool(acts & {"decisions_about_people", "public_service_delivery"}) or i.sector in REGULATED
    people = bool(acts & {"decisions_about_people", "public_service_delivery"})
    external = i.users_affected.startswith("external") or i.users_affected == "citizens_at_scale" or "external_messages" in acts
    facing = C.people_facing(i)
    prov = i.role in ("provider", "both")
    out = {
        "GC-3.1": (vendor and tier >= 1, "third-party model, platform or APIs are used"),
        "GC-3.2": (vendor and tier >= 1, "third-party model, platform or APIs are used"),
        "GC-3.3": (vendor and tier >= 3, "vendor dependency at Tier 3+"),
        "GC-3.4": (tier >= 3 and (vendor or "payments" in acts), "agent-caused loss may need insurance cover"),
        "GC-6.4": ("dpi" in conns, "connects to digital public infrastructure"),
        "GC-7.4": ("EU" in i.jurisdictions and high_risk_like, "possible EU AI Act high-risk use"),
        # People-facing controls apply only when external or affected persons exist (internal tools excluded).
        "GC-9.1": ((facing and tier >= 1) or prov, "people outside the team deal with it or are affected by it"
                   if facing else "providers tell deployers what the agent is and does"),
        "GC-9.2": (facing and (external or people or tier >= 2), "affects people who need a route to a human and redress"),
        "GC-9.3": (facing and personal, "personal data of affected people is processed"),
        "GC-9.4": (facing and tier >= 3, "affected people may need remediation at Tier 3+"),
        "GC-10.1": (bool(conns & {"external_agents", "dpi"}), "interacts with external agents or DPI"),
        "GC-10.4": ((tier >= 3 and (i.sector in {"bfsi", "insurance", "critical_infrastructure", "public_sector"} or "dpi" in conns)) or tier >= 4,
                     "banking, fintech or DPI sector exposure"),
        "GC-1.4": (tier >= 3 or people, "affects people's rights or access to services"),
        "GC-7.2": (tier >= 3 or people, "affects people's rights or access to services"),
        "GC-5.3": (tier >= 2 or bool(conns & {"dpi", "internet", "external_agents"}) or bool(acts & {"code_execution", "production_change"}),
                    "can reach external or live systems"),
    }
    return out


def select_controls(i: Intake, tier: int, cats: list) -> tuple[list, list]:
    cond = _conditions(i, tier)
    top = {c["id"] for c in cats}
    chosen = []
    for c in D.controls():
        if c["id"] in cond:
            inc, why = cond[c["id"]]
            if not inc:
                continue
        else:
            if c["minTier"] > tier:
                continue
            why = f"expected from Tier {c['minTier']}"
        overlap = len(top & set(c["riskRefs"]))
        rel = overlap * 2 + (2 if c["id"] in cond else 0) + (1 if c["minTier"] == tier else 0) + (1 if c["minTier"] == 1 else 0)
        chosen.append((rel, c, why))
    forced = {cid: f"relevant to {C.AGENT_LABEL[i.agent_type]} agents" for cid in C.TYPE_PROFILE[i.agent_type]["gc"]}
    forced.update({cid: f"{i.role} duty" if i.role != "both" else "provider and deployer duty" for cid in C.ROLE_GC[i.role]})
    have = {t[1]["id"] for t in chosen}
    for cid, why in forced.items():
        if cid in have or (cid in cond and not cond[cid][0]):
            continue
        c = D.control(cid)
        chosen.append((1, c, why))
    chosen.sort(key=lambda t: (-t[0], t[1]["id"]))
    n_steps = {1: 5, 2: 7, 3: 8, 4: 9}[tier]
    pinned = priority_controls(i, tier)
    by_id = {t[1]["id"]: t for t in chosen}
    steps_c = [by_id[cid] for cid in pinned if cid in by_id][:n_steps]
    for t in chosen:
        if len(steps_c) >= n_steps:
            break
        if t not in steps_c:
            steps_c.append(t)
    steps_c.sort(key=lambda t: _id_key(t[1]["id"]))
    steps = [{"id": c["id"], "title": c["title"], "family": c["family"], "step": _first_sentence(c["statement"]), "why": why,
              "evidence": c.get("evidence", "")} for _r, c, why in steps_c]
    ids = {s["id"] for s in steps}
    also = [{"id": c["id"], "title": c["title"]} for _r, c, _w in sorted(chosen, key=lambda t: _id_key(t[1]["id"])) if c["id"] not in ids]
    return steps, also


ALSO_CAP = 8   # "also applies" items shown on the reports; the full list stays in the JSON export


def rank_also(also: list, cats: list, cap: int = ALSO_CAP) -> list:
    """Rank other applicable controls by overlap with the top risks (weighted by rank), then by id; keep `cap`."""
    weight = {c["id"]: len(cats) - n for n, c in enumerate(cats)}

    def key(x):
        c = D.control(x["id"]) or {}
        return (-sum(weight.get(r, 0) for r in c.get("riskRefs", [])), _id_key(x["id"]))
    return sorted(also, key=key)[:cap]


# Controls that matter most for a given trait, in priority order. Accountability (GC-2.1, GC-2.3)
# and the regulatory clock (GC-5.2) always come first.
TRAIT_PRIORITY = {
    "dpi": ["GC-6.4", "GC-5.3", "GC-8.3", "GC-9.2"],
    "payments": ["GC-1.2", "GC-10.1", "GC-4.3", "GC-6.2", "GC-3.4"],
    "decisions_about_people": ["GC-1.4", "GC-7.2", "GC-9.2", "GC-9.1", "GC-6.2"],
    "public_service_delivery": ["GC-9.1", "GC-9.2", "GC-1.4"],
    "production_change": ["GC-1.2", "GC-4.2", "GC-4.3", "GC-5.1", "GC-1.5"],
    "code_execution": ["GC-1.3", "GC-3.1", "GC-4.1", "GC-5.3", "GC-10.3"],
    "external_messages": ["GC-9.1", "GC-1.3", "GC-9.3", "GC-9.2"],
    "external_agents": ["GC-10.1"],
    "read_only": ["GC-1.3", "GC-1.5", "GC-8.1", "GC-9.1"],
    "write_internal": ["GC-1.3", "GC-8.1"],
}


def priority_controls(i: Intake, tier: int) -> list:
    order = ["GC-2.1", "GC-2.3", "GC-5.2"]
    if tier >= 4:
        order.append("GC-6.3")
    for cid in C.TYPE_PROFILE[i.agent_type]["gc"][:2] + C.ROLE_GC[i.role][:2]:
        if cid not in order:
            order.append(cid)
    traits = (["dpi"] if "dpi" in i.external_connections else []) + \
        [a for a in ["payments", "decisions_about_people", "public_service_delivery", "production_change",
                     "code_execution", "external_messages", "write_internal", "read_only"] if a in i.actions] + \
        (["external_agents"] if "external_agents" in i.external_connections else [])
    lists = [TRAIT_PRIORITY[t] for t in traits]
    # interleave so each trait gets its top controls in
    for k in range(max([len(x) for x in lists] or [0])):
        for lst in lists:
            if k < len(lst) and lst[k] not in order:
                order.append(lst[k])
    if i.vendor_model and "GC-3.2" not in order:
        order.append("GC-3.2")
    return order


def _id_key(cid: str) -> tuple:
    a, b = cid.replace("GC-", "").split(".")
    return int(a), int(b)


_SENT_END = re.compile(r"(?<!e\.g)(?<!i\.e)(?<!Art)(?<!etc)\.\s+(?=[A-Z])")


def _first_sentence(s: str) -> str:
    m = _SENT_END.search(s)
    return s if not m else s[: m.start() + 1]


def cf_triggers(i: Intake) -> dict:
    """CF families raised by something specific to this use case -> why. These are 'elevated';
    families that apply because of the tier, agent type, role or as a floor are 'baseline'."""
    acts, conns = set(i.actions), set(i.external_connections)
    out: dict = {}

    def add(codes, why):
        for c in codes:
            out.setdefault(c, why)
    if i.autonomy in ACTING:
        add(["CF-9", "CF-11"], "acts without per-action approval")
    if "payments" in acts:
        add(["CF-3", "CF-8", "CF-9"], "moves money")
    if "production_change" in acts:
        add(["CF-3", "CF-8", "CF-9", "CF-13"], "changes production systems")
    if acts & {"decisions_about_people", "public_service_delivery"}:
        add(["CF-9", "CF-12", "CF-8"], "decides about people or delivers public services")
    if "code_execution" in acts:
        add(["CF-4", "CF-5", "CF-6", "CF-7"], "runs code or commands")
    if conns & {"internet", "dpi"}:
        add(["CF-6"], "reaches the internet or DPI")
    if conns & {"external_agents", "dpi"}:
        add(["CF-2"], "interacts with external agents or DPI")
    if "external_messages" in acts:
        add(["CF-8"], "sends messages outside the organisation")
    if i.data_sensitivity == "sensitive_personal":
        add(["CF-4", "CF-10"], "handles sensitive personal data")
    if i.agent_type == "open":
        add(["CF-7", "CF-5", "CF-13"], "open / ambient agent with third-party skills")
    return out


def select_cf(i: Intake, tier: int, steps: list, cats: list | None = None) -> list:
    """Technical control families at this tier's depth, each marked baseline or elevated (elevated first)."""
    codes = set()
    for s in steps:
        codes.update(D.control(s["id"])["cfLinks"])
    acts = set(i.actions)
    codes.update({"CF-1", "CF-10"})
    if i.autonomy in ACTING or tier >= 3:
        codes.update({"CF-9", "CF-11"})
    if acts & {"payments", "production_change", "write_internal", "decisions_about_people", "public_service_delivery"}:
        codes.update({"CF-3", "CF-8"})
    if "code_execution" in acts:
        codes.update({"CF-4", "CF-5", "CF-6", "CF-7"})
    conns = set(i.external_connections)
    if conns & {"internet", "dpi"}:
        codes.add("CF-6")
    if conns & {"external_agents", "dpi"}:
        codes.add("CF-2")
    if tier >= 3:
        codes.update({"CF-12", "CF-13"})
    codes.update(C.TYPE_PROFILE[i.agent_type]["cf"])
    codes.update(C.ROLE_CF[i.role])
    trig = {c: w for c, w in cf_triggers(i).items() if c in codes}   # marks, never adds
    order = [c["code"] for c in D.cf_families()]
    out = []
    for c in order:
        if c in codes:
            e = cf_entry(c, tier)
            e["elevated"] = c in trig
            e["why"] = trig.get(c, "baseline at this tier")
            out.append(e)
    return sorted(out, key=lambda e: (not e["elevated"], order.index(e["code"])))


# ---------------------------------------------------------------- hooks, flags, stop

# Sources used by hooks that are not in the site's GOV_SOURCES list (kept here so the TSX stays the
# single source for the synced data). Point numbers checked against the AI Act text (Regulation (EU) 2024/1689).
EXTRA_SOURCES = {
    "EUANNEX3": {"label": "EU AI Act Annex III High-risk AI systems (Art. 6(2))", "url": "https://artificialintelligenceact.eu/annex/3/"},
    "EU86": {"label": "EU AI Act Art. 86 Right to explanation of individual decision-making", "url": "https://artificialintelligenceact.eu/article/86/"},
}


def _hook(key: str, text: str) -> dict:
    s = D.sources().get(key) or EXTRA_SOURCES.get(key, {})
    return {"src": key, "label": s.get("label", ""), "url": s.get("url", ""), "text": text}


def _text_hook(text: str) -> dict:
    return {"src": "", "label": "", "url": "", "text": text}


def annex_iii(i: Intake) -> list[dict]:
    """EU AI Act Annex III areas this use case falls in (only when the EU is in scope).
    definitive=True: the intake alone places it in the area. definitive=False: it depends on a fact the intake
    does not capture (e.g. whether insurance decisions are life / health pricing)."""
    if "EU" not in i.jurisdictions:
        return []
    acts = set(i.actions)
    people = "decisions_about_people" in acts
    out = []
    if i.sector == "hr" and people:
        if i.users_affected.startswith("external"):
            out.append({"point": "4(a)", "area": "recruitment or selection of natural persons, including filtering applications and evaluating candidates", "definitive": True})
        else:
            out.append({"point": "4(b)", "area": "decisions on work-related relationships, task allocation or performance monitoring", "definitive": True})
    if i.sector == "bfsi" and people:
        out.append({"point": "5(b)", "area": "creditworthiness or credit scoring of natural persons (fraud detection is excluded)", "definitive": True})
    if i.sector == "public_sector" and acts & {"public_service_delivery", "decisions_about_people"}:
        out.append({"point": "5(a)", "area": "eligibility for essential public assistance benefits and services", "definitive": True})
    if i.sector == "insurance" and people:
        out.append({"point": "5(c)", "area": "risk assessment and pricing of natural persons in life and health insurance", "definitive": False})
    return out


def regulatory_hooks(i: Intake, tier: int) -> tuple[list, list]:
    acts, conns = set(i.actions), set(i.external_connections)
    personal = i.data_sensitivity in ("personal", "sensitive_personal")
    people = bool(acts & {"decisions_about_people", "public_service_delivery"})
    india, glob = [], []
    india.append(_hook("CERTDIR", "CERT-In Directions: report cyber incidents within 6 hours of noticing; keep logs for a rolling 180 days."))
    if personal:
        india.append(_hook("DPDP", "DPDP Act and Rules 2025: notice, consent, data-principal rights and breach intimation."))
    # Sector regulators, triggered by sector.
    if i.sector == "bfsi":
        india.append(_hook("RBI", "RBI FREE-AI Committee report: board AI policy and incident reporting (committee report, not a directive)."))
        india.append(_text_hook("SEBI, if you are a securities-market intermediary: report AI/ML systems you use or offer (2019 circular) "
                                "and track its proposed guidelines on responsible AI/ML use (consultation, June 2025)."))
    if i.sector == "insurance":
        india.append(_text_hook("IRDAI: claims settlement and policyholder grievance redress rules, and the Information and Cyber Security "
                                "Guidelines 2023 (sector regulator)."))
    if i.sector == "health":
        india.append(_text_hook("ICMR Ethical Guidelines for Application of AI in Biomedical Research and Healthcare (2023): consent, "
                                "safety, accountability and human oversight of clinical use."))
    if i.sector == "critical_infrastructure":
        india.append(_text_hook("NCIIPC: if the systems are notified as protected systems under IT Act s.70A, follow NCIIPC "
                                "controls and reporting for critical information infrastructure."))
    if tier >= 3 or acts & {"code_execution", "production_change"}:
        india.append(_hook("CERTAUD", "CERT-In AI security auditing guidelines: test permission overreach, approval bypass and emergency stop."))
    if "dpi" in conns:
        india.append(_hook("OPED2", "IIT Madras experts (op-ed) recommend independent verification of DPI-connected agents and provider incident reporting."))
    india.append(_hook("MEITY", "India AI Governance Guidelines (MeitY): accountability, audit trails and grievance redress."))
    j = set(i.jurisdictions)
    high_risk_like = people or i.sector in {"hr", "bfsi", "insurance", "public_sector", "critical_infrastructure"}
    if "EU" in j:
        areas = annex_iii(i)
        definitive = [x for x in areas if x["definitive"]]
        deployer, provider = i.role in ("deployer", "both"), i.role in ("provider", "both")
        if definitive:
            pts = ", ".join(f"point {x['point']} ({x['area']})" for x in definitive)
            glob.append(_hook("EUANNEX3", f"EU AI Act Annex III {pts}: this use is high-risk (Art. 6(2))."))
            employment = any(x["point"].startswith("4") for x in definitive)
            if deployer:
                glob.append(_hook("EU26", "EU AI Act Art. 26 deployer duties apply: use it per the provider's instructions; assign competent "
                                          "human oversight with authority to stop it; keep input data relevant; monitor it, inform the provider "
                                          "and suspend use on risk; keep logs at least 6 months; inform people subject to its decisions"
                                  + ("; inform workers' representatives before workplace use." if employment else ".")))
                glob.append(_hook("EU86", "EU AI Act Art. 86: people affected by its decisions can ask for a clear explanation of the AI system's role."))
            if provider:
                glob.append(_hook("EU43", "EU AI Act Art. 16 and 43 provider duties apply: quality management, technical documentation, "
                                          "conformity assessment and registration before placing it on the market."))
                glob.append(_hook("EU73", "EU AI Act Art. 73: provider reports serious incidents (15 / 10 / 2 days)."))
            else:
                glob.append(_hook("EU73", "EU AI Act Art. 73: serious-incident reporting (15 / 10 / 2 days); deployers inform the provider (Art. 26(5))."))
            fria = i.sector == "public_sector" or any(x["point"] in ("5(a)", "5(b)", "5(c)") for x in definitive)
            if deployer and fria:
                glob.append(_hook("EU27", "EU AI Act Art. 27: carry out a fundamental-rights impact assessment before first use."))
            elif deployer and people:
                glob.append(_hook("EU27", "EU AI Act Art. 27: fundamental-rights impact assessment where required (public bodies and public-service providers)."))
            glob.append(_hook("EU4", "EU AI Act Art. 4: AI literacy for staff (applies to providers and deployers)."))
            if i.users_affected != "internal_small" or "external_messages" in acts:
                glob.append(_hook("EU50", "EU AI Act Art. 50: disclose AI interaction (from 2 Aug 2026)."))
        else:
            glob.append(_hook("EU4", "EU AI Act Art. 4: AI literacy for staff (applies to providers and deployers)."))
            if i.users_affected != "internal_small" or "external_messages" in acts:
                glob.append(_hook("EU50", "EU AI Act Art. 50: disclose AI interaction (from 2 Aug 2026)."))
            for x in areas:   # possible but not established from the intake
                glob.append(_hook("EUANNEX3", f"EU AI Act Annex III point {x['point']}: high-risk if the system is used for "
                                              f"{x['area']}; confirm."))
            if high_risk_like:
                if deployer:
                    glob.append(_hook("EU26", "EU AI Act Art. 26: deployer duties if high-risk (oversight, logs at least 6 months, inform affected persons)."))
                if provider:
                    glob.append(_hook("EU43", "EU AI Act Art. 16 and 43: provider duties if high-risk, including conformity assessment before placing on the market."))
                    glob.append(_hook("EU73", "EU AI Act Art. 73: provider reports serious incidents (15 / 10 / 2 days)."))
                else:
                    glob.append(_hook("EU73", "EU AI Act Art. 73: serious-incident reporting (15 / 10 / 2 days); deployers inform the provider (Art. 26(5))."))
            if i.sector == "public_sector" or (people and i.sector in {"bfsi", "insurance"}):
                glob.append(_hook("EU27", "EU AI Act Art. 27: fundamental-rights impact assessment where required."))
    if "SG" in j or i.sector in {"bfsi", "insurance"}:
        if i.sector in {"bfsi", "insurance"}:
            glob.append(_hook("MAS", "MAS Guidelines on AI Risk Management (financial institutions): board oversight, inventory, materiality."))
    if "HK" in j:
        if i.sector in {"bfsi", "insurance"}:
            glob.append(_hook("HKMA", "HKMA agentic AI governance discussion paper: owners, registry, kill switch, Know Your Agent."))
        if personal:
            glob.append(_hook("PCPD", "PCPD Hong Kong agentic AI privacy guidance."))
    glob.append(_hook("IMDA", "IMDA Model AI Governance Framework for Agentic AI: bound risks, human accountability, technical controls."))
    glob.append(_hook("NISTGOV", "NIST AI RMF GOVERN: policies, accountability, workforce and third parties."))
    if tier >= 3 or i.role in ("provider", "both"):
        glob.append(_hook("ISO42001", "ISO/IEC 42001: run the agent inside a certified AI management system; record your role (provider, user or both) in its scope."))
    return india, glob


def red_flags(i: Intake) -> list:
    acts, conns = set(i.actions), set(i.external_connections)
    f = []
    if "payments" in acts:
        f += ["Transactions split to stay under approval limits", "Bank or payee details changed without verification"]
    if "external_messages" in acts:
        f += ["Complaints that messages were misleading or unwanted"]
    if "decisions_about_people" in acts:
        f += ["Reviewers accept nearly all recommendations unchanged", "Outcomes drift for a group or region"]
    if "code_execution" in acts:
        f += ["Unexpected outbound network calls or secrets access from the sandbox"]
    if "production_change" in acts:
        f += ["Actions outside approved runbooks or repeated remediation loops"]
    if "public_service_delivery" in acts:
        f += ["Submissions the citizen did not confirm"]
    if "dpi" in conns:
        f += ["Calls to DPI above authorised scope or rate"]
    if "external_agents" in conns:
        f += ["Instructions accepted from unverified external agents"]
    if i.data_sensitivity in ("personal", "sensitive_personal"):
        f += ["Personal data appears in logs, prompts or another user's session"]
    f = C.TYPE_FLAGS[i.agent_type] + f
    if i.role in ("provider", "both"):
        f.insert(1, "Deployers report behaviour changes you did not announce")
    f += ["Permissions or tools grow without a change review", "The agent's self-reported results disagree with system records"]
    return f[:7]


def stop_condition(i: Intake, tier: int) -> str:
    acts, conns = set(i.actions), set(i.external_connections)
    who = D.tier(tier)["approver"]
    parts = ["Pause the agent on any action outside its authorised scope, any unreported incident, or if it cannot be stopped within the drill time"]
    if "dpi" in conns:
        parts.append("disconnect it from DPI immediately on any out-of-scope action or data exposure")
    if "payments" in acts:
        parts.append("freeze agent-initiated payments on any unauthorised or unreconciled payment")
    if "decisions_about_people" in acts:
        parts.append("revert to human decisions if fairness testing shows material disparity")
    return "; ".join(parts) + f". Resume only after root cause, fix and re-approval by: {who}."


# Closest reference guide. Generic actions that almost every agent has (and that LLM drafts tend to add)
# are left out of the action overlap; distinctive actions carry more weight; the dominant (riskiest)
# action, the agent type and who is affected (a stand-in for the interaction setting until phase 2 adds
# it) are scored separately. Below GUIDE_MIN the report says there is no close reference guide.
GENERIC_ACTIONS = {"read_only", "write_internal"}
ACTION_SIM_WEIGHT = {"payments": 3, "decisions_about_people": 3, "public_service_delivery": 3, "production_change": 3,
                     "code_execution": 2, "external_messages": 1}
GUIDE_MIN = 0.5
_TYPE_SIM = {frozenset({"coding", "engineered"}): 0.5, frozenset({"engineered", "platform"}): 0.25}
_ORDINAL = {"autonomy": list(W_AUTONOMY), "data_sensitivity": ["public", "internal", "confidential", "personal", "sensitive_personal"]}
GUIDE_WEIGHTS = {"dominant_action": 0.15, "actions": 0.25, "agent_type": 0.15, "sector": 0.10, "users": 0.10,
                 "connections": 0.10, "autonomy": 0.075, "data": 0.075}
OPEN_MISMATCH = 0.6   # an open / ambient agent is not comparable with a bounded-workflow guide (and vice versa)


def _dominant(acts: set) -> set:
    w = {a: ACTION_SIM_WEIGHT.get(a, 0) for a in acts}
    top = max(w.values() or [0])
    return {a for a, v in w.items() if v == top and v > 0}


def _wjaccard(a: set, b: set) -> float:
    if not a and not b:
        return 1.0
    inter = sum(ACTION_SIM_WEIGHT.get(x, 1) for x in a & b)
    union = sum(ACTION_SIM_WEIGHT.get(x, 1) for x in a | b)
    return inter / union if union else 0.0


def _ord_sim(field_: str, x: str, y: str) -> float:
    o = _ORDINAL[field_]
    return 1 - abs(o.index(x) - o.index(y)) / (len(o) - 1)


def _users_sim(x: str, y: str) -> float:
    if x == y:
        return 1.0
    ext = lambda u: not u.startswith("internal")  # noqa: E731
    return 0.5 if ext(x) == ext(y) else 0.0


def guide_similarity(i: Intake, g: dict) -> float:
    """Similarity 0..1 between an intake and a guide's intake (dict)."""
    a1, a2 = set(i.actions) - GENERIC_ACTIONS, set(g["actions"]) - GENERIC_ACTIONS
    d1, d2 = _dominant(a1), _dominant(a2)
    c1, c2 = set(i.external_connections), set(g["external_connections"])
    t1, t2 = i.agent_type, g["agent_type"]
    parts = {
        "dominant_action": 1.0 if (d1 and d1 & d2) or (not d1 and not d2) else 0.0,
        "actions": _wjaccard(a1, a2),
        "agent_type": 1.0 if t1 == t2 else _TYPE_SIM.get(frozenset({t1, t2}), 0.0),
        "sector": float(i.sector == g["sector"]),
        "users": _users_sim(i.users_affected, g["users_affected"]),
        "connections": len(c1 & c2) / len(c1 | c2) if (c1 | c2) else 1.0,
        "autonomy": _ord_sim("autonomy", i.autonomy, g["autonomy"]),
        "data": _ord_sim("data_sensitivity", i.data_sensitivity, g["data_sensitivity"]),
    }
    s = sum(GUIDE_WEIGHTS[k] * v for k, v in parts.items())
    if (t1 == "open") != (t2 == "open"):
        s *= OPEN_MISMATCH
    return round(s, 2)


def closest_guide(i: Intake) -> dict | None:
    """The most similar curated guide. close=False (similarity below GUIDE_MIN) means the report should say
    there is no close reference guide; the nearest one stays in the JSON for reviewers."""
    def full_overlap(g):  # tie-break only: overlap including the generic actions
        a1, a2 = set(i.actions), set(g["actions"])
        return len(a1 & a2) / len(a1 | a2)
    scored = [(guide_similarity(i, u["intake"]), full_overlap(u["intake"]), u) for u in D.use_cases()]
    if not scored:
        return None
    s, _tie, best = max(scored, key=lambda t: (t[0], t[1]))
    return {"id": best["id"], "name": best["name"], "similarity": s, "close": s >= GUIDE_MIN}


# ---------------------------------------------------------------- main entry

def assess(intake: Intake | dict, guide_id: str | None = None) -> Assessment:
    """Run the rules engine. With guide_id, the curated use-case guide supplies the steps,
    owners, cadence, hooks and red flags; tier and categories still come from the engine."""
    i = intake if isinstance(intake, Intake) else Intake.from_dict(intake)
    i.validate()
    if guide_id:
        return _assess_with_guide(i, guide_id)
    tier, score, breakdown, reasons = score_tier(i)
    cats = rank_categories(i)
    steps, also = select_controls(i, tier, cats)
    cf = select_cf(i, tier, steps, cats)
    t = D.tier(tier)
    duties: dict = {}
    for s in steps:
        for o in D.control(s["id"])["owners"]:
            duties.setdefault(o, []).append(s["id"])
    india, glob = regulatory_hooks(i, tier)
    return Assessment(
        intake=i.to_dict(), tier=tier, tier_name=t["name"], score=score, breakdown=breakdown, tier_reasons=reasons,
        categories=cats, steps=steps, also_applies=also, cf=cf,
        approver=t["approver"], owner="A named accountable agent owner in the business function (first line)",
        role_duties=duties, reporting=t["cadence"], audit=t["audit"],
        hooks_india=india, hooks_global=glob, red_flags=red_flags(i), stop=stop_condition(i, tier),
        closest_guide=closest_guide(i), data_sha256=D.manifest().get("sha256", ""),
        agent_focus=C.TYPE_PROFILE[i.agent_type]["focus"], role_framing=C.ROLE_FRAMING[i.role],
        role_obligations=C.role_obligations(i.role, "EU" in i.jurisdictions, _high_risk_like(i), C.people_facing(i)),
        trustable=C.trustable_highlights(i, tier, steps, {f["code"]: f["letters"] for f in D.families()}),
        also_applies_shown=rank_also(also, cats), annex_iii=annex_iii(i),
    )


def _high_risk_like(i: Intake) -> bool:
    return bool(set(i.actions) & {"decisions_about_people", "public_service_delivery"}) or i.sector in REGULATED


def agent_label(a: str) -> str:
    return AGENT_TYPES.get(a, a)


def _assess_with_guide(i: Intake, guide_id: str) -> Assessment:
    g = D.use_case(guide_id)
    if g is None:
        raise ValueError(f"Unknown use case {guide_id!r}; choose from {[u['id'] for u in D.use_cases()]}")
    a = assess(i)
    warnings = []
    if a.tier != g["tier"]:
        warnings.append(f"Your intake scores Tier {a.tier}; the reference guide assumes Tier {g['tier']}. The engine tier is used.")
    steps = []
    for st in g["steps"]:
        c = D.control(st["gc"])
        steps.append({"id": st["gc"], "title": c["title"] if c else "", "family": c["family"] if c else "", "step": st["step"],
                      "why": "reference guide", "evidence": c.get("evidence", "") if c else ""})
    ids = {s["id"] for s in steps}
    also = [x for x in a.steps + a.also_applies if x["id"] not in ids]
    also = [{"id": x["id"], "title": x["title"]} for x in also]

    def hooks(lst):
        out = []
        for h in lst:
            s = D.sources().get(h["src"], {}) if h["src"] else {}
            out.append({"src": h["src"], "label": s.get("label", ""), "url": s.get("url", ""), "text": h["text"]})
        return out

    a.steps, a.also_applies = steps, also
    a.also_applies_shown = rank_also(also, a.categories)
    codes = set(g["cf"]) | set(C.TYPE_PROFILE[i.agent_type]["cf"]) | set(C.ROLE_CF[i.role])
    trig = cf_triggers(i)
    order = [c["code"] for c in D.cf_families()]
    a.cf = []
    for code in order:
        if code in codes:
            e = cf_entry(code, a.tier)
            e["elevated"], e["why"] = code in trig, trig.get(code, "baseline at this tier")
            a.cf.append(e)
    a.cf.sort(key=lambda e: (not e["elevated"], order.index(e["code"])))
    a.approver, a.owner = g["approver"], g["owner"]
    a.reporting, a.audit = g["reporting"], g["audit"]
    a.hooks_india, a.hooks_global = hooks(g["hooksIndia"]), hooks(g["hooksGlobal"])
    extra = C.TYPE_FLAGS[i.agent_type][:1] if i.agent_type != g["intake"]["agent_type"] else []
    if i.role in ("provider", "both"):
        extra.append("Deployers report behaviour changes you did not announce")
    a.red_flags, a.stop = (extra + g["redFlags"])[:7], g["stop"]
    a.closest_guide = {"id": g["id"], "name": g["name"], "similarity": 1.0, "close": True}
    a.warnings = warnings
    if not i.description:
        a.intake["description"] = g["oneLine"]
    a.guide_used = g["name"]
    return a
