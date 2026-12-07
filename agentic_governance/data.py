"""Loads the JSON data exported from GovernanceControlsPage.tsx (see scripts/sync_from_tsx.py)."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent / "data"


@lru_cache(maxsize=None)
def _load(name: str) -> Any:
    with open(DATA_DIR / name, encoding="utf-8") as fh:
        return json.load(fh)


def failure_categories() -> list[str]:
    return _load("failure_categories.json")


def category_name(n: int) -> str:
    return failure_categories()[n - 1]


def cf_families() -> list[dict]:
    return _load("cf_families.json")


def cf_name(code: str) -> str:
    return next((c["name"] for c in cf_families() if c["code"] == code), code)


def cf_details() -> dict[str, dict]:
    """CF family purpose, owner, nature and tier ladder (from AgenticControlsPage.tsx)."""
    return {f["code"]: f for f in _load("cf_details.json")["families"]}


def risk_details() -> dict[int, dict]:
    """Failure category question and example failure types (from AgenticControlsPage.tsx)."""
    return {c["id"]: c for c in _load("cf_details.json").get("categories", [])}


def trustable() -> list[dict]:
    return _load("trustable.json")


def tiers() -> list[dict]:
    return _load("tiers.json")


def tier(n: int) -> dict:
    return tiers()[n - 1]


def owners() -> list[str]:
    return _load("owners.json")


def sources() -> dict[str, dict]:
    return {s["key"]: s for s in _load("sources.json")}


def reg_meta() -> dict[str, dict]:
    return _load("reg_meta.json")


def families() -> list[dict]:
    return _load("families.json")


def controls() -> list[dict]:
    out = []
    for f in families():
        for c in f["controls"]:
            out.append({**c, "family": f["code"], "familyName": f["name"], "letters": f["letters"]})
    return out


def control(cid: str) -> dict | None:
    return next((c for c in controls() if c["id"] == cid), None)


def use_cases() -> list[dict]:
    return _load("use_cases.json")


def use_case(uid: str) -> dict | None:
    return next((u for u in use_cases() if u["id"] == uid), None)


def manifest() -> dict:
    return _load("manifest.json")


# ------------------------------------------------------------------ phase 2 data (D1-D10, incidents, routes, RACI)

def dimensions() -> list[dict]:
    """D1-D10 contextual risk dimensions. Anchors 0 and 3 are the site's text; 1 and 2 are interpolated (owner to confirm)."""
    return _load("dimensions.json")


def dimension(code: str) -> dict:
    return next(d for d in dimensions() if d["code"] == code)


def tier_formula() -> dict:
    return _load("tier_formula.json")


def incidents() -> list[dict]:
    return _load("incidents.json")


GRADE_ORDER = {"Vendor-confirmed": 0, "Corroborated": 1, "Reported (hedged)": 2, "Attempted": 3}


def incident_tags() -> dict:
    """{incident id: {agent_types, sectors, uncertain}} from data/incident_tags.json (scripts/tag_incidents.py)."""
    try:
        return {t["id"]: t for t in _load("incident_tags.json")["tags"]}
    except FileNotFoundError:
        return {}


INCIDENT_MIN = 0.5


def _tag_score(values: list, uncertain: bool, mine: str, untagged: float) -> float:
    if not values:
        return untagged
    if mine in values:
        return 0.35 if uncertain else 0.5
    return 0.0


def incident_match(x: dict, agent_type: str, sector: str) -> float:
    """0..1: how well an incident matches an agent type and sector. Type: 0.5 tagged match (0.35 uncertain), 0.15
    untagged, 0 another type. Sector: 0.5 match (0.35 uncertain), 0.25 untagged (cross-sector), 0 another sector."""
    t = incident_tags().get(x["id"], {"agent_types": [], "sectors": [], "uncertain": []})
    unc = set(t.get("uncertain", []))
    return round(_tag_score(t["agent_types"], agent_type in unc, agent_type, 0.15)
                 + _tag_score(t["sectors"], sector in unc, sector, 0.25), 2)


def incidents_for_case(failure: int, agent_type: str, sector: str) -> list[dict]:
    """Incidents mapped to F<failure> that match the agent type and sector (score >= INCIDENT_MIN), best match first,
    then strongest evidence, then most specific. Empty when nothing matches well enough (R2-6)."""
    xs = [(incident_match(x, agent_type, sector), x) for x in incidents_for(failure)]
    xs = [(m, x) for m, x in xs if m >= INCIDENT_MIN]
    xs.sort(key=lambda t: (-t[0], GRADE_ORDER.get(t[1]["grade"], 9), len(t[1]["failures"])))
    return [{**x, "match": m} for m, x in xs]


def incidents_for(failure: int) -> list[dict]:
    """Incidents mapped to failure category F<failure>, strongest evidence first, then most specific."""
    xs = [x for x in incidents() if failure in x["failures"]]
    return sorted(xs, key=lambda x: (GRADE_ORDER.get(x["grade"], 9), len(x["failures"]), int(x["id"]) if x["id"].isdigit() else 0))


def site_routes() -> dict:
    return _load("site_routes.json")


def site_link(kind: str) -> str:
    """Deep link to the site section for a badge kind: F, D, GC, CF, RACI, incidents, calculator."""
    r = site_routes()
    route = r["badges"].get(kind, "")
    return f"{r['base']}#/{route}" if route in r["routes"] else ""


TRUSTABLE_LETTERS = {"Tp", "R", "U", "S", "Tr", "A", "B", "L", "E"}


def badge_link(badge: str, kind: str | None = None) -> str:
    """Link for a badge such as 'F13', 'D3', 'GC-2.1', 'CF-9', 'CF-9.2', 'S4' (SCALES) or, with kind='TRUSTABLE',
    a TRUSTABLE letter. Badges open the site's section page (the site has no per-control anchors)."""
    b = str(badge)
    if kind:
        return site_link(kind)
    for k in ("GC", "CF"):
        if b.startswith(k + "-"):
            return site_link(k)
    if len(b) > 1 and b[0] in "FD" and b[1:].isdigit():
        return site_link(b[0])
    if len(b) == 2 and b[0] == "S" and b[1] in "123456":
        return site_link("SCALES")
    if b in ("TRUSTABLE",) or b in TRUSTABLE_LETTERS:
        return site_link("TRUSTABLE")
    return ""


def md_badge(badge: str, kind: str | None = None) -> str:
    """Markdown link for a badge, or the bare badge when there is no route."""
    u = badge_link(badge, kind)
    return f"[{badge}]({u})" if u else str(badge)


def raci() -> dict:
    return _load("raci.json")


def interaction_settings() -> dict:
    return _load("interaction_settings.json")


def cf_controls() -> list[dict]:
    """The 66 granular technical controls (CF-n.m) grouped under CF-1..CF-14."""
    return _load("cf_controls.json")["controls"]


def cf_control(cid: str) -> dict | None:
    return next((c for c in cf_controls() if c["id"] == cid), None)


def catalog_ids() -> set[str]:
    """Every control id in the framework: 40 GC controls, 14 CF families and 66 granular CF controls."""
    return {c["id"] for c in controls()} | {c["code"] for c in cf_families()} | {c["id"] for c in cf_controls()}
