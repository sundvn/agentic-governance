"""Deterministic rules engine: Intake -> Assessment. No LLM involved.

The tier comes from the NASSCOM D1-D10 contextual risk dimensions (dimensions.py): the site's
sum-of-dimensions formula, overrides at score 3, and floors for situations that always need more
scrutiny. Thresholds live in data/tier_formula.json (synced from the TSX).
"""
from __future__ import annotations

import os
import re
from dataclasses import asdict, dataclass, field

from . import data as D
from . import context as C
from . import dimensions as DM
from .intake import AGENT_TYPES, MONEY_ACTIONS, ROLES, Intake

MONEY = set(MONEY_ACTIONS)

DISTINCTIVE = {"moves_money", "commits_spend", "issues_credit_refund", "decisions_about_people", "public_service_delivery", "production_change", "code_execution"}
REGULATED = {"hr", "bfsi", "insurance", "health", "public_sector", "critical_infrastructure", "telecom", "energy_utilities",
             "pharma_life_sciences", "education"}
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
    # D1-D10 profile (dimensions.py)
    dimensions: list = field(default_factory=list)         # [{code, name, score, source, override, override_hit, anchor, ...}]
    binding: list = field(default_factory=list)            # [{dimension, score, rule}] rules that set the tier
    levers: list = field(default_factory=list)             # [{change, new_tier, dimension, direction}]
    tier_line: str = ""                                    # one-line reason from the binding dimension
    interaction: list = field(default_factory=list)        # [{id, label, focus, risk, safeguards, govern, controls}]
    raci: dict = field(default_factory=dict)               # {actors: [...], rows: [{activity, cells}]}
    capability_tiers: list = field(default_factory=list)   # per-capability tiering (behind a flag)
    # LLM contextualisation (llm/contextualise.py, validated); empty without an LLM
    suggested: list = field(default_factory=list)          # accepted LLM additions [{id, title, reason}] ("suggested by analysis")
    flagged: list = field(default_factory=list)            # LLM drop proposals kept but flagged [{id, reason}]
    contextual: dict = field(default_factory=dict)         # {owner_role, kpis, red_flags, assumptions, summary, label}
    llm_audit: dict = field(default_factory=dict)          # WS6 audit record (JSON export)

    def to_dict(self) -> dict:
        return asdict(self)


# ---------------------------------------------------------------- tier

def score_tier(i: Intake) -> tuple[int, int, dict, list]:
    """Tier from the D1-D10 profile (site formula + overrides + engine floors). Returns (tier, sum, scores, reasons)."""
    p = DM.profile(i)
    return p["tier"], p["sum"], p["scores"], p["reasons"]


def per_capability_enabled() -> bool:
    return os.environ.get("AG_PER_CAPABILITY", "").strip().lower() in ("1", "true", "yes", "on")


