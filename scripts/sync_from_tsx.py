#!/usr/bin/env python3
"""Export the data constants in GovernanceControlsPage.tsx (and the CF details / 66 granular controls in
AgenticControlsPage.tsx) to agentic_governance/data/*.json.

The TSX page is the single source of truth. Its data constants are JSON literals:
    export const NAME: Type = <json>;
This script finds them, parses them with the standard json module and writes one JSON
file per constant, plus a manifest with the TSX hash so tests can detect drift.

Usage:
    python scripts/sync_from_tsx.py [--tsx web/GovernanceControlsPage.tsx] [--out agentic_governance/data] [--check]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONSTANTS = {
    "FAILURE_CATEGORIES": "failure_categories.json",
    "CF_FAMILIES": "cf_families.json",
    "TRUSTABLE": "trustable.json",
    "GOV_TIERS": "tiers.json",
    "GOV_OWNERS": "owners.json",
    "GOV_SOURCES": "sources.json",
    "REG_META": "reg_meta.json",
    "GOV_FAMILIES": "families.json",
    "USE_CASE_GUIDES": "use_cases.json",
    "GOV_NARRATIVE": "narrative.json",
    "GOV_DIMENSIONS": "dimensions.json",
    "GOV_TIER_FORMULA": "tier_formula.json",
    "INCIDENT_REGISTER": "incidents.json",
    "SITE_ROUTES": "site_routes.json",
    "GOV_RACI": "raci.json",
    "INTERACTION_SETTINGS": "interaction_settings.json",
}
_SENT = re.compile(r"(?<!e\.g)(?<!i\.e)\.\s+(?=[A-Z])")


def cf_details(tech_text: str) -> str:
    """CF family summaries from AgenticControlsPage.tsx (CONTROL_FAMILIES): purpose sentence, owner, nature, tier ladder."""
    m = re.search(r"export const CONTROL_FAMILIES\s*:[^=]*=\s*(?=\[)", tech_text)
    if not m:
        raise SystemExit("CONTROL_FAMILIES not found in AgenticControlsPage.tsx")
    fams, _ = json.JSONDecoder().raw_decode(tech_text, m.end())
    out = []
    for f in fams:
        purpose = f.get("explanation", "").split("Why it matters")[0].replace("Purpose:", "").strip()
        first = _SENT.split(purpose)[0].rstrip(".") + "."
        out.append({"code": f["code"], "name": f["name"], "owner": f.get("owner", ""), "nature": f.get("nature", ""),
                    "purpose": first[:1].upper() + first[1:], "tierLadder": f.get("tierLadder", [])})
    m2 = re.search(r"export const FAILURE_TAXONOMY\s*:[^=]*=\s*(?=\[)", tech_text)
    cats, _ = json.JSONDecoder().raw_decode(tech_text, m2.end()) if m2 else ([], 0)
    risks = [{"id": c["id"], "name": c["name"], "question": c.get("question", ""), "failureTypes": c.get("failureTypes", [])[:4]}
             for c in cats]
    return json.dumps({"source": "AgenticControlsPage.tsx", "sha256": hashlib.sha256(tech_text.encode("utf-8")).hexdigest(),
                       "families": out, "categories": risks}, ensure_ascii=False, indent=1) + "\n"


def cf_controls(tech_text: str) -> str:
    """The 66 granular technical controls (CF-n.m) from AgenticControlsPage.tsx CONTROL_FAMILIES[].controls."""
    m = re.search(r"export const CONTROL_FAMILIES\s*:[^=]*=\s*(?=\[)", tech_text)
    fams, _ = json.JSONDecoder().raw_decode(tech_text, m.end())
    out = []
    for f in fams:
        for c in f.get("controls", []):
            desc = re.sub(r"[*_`]+", "", c.get("description", "")).strip()
            first = _SENT.split(desc)[0].rstrip(".") + "." if desc else ""
            out.append({"id": c["id"], "family": f["code"], "title": c["title"], "summary": first,
                        "minTier": c.get("minTier", 1), "everyAgentMinimum": bool(c.get("everyAgentMinimum")),
                        "riskRefs": c.get("riskRefs", []), "agentTypes": c.get("agentTypes", []),
                        "owners": c.get("owners", []), "nature": c.get("nature", ""), "lifecycle": c.get("lifecycle", [])})
    return json.dumps({"source": "AgenticControlsPage.tsx", "count": len(out), "controls": out}, ensure_ascii=False, indent=1) + "\n"


_DECL = re.compile(r"export const (\w+)\s*:[^=]*=\s*(?=[\[{])")


def extract(tsx_text: str) -> dict:
    """Return {CONSTANT_NAME: parsed_json} for every JSON-literal export const."""
    dec = json.JSONDecoder()
    found = {}
    for m in _DECL.finditer(tsx_text):
        name = m.group(1)
        if name not in CONSTANTS:
            continue
        value, _end = dec.raw_decode(tsx_text, m.end())
        found[name] = value
    missing = set(CONSTANTS) - set(found)
    if missing:
        raise SystemExit(f"Missing constants in TSX: {sorted(missing)}")
    return found


def render(found: dict, tsx_text: str) -> dict:
    files = {fn: json.dumps(found[name], ensure_ascii=False, indent=1) + "\n" for name, fn in CONSTANTS.items()}
    files["manifest.json"] = json.dumps({
        "source": "GovernanceControlsPage.tsx",
        "sha256": hashlib.sha256(tsx_text.encode("utf-8")).hexdigest(),
        "files": sorted(CONSTANTS.values()),
    }, indent=1) + "\n"
    return files


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--tsx", default=str(ROOT / "web" / "GovernanceControlsPage.tsx"))
    ap.add_argument("--tech-tsx", default=str(ROOT / "web" / "AgenticControlsPage.tsx"))
    ap.add_argument("--out", default=str(ROOT / "agentic_governance" / "data"))
    ap.add_argument("--check", action="store_true", help="exit 1 if the JSON files are out of date")
    a = ap.parse_args(argv)
    text = Path(a.tsx).read_text(encoding="utf-8")
    files = render(extract(text), text)
    tech = Path(a.tech_tsx).read_text(encoding="utf-8")
    files["cf_details.json"] = cf_details(tech)
    files["cf_controls.json"] = cf_controls(tech)
    out = Path(a.out)
    stale = [fn for fn, body in files.items() if not (out / fn).exists() or (out / fn).read_text(encoding="utf-8") != body]
    if a.check:
        if stale:
            print("Out of date:", ", ".join(stale))
            return 1
        print("Data is in sync with", a.tsx)
        return 0
    out.mkdir(parents=True, exist_ok=True)
    for fn, body in files.items():
        (out / fn).write_text(body, encoding="utf-8")
    print(f"Wrote {len(files)} files to {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
