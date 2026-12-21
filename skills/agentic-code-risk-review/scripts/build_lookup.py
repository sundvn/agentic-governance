#!/usr/bin/env python3
"""Generate the lookup files for the agentic-code-risk-review skill from the repository data.

Sources:
  agentic_governance/data/*.json        failure categories, dimensions, tiers, tier formula, GC controls, CF controls
  web/AgenticControlsPage.tsx           external sources (OWASP, NIST, MITRE ATLAS, ...) attached to each CF control
                                        (these are not exported to the synced JSON)

Writes (next to the skill):
  references/framework-lookup.md        human/agent readable tables
  references/framework-lookup.json      the same data, machine readable

Usage:
  python3 skills/agentic-code-risk-review/scripts/build_lookup.py [--check]
  --check exits 1 if the files are out of date.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
ROOT = SKILL.parents[1]
DATA = ROOT / "agentic_governance" / "data"
TECH = ROOT / "web" / "AgenticControlsPage.tsx"
OUT_MD = SKILL / "references" / "framework-lookup.md"
OUT_JSON = SKILL / "references" / "framework-lookup.json"
BT = chr(96)


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def cf_sources_from_tsx() -> dict:
    text = TECH.read_text(encoding="utf-8")
    m = re.search(r"export const CONTROL_FAMILIES\s*:[^=]*=\s*(?=\[)", text)
    fams, _ = json.JSONDecoder().raw_decode(text, m.end())
    return {c["id"]: c.get("sources", []) for f in fams for c in f.get("controls", [])}


def cf_ref(s: dict):
    """Short external reference for a CF source; None for vendor, lab and product documentation."""
    kind, rid, label = s.get("kind"), s.get("refId"), s.get("label", "")
    if kind == "owasp":
        if rid and re.fullmatch(r"ASI\d\d", rid):
            return "OWASP " + rid
        if rid and re.fullmatch(r"LLM\d\d", rid):
            return "OWASP " + rid + ":2025"
        return label if label.startswith("OWASP") else "OWASP " + label
    if kind == "nist":
        if rid == "NIST-RMF" or label == "NIST AI RMF":
            return "NIST AI RMF"
        if rid == "NIST-600" or label == "NIST AI 600-1":
            return "NIST AI 600-1"
        if rid == "NCCOE" or label == "NIST NCCoE":
            return "NIST NCCoE agent identity paper"
        if rid == "COSAIS" or label == "COSAiS":
            return "NIST COSAiS"
        if rid == "CAISI":
            return "NIST/CAISI agent hijacking evaluations"
        return label
    if kind == "mitre":
        return "MITRE ATLAS " + rid if rid else label
    if kind in ("standard", "regulation", "government", "csa"):
        table = {
            "ISO": "ISO/IEC 42001/42005/42006", "ISO/IEC 42006": "ISO/IEC 42006", "ISO AI": "ISO/IEC 42001/42005/42006",
            "DPDP": "DPDP Rules 2025", "DPDP Rules 2025 (MeitY)": "DPDP Rules 2025", "Gazette": "DPDP Rules 2025",
            "EU12": "EU AI Act Art. 12", "EU14": "EU AI Act Art. 14", "EU AI Act Art. 14": "EU AI Act Art. 14",
            "EU AI Act consolidated text": "EU AI Act", "EU GPAI obligations": "EU AI Act (GPAI obligations)",
            "IMDA": "IMDA MGF for Agentic AI", "IMDA MGF for Agentic AI": "IMDA MGF for Agentic AI",
            "FIVEEYES": "Five Eyes agentic AI guidance", "Careful Adoption of Agentic AI Services": "Five Eyes agentic AI guidance",
            "INDIA-GL": "India AI Governance Guidelines", "India AI Governance Guidelines": "India AI Governance Guidelines",
            "AICM": "CSA AICM", "CSA AICM": "CSA AICM", "MAESTRO": "CSA MAESTRO",
        }
        if rid in table:
            return table[rid]
        if label in table:
            return table[label]
        if label.startswith("AISI"):
            return "UK AISI"
        alias = {"A2A spec": "A2A protocol specification", "A2A v1.0 changes": "A2A protocol specification",
                 "A2A enterprise features": "A2A protocol specification",
                 "OTel GenAI agent spans": "OpenTelemetry GenAI agent spans",
                 "MCP authorization (2026-07-28)": "MCP authorization spec (2026-07-28)"}
        return alias.get(label, label)
    return None


GC_REF = {
    "IMDA": "IMDA MGF for Agentic AI", "ISO42001": "ISO/IEC 42001", "ISO42005": "ISO/IEC 42005",
    "ISO42006": "ISO/IEC 42006", "ISO27001": "ISO/IEC 27001", "ISO27701": "ISO/IEC 27701",
    "NISTGOV": "NIST AI RMF (GOVERN)", "NISTPB": "NIST AI RMF Playbook",
    "EU4": "EU AI Act Art. 4", "EU14": "EU AI Act Art. 14", "EU26": "EU AI Act Art. 26", "EU27": "EU AI Act Art. 27",
    "EU43": "EU AI Act Art. 43", "EU50": "EU AI Act Art. 50", "EU73": "EU AI Act Art. 73",
    "MAS": "MAS AI risk management guidelines", "HKMA": "HKMA agentic AI discussion paper",
    "CERTDIR": "CERT-In Directions", "CERTAUD": "CERT-In AI security auditing guidelines", "DPDP": "DPDP Rules 2025",
    "RBI": "RBI FREE-AI report", "MEITY": "India AI Governance Guidelines", "IIA": "IIA Three Lines Model",
    "FIVEEYES": "Five Eyes agentic AI guidance", "CSA": "CSA AICM", "PCPD": "PCPD Hong Kong agentic AI guidance",
    # OPED1 / OPED2 are newspaper opinion pieces, not standards or regulations; left out of the lookup.
}


def dedupe(xs):
    out = []
    for x in xs:
        if x and x not in out:
            out.append(x)
    return out


def build():
    fc = load("failure_categories.json")
    details = load("cf_details.json")
    dims = load("dimensions.json")
    formula = load("tier_formula.json")
    tiers = load("tiers.json")
    fams = load("families.json")
    cf = load("cf_controls.json")
    cffam = {f["code"]: f["name"] for f in load("cf_families.json")}
    srcs = cf_sources_from_tsx()

    cats = []
    for i, name in enumerate(fc, 1):
        d = next((c for c in details["categories"] if c["id"] == i), {})
        cats.append({"id": f"F{i}", "name": name, "question": d.get("question", ""), "examples": d.get("failureTypes", [])})

    dimensions = []
    for d in dims:
        a = {x["score"]: x for x in d["anchors"]}
        dimensions.append({"code": d["code"], "name": d["name"], "question": d["question"], "override": bool(d["override"]),
                           "anchor_0": a[0]["text"], "anchor_3": a[3]["text"], "override_trigger": d.get("overrideTrigger", ""),
                           "linked_cf": d.get("linkedCF", [])})

    gc = []
    for f in fams:
        for c in f["controls"]:
            gc.append({"id": c["id"], "family": f["code"], "family_name": f["name"], "title": c["title"],
                       "min_tier": c["minTier"], "failure_categories": [f"F{n}" for n in c["riskRefs"]],
                       "linked_cf_families": c["cfLinks"], "external_refs": dedupe(GC_REF.get(r) for r in c["refs"])})

    cfs = []
    for c in cf["controls"]:
        refs = dedupe(cf_ref(s) for s in srcs.get(c["id"], []))
        cfs.append({"id": c["id"], "family": c["family"], "family_name": cffam.get(c["family"], ""), "title": c["title"],
                    "min_tier": c["minTier"], "every_agent_minimum": bool(c["everyAgentMinimum"]),
                    "failure_categories": [f"F{n}" for n in c["riskRefs"]], "agent_types": c["agentTypes"],
                    "external_refs": refs, "owasp_refs": [r for r in refs if r.startswith("OWASP")]})

    tier_list = [{"tier": t["tier"], "name": t["name"]} for t in tiers]
    bands = sorted(formula["thresholds"], key=lambda t: t["tier"])
    overrides = [d["code"] for d in dimensions if d["override"]]

    data = {"generated_by": "skills/agentic-code-risk-review/scripts/build_lookup.py",
            "sources": ["agentic_governance/data/*.json", "web/AgenticControlsPage.tsx (CF external sources)"],
            "counts": {"failure_categories": len(cats), "dimensions": len(dimensions), "governance_controls": len(gc),
                       "governance_families": len(fams), "technical_controls": len(cfs), "technical_families": len(cffam)},
            "tier_formula": {"max": formula["max"], "bands": bands, "override_dimensions": overrides,
                             "override_score": formula["overrideScore"], "override_min_tier": formula["overrideMinTier"],
                             "tier4_triad": ["D2", "D3", "D10"]},
            "tiers": tier_list, "failure_categories": cats, "dimensions": dimensions,
            "governance_controls": gc, "technical_controls": cfs}

    L = []
    w = L.append
    c = data["counts"]
    w("# Framework lookup: Governing Agentic AI")
    w("")
    w("Generated by " + BT + "scripts/build_lookup.py" + BT + " from " + BT + "agentic_governance/data/*.json" + BT + " and the external sources attached to")
    w("each technical control in " + BT + "web/AgenticControlsPage.tsx" + BT + ". Do not edit by hand; re-run the script after the data changes.")
    w("")
    w(f"Counts: {c['failure_categories']} failure categories (F1-F{c['failure_categories']}), {c['dimensions']} risk dimensions "
      f"(D1-D{c['dimensions']}), {c['governance_controls']} governance controls in {c['governance_families']} families (GC-1 to "
      f"GC-{c['governance_families']}), {c['technical_controls']} granular technical controls in {c['technical_families']} families "
      f"(CF-1 to CF-{c['technical_families']}).")
    w("")
    w("Further reading: https://governing-agentic-ai.ai.studio/")
    w("")
    w("## Tiers")
    w("")
    w("| Tier | Name | Score (sum of D1-D10, 0-30) |")
    w("|---|---|---|")
    rng = {1: "0-7", 2: "8-15", 3: "16-23", 4: "24-30"}
    for t in tier_list:
        w(f"| Tier {t['tier']} | {t['name']} | {rng[t['tier']]} |")
    w("")
    w(f"Override dimensions: {', '.join(overrides)}. Any of them at {formula['overrideScore']} sets at least Tier "
      f"{formula['overrideMinTier']}. D2, D3 and D10 all at 3 set Tier 4. The repository engine adds minimum tiers on top of "
      "these rules (see SCORING.md); the highest tier wins.")
    w("")
    w("## Failure categories")
    w("")
    w("| ID | Category | Question | Example failures |")
    w("|---|---|---|---|")
    for x in cats:
        w(f"| {x['id']} | {x['name']} | {x['question']} | {', '.join(x['examples'])} |")
    w("")
    w("## Risk dimensions D1-D10")
    w("")
    w("The score-0 and score-3 anchors are the site's text. Scores 1 and 2 are interpolated in the source data.")
    w("")
    w("| ID | Dimension | Override | Score 0 | Score 3 | Linked CF families |")
    w("|---|---|---|---|---|---|")
    for d in dimensions:
        w(f"| {d['code']} | {d['name']} | {'yes' if d['override'] else 'no'} | {d['anchor_0']} | {d['anchor_3']} | {', '.join(d['linked_cf'])} |")
    w("")
    w("## Governance controls (GC): 40 controls in GC-1 to GC-10")
    w("")
    w("| ID | Control | Min tier | Failure categories | Linked CF families | External references |")
    w("|---|---|---|---|---|---|")
    for g in gc:
        w(f"| {g['id']} | {g['title']} | {g['min_tier']} | {', '.join(g['failure_categories'])} | {', '.join(g['linked_cf_families'])} | "
          f"{'; '.join(g['external_refs']) or '-'} |")
    w("")
    w("## Granular technical controls (CF): 66 controls in CF-1 to CF-14")
    w("")
    w("Every-agent marks the controls the framework lists as the minimum for every agent. Agent types: coding, engineered, "
      "platform, open (open / ambient).")
    w("")
    w("| ID | Control | Family | Min tier | Every agent | Failure categories | Agent types | External references |")
    w("|---|---|---|---|---|---|---|---|")
    for x in cfs:
        w(f"| {x['id']} | {x['title']} | {x['family']} {x['family_name']} | {x['min_tier']} | {'yes' if x['every_agent_minimum'] else ''} | "
          f"{', '.join(x['failure_categories'])} | {', '.join(x['agent_types'])} | {'; '.join(x['external_refs']) or '-'} |")
    w("")
    w("A dash means the repository records no external reference of these kinds for that control. Do not add references that are")
    w("not listed here.")
    w("")
    return "\n".join(L), json.dumps(data, ensure_ascii=False, indent=1) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    md, js = build()
    stale = [p for p, body in ((OUT_MD, md), (OUT_JSON, js)) if not p.exists() or p.read_text(encoding="utf-8") != body]
    if a.check:
        if stale:
            print("Out of date:", ", ".join(str(p.relative_to(ROOT)) for p in stale))
            return 1
        print("Skill lookup is up to date")
        return 0
    OUT_MD.parent.mkdir(parents=True, exist_ok=True)
    OUT_MD.write_text(md, encoding="utf-8")
    OUT_JSON.write_text(js, encoding="utf-8")
    print("Wrote", OUT_MD.relative_to(ROOT), "and", OUT_JSON.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())