def capability_tiers(i: Intake) -> list[dict]:
    """Tier each capability on its own (fields it gives replace the agent-level ones)."""
    out = []
    for c in i.capabilities:
        d = i.to_dict()
        d.update({k: v for k, v in c.items() if k != "name"})
        d["dimensions"], d["capabilities"] = {}, []
        sub = Intake.from_dict(d)
        p = DM.profile(sub)
        out.append({"name": c["name"], "tier": p["tier"], "sum": p["sum"], "binding": p["binding"][:2]})
    return out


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
    if acts & {"moves_money", "commits_spend"}:
        add((13, 2), (6, 2), (15, 1), (1, 1), (17, 1))
    if "issues_credit_refund" in acts:
        add((13, 1), (6, 1), (17, 1))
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
    # R2-7: case-specific signals beyond the single action flags.
    sensitive = i.data_sensitivity == "sensitive_personal"
    if sensitive and acts & {"production_change", "write_internal", "code_execution"}:
        add((3, 2), (13, 1), (18, 1))   # wrong or leaked sensitive records downstream
    if "internet" in conns and "code_execution" in acts:
        add((11, 2), (5, 1), (15, 1))   # software supply chain: packages and code pulled from public registries
    if acts & {"production_change"} and i.users_affected in ("external_large", "citizens_at_scale"):
        add((13, 2), (10, 1))           # production change reaching many customers
    if acts & MONEY and "external_agents" in conns:
        add((1, 1), (17, 1), (7, 1))    # negotiating or transacting with other parties' agents
    if DM._SECTOR.get(i.sector, 0) >= 3:
        add((14, 1), (13, 1))           # regulated sector: governance and outcome scrutiny
    if i.reversibility == "irreversible" and i.autonomy in ACTING:
        add((12, 1), (13, 1))
    if i.role in ("provider", "both"):
        add((5, 1), (17, 1), (14, 1))   # capability claims, honest reporting to deployers, downstream governance
    if i.role in ("deployer", "both"):
        add((12, 1), (13, 1))           # oversight in use, impact on the people affected
    # The agent-type prior is added last at three-quarter weight, and scaled down further if needed so it never outweighs the
    # case-specific evidence above (R2-7).
    prior = C.TYPE_PROFILE[i.agent_type]["cats"]
    case_total = sum(w.values())
    p_total = sum(v for _n, v in prior) or 1
    f = min(0.75, case_total / p_total)
    for n, v in prior:
        w[n] += v * f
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
        "GC-3.4": (tier >= 3 and (vendor or bool(acts & MONEY)), "agent-caused loss may need insurance cover"),
        "GC-6.4": ("dpi" in conns, "connects to digital public infrastructure"),
        "GC-7.4": ("EU" in i.jurisdictions and high_risk_like, "possible EU AI Act high-risk use"),
        # People-facing controls apply only when external or affected persons exist (internal tools excluded).
        "GC-9.1": ((facing and tier >= 1) or prov, "people outside the team deal with it or are affected by it"
                   if facing else "providers tell deployers what the agent is and does"),
        "GC-9.2": (facing and (external or people or tier >= 2), "affects people who need a route to a human and redress"),
        "GC-9.3": (facing and personal, "personal data of affected people is processed"),
        "GC-9.4": (facing and tier >= 3, "affected people may need remediation at Tier 3+"),
        "GC-10.1": (bool(conns & {"external_agents", "dpi"}), "interacts with external agents or DPI"),
        "GC-10.4": ((tier >= 3 and (i.sector in {"bfsi", "insurance", "public_sector"} or i.operates_critical_function or "dpi" in conns))
                    or tier >= 4, "banking, fintech, critical-function or DPI sector exposure"),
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
    "moves_money": ["GC-1.2", "GC-10.1", "GC-4.3", "GC-6.2", "GC-3.4"],
    "commits_spend": ["GC-1.2", "GC-10.1", "GC-4.3", "GC-6.2", "GC-3.4"],
    "issues_credit_refund": ["GC-1.2", "GC-4.3", "GC-9.2"],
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
        [a for a in ["moves_money", "commits_spend", "issues_credit_refund", "decisions_about_people", "public_service_delivery", "production_change",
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
    if "moves_money" in acts:
        add(["CF-3", "CF-8", "CF-9"], "moves money")
    if "commits_spend" in acts:
        add(["CF-3", "CF-8", "CF-9"], "commits spend")
    if "issues_credit_refund" in acts:
        add(["CF-3", "CF-8"], "issues credits or refunds")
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
    if acts & (MONEY | {"production_change", "write_internal", "decisions_about_people", "public_service_delivery"}):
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


GRANULAR_SHOWN = 4   # granular controls named per baseline family on the visual reports (all in MD / JSON)


def select_granular(i: Intake, tier: int, cf: list, cats: list) -> list:
    """Attach the granular technical controls (CF-n.m) to each selected family: those for this agent type that every
    agent needs or whose minimum tier this tier reaches. A granular control is elevated when its family is elevated
    and it addresses one of the top risks. Families are never added here."""
    top = {c["id"] for c in cats}
    for e in cf:
        rows = []
        for c in D.cf_controls():
            if c["family"] != e["code"] or (c["agentTypes"] and i.agent_type not in c["agentTypes"]):
                continue
            if not (c["everyAgentMinimum"] or c["minTier"] <= tier):
                continue
            hit = bool(top & set(c["riskRefs"]))
            rows.append({"id": c["id"], "title": c["title"], "minTier": c["minTier"], "minimum": c["everyAgentMinimum"],
                         "elevated": bool(e.get("elevated")) and hit, "summary": c["summary"]})
        rows.sort(key=lambda r: (not r["elevated"], not r["minimum"], _cf_key(r["id"])))
        e["controls"] = rows
    return cf


def _cf_key(cid: str) -> tuple:
    a, b = cid.replace("CF-", "").split(".")
    return int(a), int(b)


def granular_count(a: "Assessment") -> int:
    return sum(len(c.get("controls", [])) for c in a.cf)


def attach_incidents(cats: list, agent_type: str | None = None, sector: str | None = None) -> list:
    """One matching incident per top risk. With an agent type and sector (R2-6) only incidents whose tags match score
    0.5 or more are used, best match first; a risk with no such incident shows none rather than an unrelated one.
    Each incident is used once if possible."""
    used: set = set()
    for c in cats:
        xs = D.incidents_for_case(c["id"], agent_type, sector) if agent_type else D.incidents_for(c["id"])
        pick = next((x for x in xs if x["id"] not in used), xs[0] if xs else None)
        if pick:
            used.add(pick["id"])
            c["incident"] = {"id": pick["id"], "title": pick["title"], "date": pick["date"], "grade": pick["grade"],
                             "url": pick["url"], **({"match": pick["match"]} if "match" in pick else {})}
            tags = D.incident_tags().get(pick["id"], {})
            if tags.get("uncertain"):
                c["incident"]["uncertain_tags"] = tags["uncertain"]
        else:
            c["incident"] = None
    return cats


# Lifecycle actors that matter for each agent type (others are in the full RACI on the site).
RACI_ACTORS = {
    "coding": ["Foundation Model Provider", "Agent Platform", "Tool / Skill Publisher", "Deployer", "Enterprise User", "Auditor"],
    "engineered": ["Foundation Model Provider", "Tool / Skill Publisher", "Integrator", "Deployer", "Auditor"],
    "platform": ["Foundation Model Provider", "Agent Platform", "Integrator", "Deployer", "Enterprise User", "Auditor"],
    "open": ["Foundation Model Provider", "Agent Platform", "Tool / Skill Publisher", "Deployer", "Enterprise User", "Auditor"],
}


RACI_SHORT = {"Foundation Model Provider": "Model provider", "Agent Platform": "Platform", "Tool / Skill Publisher": "Tool publisher",
              "Integrator": "Integrator", "Deployer": "Deployer", "Enterprise User": "User (enterprise)", "Auditor": "Auditor",
              "Regulator": "Regulator", "Affected Person": "Affected person"}


def raci_excerpt(i: Intake, tier: int) -> dict:
    """A RACI excerpt: the actors relevant to the agent type (plus Regulator / Affected Person when they apply) and
    the lifecycle activities this use case leans on."""
    r = D.raci()
    actors = list(RACI_ACTORS[i.agent_type])
    if i.sector in REGULATED or annex_iii(i):
        actors.append("Regulator")
    if C.people_facing(i):
        actors.append("Affected Person")
    acts = ["Authority & Entitlement Granting", "Runtime Trajectory Monitoring", "Incident Notification & Disclosure"]
    if i.autonomy in ACTING:
        acts.insert(1, "Gateway & Policy Configuration")
    if C.people_facing(i):
        acts.append("User Disclosure & Notice")
    if i.vendor_model or i.role in ("provider", "both"):
        acts.append("System Change & Model Updates")
    if tier >= 3:
        acts.append("Independent Audit Access & Verification")
    acts = acts[:6]
    idx = [r["actors"].index(x) for x in actors]
    rows = [{"activity": row["activity"], "cells": [row["raci"][k] for k in idx]} for row in r["rows"] if row["activity"] in acts]
    rows.sort(key=lambda x: acts.index(x["activity"]))
    return {"actors": actors, "short": [RACI_SHORT[x] for x in actors], "rows": rows, "legend": r["legend"]}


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
            out.append({"id": "annex-iii-4a", "point": "4(a)", "area": "recruitment or selection of natural persons, including filtering applications and evaluating candidates", "definitive": True})
        else:
            out.append({"id": "annex-iii-4b", "point": "4(b)", "area": "decisions on work-related relationships, task allocation or performance monitoring", "definitive": True})
    if i.sector == "bfsi" and people:
        out.append({"id": "annex-iii-5b", "point": "5(b)", "area": "creditworthiness or credit scoring of natural persons (fraud detection is excluded)", "definitive": True})
    if i.sector == "public_sector" and acts & {"public_service_delivery", "decisions_about_people"}:
        out.append({"id": "annex-iii-5a", "point": "5(a)", "area": "eligibility for essential public assistance benefits and services", "definitive": True})
    if i.sector == "insurance" and people:
        out.append({"id": "annex-iii-5c", "point": "5(c)", "area": "risk assessment and pricing of natural persons in life and health insurance", "definitive": False})
    return out


# R2-8: binding, jurisdiction-specific hooks are shown only when that jurisdiction is in scope. Voluntary international
# references (IMDA's model framework, NIST AI RMF, ISO/IEC, CSA, Five Eyes) stay for every report.
HOOK_JURISDICTION = {"MAS": "SG", "HKMA": "HK", "PCPD": "HK", "EU4": "EU", "EU14": "EU", "EU26": "EU", "EU27": "EU",
                     "EU43": "EU", "EU50": "EU", "EU73": "EU", "EU86": "EU", "EUANNEX3": "EU", "CERTDIR": "IN",
                     "CERTAUD": "IN", "DPDP": "IN", "RBI": "IN", "MEITY": "IN", "OPED1": "IN", "OPED2": "IN"}
_TEXT_JURISDICTION = [(r"^(MAS|Monetary Authority of Singapore)\b", "SG"), (r"^(HKMA|PCPD)\b", "HK"),
                      (r"^EU AI Act|^GDPR", "EU"),
                      (r"^(SEBI|IRDAI|RBI|ICMR|NCIIPC|CERT-In|DPDP|MeitY|India AI|IIT Madras|NPCI|UIDAI)", "IN")]


def hook_jurisdiction(h: dict) -> str:
    j = HOOK_JURISDICTION.get(h.get("src") or "")
    if j:
        return j
    for rx, code in _TEXT_JURISDICTION:
        if re.search(rx, h.get("text", "")):
            return code
    return ""


def filter_hooks(hooks: list, jurisdictions: list) -> list:
    """Drop hooks tied to a jurisdiction that is not in scope."""
    j = set(jurisdictions)
    return [h for h in hooks if not hook_jurisdiction(h) or hook_jurisdiction(h) in j]


def regulatory_hooks(i: Intake, tier: int) -> tuple[list, list]:
    india, glob = _regulatory_hooks(i, tier)
    return filter_hooks(india, i.jurisdictions), filter_hooks(glob, i.jurisdictions)


def _regulatory_hooks(i: Intake, tier: int) -> tuple[list, list]:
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
    if i.operates_critical_function:
        india.append(_text_hook("NCIIPC: if the systems are notified as protected systems under IT Act s.70A, follow NCIIPC "
                                "controls and reporting for critical information infrastructure."))
    if tier >= 3 or acts & {"code_execution", "production_change"}:
        india.append(_hook("CERTAUD", "CERT-In AI security auditing guidelines: test permission overreach, approval bypass and emergency stop."))
    if "dpi" in conns:
        india.append(_hook("OPED2", "IIT Madras experts (op-ed) recommend independent verification of DPI-connected agents and provider incident reporting."))
    india.append(_hook("MEITY", "India AI Governance Guidelines (MeitY): accountability, audit trails and grievance redress."))
    j = set(i.jurisdictions)
    high_risk_like = people or i.operates_critical_function or i.sector in {"hr", "bfsi", "insurance", "public_sector", "education"}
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
    if "SG" in j:   # R2-8: only when Singapore is in scope (no MAS hook for an India-only firm)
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
    if acts & MONEY:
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
    if acts & MONEY:
        parts.append("freeze agent-initiated payments, orders and credits on any unauthorised or unreconciled transaction")
    if "decisions_about_people" in acts:
        parts.append("revert to human decisions if fairness testing shows material disparity")
    return "; ".join(parts) + f". Resume only after root cause, fix and re-approval by: {who}."


# Closest reference guide. Generic actions that almost every agent has (and that LLM drafts tend to add)
# are left out of the action overlap; distinctive actions carry more weight; the dominant (riskiest)
# action, the agent type and who is affected (a stand-in for the interaction setting until phase 2 adds
# it) are scored separately. Below GUIDE_MIN the report says there is no close reference guide.
GENERIC_ACTIONS = {"read_only", "write_internal"}
ACTION_SIM_WEIGHT = {"money": 3, "moves_money": 3, "commits_spend": 3, "issues_credit_refund": 2, "decisions_about_people": 3, "public_service_delivery": 3, "production_change": 3,
                     "code_execution": 2, "external_messages": 1}
GUIDE_MIN = 0.65   # R2-1: raised from 0.5 with the domain weight
_TYPE_SIM = {frozenset({"coding", "engineered"}): 0.5, frozenset({"engineered", "platform"}): 0.25}
_ORDINAL = {"autonomy": ["suggest", "approve_each", "act_within_limits", "fully_autonomous"], "data_sensitivity": ["public", "internal", "confidential", "personal", "sensitive_personal"]}
# R2-1: the business domain carries 0.35; the structural weights were cut to make room. A guide from a different
# known domain is never offered (0 cross-domain matches); an unknown domain on either side scores DOMAIN_UNKNOWN.
GUIDE_WEIGHTS = {"domain": 0.35, "dominant_action": 0.10, "actions": 0.15, "agent_type": 0.10, "sector": 0.10,
                 "users": 0.07, "connections": 0.05, "autonomy": 0.04, "data": 0.04}
DOMAIN_UNKNOWN = 0.4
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


def _guide_parts(i: Intake, g: dict, guide_id: str | None = None) -> tuple[dict, bool]:
    """Per-feature similarity (0..1) between an intake and a guide's intake, and whether the guide is disqualified
    because it belongs to a different known domain."""
    from .domains import domain_of, guide_domain
    from .intake import normalize_actions
    ga = normalize_actions(g.get("actions") or [])
    # The curated guides predate the R2-3 money split, so the three money actions compare as one family.
    fam = lambda xs: {"money" if x in MONEY else x for x in xs}  # noqa: E731
    a1, a2 = fam(set(i.actions) - GENERIC_ACTIONS), fam(set(ga) - GENERIC_ACTIONS)
    d1, d2 = _dominant(a1), _dominant(a2)
    c1, c2 = set(i.external_connections), set(g.get("external_connections") or [])
    t1, t2 = i.agent_type, g["agent_type"]
    dom, gdom = domain_of(i), (guide_domain(guide_id) if guide_id else g.get("domain", ""))
    known = bool(dom and gdom and dom != "other")
    parts = {
        "domain": (1.0 if dom == gdom else 0.0) if known else DOMAIN_UNKNOWN,
        "dominant_action": 1.0 if (d1 and d1 & d2) or (not d1 and not d2) else 0.0,
        "actions": _wjaccard(a1, a2),
        "agent_type": 1.0 if t1 == t2 else _TYPE_SIM.get(frozenset({t1, t2}), 0.0),
        "sector": float(i.sector == g["sector"]),
        "users": _users_sim(i.users_affected, g["users_affected"]),
        "connections": len(c1 & c2) / len(c1 | c2) if (c1 | c2) else 1.0,
        "autonomy": _ord_sim("autonomy", i.autonomy, g["autonomy"]),
        "data": _ord_sim("data_sensitivity", i.data_sensitivity, g["data_sensitivity"]),
    }
    return parts, known and dom != gdom


def guide_similarity(i: Intake, g: dict, guide_id: str | None = None) -> float:
    """Similarity 0..1 between an intake and a guide's intake (dict). 0 for a guide from a different known domain."""
    parts, disq = _guide_parts(i, g, guide_id)
    if disq:
        return 0.0
    s = sum(GUIDE_WEIGHTS[k] * v for k, v in parts.items())
    if (i.agent_type == "open") != (g["agent_type"] == "open"):
        s *= OPEN_MISMATCH
    return round(s, 2)


AGENT_TYPE_CHAPTER = "agent-types"   # site route key (see data.site_link)


def guide_candidates(i: Intake, n: int = 3, floor: float = 0.5) -> list[dict]:
    """The top-n same-domain (or unknown-domain) guides with similarity >= floor, best first."""
    def full_overlap(g):  # tie-break only: overlap including the generic actions
        from .intake import normalize_actions
        a1, a2 = set(i.actions), set(normalize_actions(g["actions"]))
        return len(a1 & a2) / len(a1 | a2)
    scored = [(guide_similarity(i, u["intake"], u["id"]), full_overlap(u["intake"]), u) for u in D.use_cases()]
    scored = [t for t in scored if t[0] >= floor]
    scored.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return [{"id": u["id"], "name": u["name"], "similarity": sc} for sc, _t, u in scored[:n]]


def closest_guide(i: Intake) -> dict:
    """The most similar curated guide in the same business domain. close=False (no guide at or above GUIDE_MIN, or
    none in this domain) means the report says there is no close reference guide and links to the agent-type
    chapter; id is then None. The rules decide; an optional LLM pick (llm/guide_pick.py) may only choose among
    the candidates or 'none'."""
    from .domains import domain_of
    from .intake import DOMAINS
    dom = domain_of(i)
    cands = guide_candidates(i)
    out = {"id": None, "name": None, "similarity": 0.0, "close": False, "domain": dom,
           "domain_label": DOMAINS.get(dom, "not identified"), "candidates": cands,
           "chapter": AGENT_TYPE_CHAPTER, "agent_type": i.agent_type}
    if cands and cands[0]["similarity"] >= GUIDE_MIN:
        out.update(id=cands[0]["id"], name=cands[0]["name"], similarity=cands[0]["similarity"], close=True)
    elif cands:
        out["similarity"] = cands[0]["similarity"]
    return out


# ---------------------------------------------------------------- main entry

def assess(intake: Intake | dict, guide_id: str | None = None, per_capability: bool = False) -> Assessment:
    """Run the rules engine. With guide_id, the curated use-case guide supplies the steps,
    owners, cadence, hooks and red flags; tier and categories still come from the engine."""
    i = intake if isinstance(intake, Intake) else Intake.from_dict(intake)
    i.validate()
    if guide_id:
        return _assess_with_guide(i, guide_id, per_capability)
    prof = DM.profile(i)
    tier, score, breakdown, reasons = prof["tier"], prof["sum"], prof["scores"], prof["reasons"]
    caps = capability_tiers(i) if (per_capability or per_capability_enabled()) and i.capabilities else []
    if caps and max(c["tier"] for c in caps) != tier:
        top = max(caps, key=lambda c: c["tier"])
        reasons = reasons + [f"Per-capability tiering: the highest capability ('{top['name']}') is Tier {top['tier']}; "
                             f"the agent takes that tier."]
        tier = top["tier"]
    cats = attach_incidents(rank_categories(i), i.agent_type, i.sector)
    steps, also = select_controls(i, tier, cats)
    cf = select_granular(i, tier, select_cf(i, tier, steps, cats), cats)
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
        dimensions=prof["dimensions"], binding=prof["binding"], levers=prof["levers"] if not caps else [],
        tier_line=DM.binding_line(prof, tier) if not caps or tier == prof["tier"] else reasons[-1],
        interaction=DM.interaction_view(i), raci=raci_excerpt(i, tier), capability_tiers=caps,
    )


def _high_risk_like(i: Intake) -> bool:
    return bool(set(i.actions) & {"decisions_about_people", "public_service_delivery"}) or i.sector in REGULATED


def agent_label(a: str) -> str:
    return AGENT_TYPES.get(a, a)


def _assess_with_guide(i: Intake, guide_id: str, per_capability: bool = False) -> Assessment:
    g = D.use_case(guide_id)
    if g is None:
        raise ValueError(f"Unknown use case {guide_id!r}; choose from {[u['id'] for u in D.use_cases()]}")
    a = assess(i, per_capability=per_capability)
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
    a.cf = select_granular(i, a.tier, a.cf, a.categories)
    a.approver, a.owner = g["approver"], g["owner"]
    a.reporting, a.audit = g["reporting"], g["audit"]
    a.hooks_india = filter_hooks(hooks(g["hooksIndia"]), i.jurisdictions)
    a.hooks_global = filter_hooks(hooks(g["hooksGlobal"]), i.jurisdictions)
    if not C.people_facing(i):   # R2-8: people-facing controls only for external or people-facing use
        dropped = [s for s in a.steps if s["id"].startswith("GC-9.")]
        if dropped:
            a.steps = [s for s in a.steps if not s["id"].startswith("GC-9.")]
            a.also_applies = [x for x in a.also_applies if not x["id"].startswith("GC-9.")]
            a.also_applies_shown = rank_also(a.also_applies, a.categories)
            warnings.append("The guide's people-facing steps (" + ", ".join(x["id"] for x in dropped) + ") are left out: "
                            "this use is internal only.")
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
