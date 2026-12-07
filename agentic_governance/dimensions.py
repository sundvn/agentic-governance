"""D1-D10 contextual risk dimensions and the tier formula (the site's tier calculator), with the engine floors.

    tier = max( sum-of-D1..D10 band (>=8 T2, >=16 T3, >=24 T4),
                Tier 3 if any override dimension (D2, D3, D5, D6, D7, D9, D10) scores exactly 3,
                Tier 4 if D2, D3 and D10 all score 3 (calibration: the site's "or multiple critical overrides" T4 clause),
                the engine floors (decisions about people, DPI, irreversible acting, critical infrastructure, ...) )

Explicit scores in Intake.dimensions win; the rest are derived from the intake fields (derive_dimensions).
Thresholds come from data/tier_formula.json (synced from the TSX). Everything here is deterministic.
"""
from __future__ import annotations

import os
from dataclasses import dataclass

from . import context as C
from . import data as D
from .intake import DIMENSION_CODES, MONEY_ACTIONS, Intake

ACTING = {"act_within_limits", "fully_autonomous"}
PEOPLE = {"decisions_about_people", "public_service_delivery"}
# Calibration addition (owner check): severe, irreversible and lasting harm together set Tier 4.
T4_TRIAD = ("D2", "D3", "D10")

_TOOLS = {"read_only": 0, "write_internal": 1, "external_messages": 1, "code_execution": 2, "production_change": 3,
          "commits_spend": 2, "issues_credit_refund": 1, "moves_money": 3, "decisions_about_people": 1,
          "public_service_delivery": 2}
_IMPACT = {"read_only": 0, "write_internal": 1, "external_messages": 1, "code_execution": 1, "production_change": 2,
           "commits_spend": 2, "issues_credit_refund": 1, "moves_money": 2, "decisions_about_people": 2,
           "public_service_delivery": 2}
_SCALE = {"internal_small": 0, "internal_large": 1, "external_small": 1, "external_large": 2, "citizens_at_scale": 3}
_EXPOSURE = {"internal_small": 0, "internal_large": 0, "external_small": 1, "external_large": 2, "citizens_at_scale": 3}
_DATA = {"public": 0, "internal": 1, "confidential": 2, "personal": 2, "sensitive_personal": 3}
# D9 sector weights. R2-2 additions (telecom .. education) are owner checks.
_SECTOR = {"general": 0, "technology": 0, "manufacturing": 1, "retail": 1, "hr": 2, "education": 2, "bfsi": 3,
           "insurance": 3, "health": 3, "public_sector": 3, "telecom": 3, "energy_utilities": 3,
           "pharma_life_sciences": 3, "critical_infrastructure": 3}

# R2-3 money bands (owner check; configurable with AG_MONEY_BANDS="1000,25000" in USD). Band 0 below the first
# bound, band 1 below the second, band 2 at or above it. A money action with no stated limit is treated as band 1.
MONEY_BANDS_USD = (1000.0, 25000.0)
# Approximate conversion to USD for banding only (owner check; not a rate service).
FX_TO_USD = {"USD": 1.0, "INR": 1 / 85, "EUR": 1.1, "GBP": 1.3, "SGD": 0.75, "HKD": 0.13, "AED": 0.27, "JPY": 0.0067}


def money_bands() -> tuple:
    env = os.environ.get("AG_MONEY_BANDS", "").strip()
    if env:
        try:
            lo, hi = (float(x) for x in env.split(","))
            if 0 < lo < hi:
                return (lo, hi)
        except ValueError:
            pass
    return MONEY_BANDS_USD


def to_usd(limit: float, currency: str) -> float | None:
    r = FX_TO_USD.get((currency or "USD").upper())
    return None if r is None else float(limit) * r


def money_band(i: Intake) -> int | None:
    """Highest band across the money actions (None when the agent has no money action)."""
    acts = [x for x in i.actions if x in MONEY_ACTIONS]
    if not acts:
        return None
    lo, hi = money_bands()
    best = 0
    for x in acts:
        lim = (i.money_limits or {}).get(x)
        usd = to_usd(lim["limit"], lim.get("currency", "USD")) if lim else None
        b = 1 if usd is None else (0 if usd < lo else 1 if usd < hi else 2)
        best = max(best, b)
    return best


def _fmt_amount(n: float) -> str:
    n = float(n)
    if n >= 1000 and n % 1000 == 0:
        return f"{int(n // 1000)}k"
    return f"{n:,.0f}" if n == int(n) else f"{n:,.2f}"


MONEY_VERB = {"commits_spend": "commits spend", "issues_credit_refund": "issues credits or refunds",
              "moves_money": "moves money"}


def money_summary(i: Intake) -> list[str]:
    """e.g. ['commits spend up to USD 25k per PO']; 'no limit stated' when none was given."""
    out = []
    for x in MONEY_ACTIONS:
        if x not in i.actions:
            continue
        lim = (i.money_limits or {}).get(x)
        if lim:
            per = f" per {lim['per']}" if lim.get("per") else ""
            out.append(f"{MONEY_VERB[x]} up to {lim.get('currency', 'USD')} {_fmt_amount(lim['limit'])}{per}")
        else:
            out.append(f"{MONEY_VERB[x]} (no limit stated)")
    return out
_AUTONOMY = {"suggest": 0, "approve_each": 1, "act_within_limits": 2, "fully_autonomous": 3}

# How the derived score is reached, per dimension (rendered in SCORING.md and the scoring note).
DERIVATION = {
    "D1": "suggests 0, approve each 1, within limits 2, broad discretion 3",
    "D2": "highest action impact (read 0; write, message, code, credits/refunds 1; production, spend, moving money, people, "
          "public services 2), +1 when irreversible decisions about people are taken without per-action approval, citizens "
          "at scale are affected, or it operates a critical function without per-action approval",
    "D3": "reversible 0, partly 1, irreversible 2 (3 without per-action approval); 3 when it commits spend in negotiation "
          "with other agents without per-action approval",
    "D4": "small team 0, many internal or few external 1, public / customers 2, citizens 3",
    "D5": "internal 0, few external 1, public / customers 2, citizens 3; money actions at least the money band "
          "(under USD 1k 0, under 25k 1, 25k or more 2; no limit stated 1)",
    "D6": "public 0, internal 1, confidential or personal 2, sensitive personal 3",
    "D7": "highest tool (read 0; write, message, decisions, credits/refunds 1; code, public services, spend 2; production, "
          "moving money 3)",
    "D8": "production 1, +1 for web, APIs, external agents or DPI, +1 for external agents or DPI without per-action approval",
    "D9": "general, technology 0; manufacturing, retail 1; HR, education 2; BFSI, insurance, health, public sector, telecom, "
          "energy and utilities, pharma and life sciences, other critical infrastructure 3",
    "D10": "as D2's action level, +1 for irreversible decisions about people without per-action approval or decisions "
           "about citizens at scale; money actions at least the money band + 1",
}

# Lever hints: what lowering a dimension by one level means in practice.
LOWER_HINT = {
    "D1": "require per-action human approval", "D2": "cap the impact (value or scope limits)",
    "D3": "make actions reversible or approve irreversible steps", "D4": "limit the rollout (pilot or smaller population)",
    "D5": "limit to internal or trained users", "D6": "minimise, mask or de-identify the data",
    "D7": "remove or gate the riskiest tool", "D8": "restrict connectivity or run in a contained environment",
    "D9": "", "D10": "limit lasting consequences (remediation, appeal, caps)",
}
RAISE_HINT = {
    "D1": "more autonomy", "D2": "higher-impact actions", "D3": "irreversible actions", "D4": "wider rollout",
    "D5": "external or vulnerable users", "D6": "more sensitive data", "D7": "riskier tools",
    "D8": "more open connectivity", "D9": "a more regulated sector", "D10": "longer-lasting consequences",
}


def derive_dimensions(i: Intake) -> dict:
    """D1-D10 (0-3) from the intake fields. Calibrated so the 10 guides and 6 cases match their expected tiers."""
    a, c = set(i.actions), set(i.external_connections)
    acting = i.autonomy in ACTING
    people = bool(a & PEOPLE)
    severe_people = people and ((i.reversibility == "irreversible" and acting) or i.users_affected == "citizens_at_scale")
    base = max(_IMPACT[x] for x in a)
    band = money_band(i)
    d3 = {"reversible": 0, "partly_reversible": 1, "irreversible": 3 if acting else 2}[i.reversibility]
    if "commits_spend" in a and "external_agents" in c and acting:
        d3 = 3   # agent-to-agent negotiation that commits spend counts toward the D3 override
    d5, d10 = _EXPOSURE[i.users_affected], min(3, base + (1 if severe_people else 0))
    if band is not None:
        d5, d10 = max(d5, band), max(d10, min(3, band + 1))
    return {
        "D1": _AUTONOMY[i.autonomy],
        "D2": min(3, base + (1 if severe_people or (i.operates_critical_function and acting) else 0)),
        "D3": d3,
        "D4": _SCALE[i.users_affected],
        "D5": d5,
        "D6": _DATA[i.data_sensitivity],
        "D7": max(_TOOLS[x] for x in a),
        "D8": min(3, 1 + (1 if c else 0) + (1 if (c & {"dpi", "external_agents"}) and acting else 0)),
        "D9": _SECTOR[i.sector],
        "D10": d10,
    }


def resolve(i: Intake) -> tuple[dict, dict]:
    """Return (scores, source) where source[Dn] is 'intake' (explicit) or 'derived'."""
    der = derive_dimensions(i)
    scores, src = {}, {}
    for k in DIMENSION_CODES:
        if k in i.dimensions:
            scores[k], src[k] = int(i.dimensions[k]), "intake"
        else:
            scores[k], src[k] = der[k], "derived"
    return scores, src


def overrides() -> set:
    return {d["code"] for d in D.dimensions() if d["override"]}


def sum_tier(total: int) -> int:
    for t in D.tier_formula()["thresholds"]:   # sorted high to low
        if total >= t["min"]:
            return t["tier"]
    return 1


@dataclass
class Floor:
    tier: int
    why: str
    dim: str | None = None   # dimension the floor rests on (a lever on that dimension can lift it)
    need: int = 0            # the floor holds only while that dimension stays at or above this score


def floors(i: Intake) -> list[Floor]:
    """The engine floors (kept from the seven-factor engine), each tied to the dimension it rests on."""
    a, c = set(i.actions), set(i.external_connections)
    acting = i.autonomy in ACTING
    out = []
    if "decisions_about_people" in a:
        out.append(Floor(3, "it makes or shapes decisions about people", "D10", 2))
    if "dpi" in c:
        out.append(Floor(3, "it connects to digital public infrastructure", "D8", 2))
    if i.reversibility == "irreversible" and acting:
        out.append(Floor(3, "it can take irreversible actions without per-action approval", "D3", 3))
    if i.operates_critical_function and acting:
        out.append(Floor(4, "it operates a critical function (an essential service) without per-action approval", "D1", 2))
    if a & {"moves_money", "commits_spend"} and i.autonomy == "fully_autonomous":
        out.append(Floor(4, "it moves money or commits spend with broad discretion", "D1", 3))
    if "dpi" in c and i.users_affected == "citizens_at_scale" and acting:
        out.append(Floor(4, "it acts for citizens at scale through DPI without per-action approval", "D5", 3))
    for t, why in C.type_floor(i.agent_type, i.autonomy, a, i.role, i.users_affected):
        dim = "D1" if any(w in why for w in ("discretion", "autonomous", "own")) and "money" not in why and "spend" not in why \
            and "production" not in why else None
        out.append(Floor(t, why, dim, (3 if "broad discretion" in why else 2) if dim else 0))
    return out


def evaluate(scores: dict, fl: list[Floor]) -> tuple[int, list[dict], list[str]]:
    """Tier from scores + floors. Returns (tier, binding, reasons)."""
    total = sum(scores.values())
    st = sum_tier(total)
    names = {d["code"]: d["name"] for d in D.dimensions()}
    f = D.tier_formula()
    rules = [{"dimension": "sum", "score": total, "tier": st,
              "rule": f"sum of D1-D10 = {total}/{f['max']} gives Tier {st}"}]
    for k in sorted(overrides(), key=lambda x: int(x[1:])):
        if scores[k] == f["overrideScore"]:
            rules.append({"dimension": k, "score": scores[k], "tier": f["overrideMinTier"],
                          "rule": f"{k} {names[k]} = 3 (override: at least Tier {f['overrideMinTier']})"})
    if all(scores[k] == 3 for k in T4_TRIAD):
        rules.append({"dimension": "+".join(T4_TRIAD), "score": 3, "tier": 4,
                      "rule": "D2 impact, D3 reversibility and D10 consequences all = 3 (multiple critical overrides: Tier 4)"})
    for x in fl:
        rules.append({"dimension": x.dim or "type", "score": scores.get(x.dim, 0) if x.dim else 0, "tier": x.tier,
                      "rule": f"minimum Tier {x.tier}: {x.why}"})
    tier = max(r["tier"] for r in rules)
    binding = [{k: r[k] for k in ("dimension", "score", "rule")} for r in rules if r["tier"] == tier]
    # The more specific rules come first. When the sum reaches the same tier on its own it is listed last, naming the
    # highest-scoring dimensions, so the report shows what else holds the tier there (e.g. scale and sector).
    if len(binding) > 1 and any(b["dimension"] == "sum" for b in binding):
        top = sorted(scores.items(), key=lambda kv: (-kv[1], int(kv[0][1:])))[:2]
        binding = [b for b in binding if b["dimension"] != "sum"] + [{
            "dimension": "sum", "score": total,
            "rule": f"the sum of D1-D10 = {total}/{f['max']} also gives Tier {st} (highest: " +
                    ", ".join(f"{k} {names[k]} {v}" for k, v in top) + ")"}]
    reasons = [f"Score {total}/{f['max']} across D1-D10 gives Tier {st}."]
    for r in rules[1:]:
        if r["tier"] > st:
            reasons.append(f"Raised to Tier {r['tier']}: {r['rule'].split(': ', 1)[-1] if r['rule'].startswith('minimum') else r['rule']}.")
    return tier, binding, reasons


def levers(scores: dict, fl: list[Floor], tier: int) -> list[dict]:
    """Change one dimension by one level and recompute. Lowering a dimension also lifts the floors that rest on it."""
    names = {d["code"]: d["name"] for d in D.dimensions()}
    down, up = [], []
    for k in DIMENSION_CODES:
        v = scores[k]
        if v > 0 and LOWER_HINT[k]:
            s2 = {**scores, k: v - 1}
            f2 = [x for x in fl if not (x.dim == k and v - 1 < x.need)]
            t2 = evaluate(s2, f2)[0]
            if t2 < tier:
                down.append({"dimension": k, "direction": "down", "from": v, "to": v - 1, "new_tier": t2,
                             "change": f"Lower {k} {names[k]} from {v} to {v - 1} ({LOWER_HINT[k]})"})
        if v < 3:
            t3 = evaluate({**scores, k: v + 1}, fl)[0]
            if t3 > tier:
                up.append({"dimension": k, "direction": "up", "from": v, "to": v + 1, "new_tier": t3,
                           "change": f"{k} {names[k]} rising from {v} to {v + 1} ({RAISE_HINT[k]})"})
    if not down and tier > 1:
        # several rules bind: lower every binding dimension one level together
        bind = [b["dimension"] for b in evaluate(scores, fl)[1]]
        ks = sorted({k for b in bind for k in b.split("+") if k in scores and scores[k] > 0 and LOWER_HINT.get(k)},
                    key=lambda x: int(x[1:]))
        if ks:
            s2 = {**scores, **{k: scores[k] - 1 for k in ks}}
            f2 = [x for x in fl if not (x.dim in ks and s2[x.dim] < x.need)]
            t2 = evaluate(s2, f2)[0]
            if t2 < tier:
                down.append({"dimension": "+".join(ks), "direction": "down", "from": None, "to": None, "new_tier": t2,
                             "change": "Lower " + ", ".join(f"{k} {names[k]}" for k in ks) + " one level each (" +
                                       "; ".join(LOWER_HINT[k] for k in ks) + ")"})
    return down + up


def profile(i: Intake) -> dict:
    """Everything the report needs about D1-D10 for one intake."""
    scores, src = resolve(i)
    fl = floors(i)
    tier, binding, reasons = evaluate(scores, fl)
    ov = overrides()
    dims = []
    for d in D.dimensions():
        k = d["code"]
        anchor = next(a for a in d["anchors"] if a["score"] == scores[k])
        dims.append({"code": k, "name": d["name"], "score": scores[k], "source": src[k], "override": k in ov,
                     "override_hit": k in ov and scores[k] == 3, "anchor": anchor["text"], "anchor_source": anchor["source"],
                     "rationale": i.dimension_rationale.get(k, ""), "evidence": i.dimension_evidence.get(k, "")})
    return {"scores": scores, "dimensions": dims, "sum": sum(scores.values()), "tier": tier, "binding": binding,
            "reasons": reasons, "levers": levers(scores, fl, tier)}


def binding_line(p: dict, tier: int) -> str:
    """One-line reason from the binding dimension(s)."""
    b = p["binding"]
    if not b:
        return ""
    first = b[0]
    if first["dimension"] == "sum":
        top = sorted(p["dimensions"], key=lambda d: -d["score"])[:3]
        return f"Tier {tier} because the D1-D10 sum is {p['sum']}/30; highest: " + ", ".join(f"{d['code']} {d['name']} {d['score']}" for d in top) + "."
    more = f" (+{len(b) - 1} more)" if len(b) > 1 else ""
    return f"Tier {tier} because {first['rule']}{more}."


# ------------------------------------------------------------------ interaction setting

def interaction(i: Intake) -> list[str]:
    if i.interaction_setting:
        return list(i.interaction_setting)
    c = set(i.external_connections)
    out = []
    if "external_agents" in c:
        out.append("agent_to_agent")
    if i.users_affected in ("external_large", "citizens_at_scale") or "public_service_delivery" in i.actions:
        out.append("agent_to_consumer")
    if i.users_affected == "external_small" or not out or (c & {"third_party_apis"} and i.users_affected.startswith("internal")):
        out.append("agent_to_business")
    order = ["agent_to_agent", "agent_to_business", "agent_to_consumer"]
    return sorted(set(out), key=order.index)


def interaction_view(i: Intake) -> list[dict]:
    data = D.interaction_settings()
    meta = {s["id"]: s for s in data["settings"]}
    scenes = data["scenes"].get(i.agent_type, {})
    out = []
    for sid in interaction(i):
        sc = scenes.get(sid, {})
        out.append({"id": sid, "label": meta[sid]["label"], "focus": meta[sid]["focus"], "risk": sc.get("riskText", ""),
                    "safeguards": sc.get("safeguards", []), "govern": sc.get("govText", ""), "controls": sc.get("relatedControls", [])})
    return out
