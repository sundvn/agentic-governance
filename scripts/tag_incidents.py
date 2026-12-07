"""Tag the 78 site incidents with the agent types and sectors they involve (R2-6), from keywords in the title and the
'why' text. Writes agentic_governance/data/incident_tags.json. Tags from a weaker keyword are marked uncertain; an
empty list means the incident is not specific to any type or sector. Re-run after a data sync:

    python scripts/tag_incidents.py [--check]

The tags are keyword-derived (no LLM) and are an owner check: the site does not tag incidents itself.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "agentic_governance" / "data"
OUT = DATA / "incident_tags.json"

# (tag, strong pattern, weak pattern)
TYPES = [
    ("coding", r"claude code|cursor agent|cursor\b|antigravity|kiro|replit|gemini cli|amazon q|coding (agent|tool|assistant)|"
               r"codex|cline|zcode|terraform|prisma|npm packages?|pypi|github mcp|supabase mcp|repositor",
     r"production database|local testing|home directory|project files|version-control|deleted .*files|wiped"),
    ("open", r"openclaw|hermes|clawhub|moltbook|ai village|personal assistant|instinct ai",
     r"cowork|desktop|agentic browser|smart home"),
    ("platform", r"microsoft 365 copilot|copilot studio|agentforce|servicenow|now assist|chatgpt( connectors)?|perplexity comet|"
                 r"openai operator|asana|support bot|chatbot|gemini control|m365 copilot|microsoft copilot",
     r"\bcopilot\b|galileu|\bgemini\b"),
    ("engineered", r"trading (agent|bot)|vending machine|internal ai agent|curation agent|mcp server|postmark-mcp",
     r"\bagent powered by\b|booking api"),
]
SECTORS = [
    ("bfsi", r"\btrading\b|\beth\b|in tokens|crypto|\bbank|payments?\b|fintech", r"\$\d|money|invoices?"),
    ("public_sector", r"government|ministry|federal|department of|medicare|labor-court|archives|civil rights", r""),
    ("health", r"medicare|health|hospital|patient", r""),
    ("retail", r"dealership|chevrolet|bought .*eggs|vending|retail|store", r"airline|refund advice|subscription"),
]


def _tags(text: str, rules) -> tuple[list, list]:
    t = text.lower()
    strong = [k for k, s, _w in rules if s and re.search(s, t)]
    weak = [k for k, _s, w in rules if w and k not in strong and re.search(w, t)]
    return strong + weak, weak


def tag(x: dict) -> dict:
    text = f"{x['title']}. {x.get('why', '')}"
    types, tu = _tags(text, TYPES)
    sectors, su = _tags(text, SECTORS)
    return {"id": x["id"], "agent_types": types, "sectors": sectors,
            "uncertain": sorted(set(tu) | set(su))}


def build() -> str:
    xs = json.loads((DATA / "incidents.json").read_text(encoding="utf-8"))
    tags = [tag(x) for x in xs]
    return json.dumps({"source": "keyword tagging of incidents.json (scripts/tag_incidents.py); owner check",
                       "tags": tags}, ensure_ascii=False, indent=1) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="exit 1 if incident_tags.json is out of date")
    a = ap.parse_args(argv)
    new = build()
    if a.check:
        ok = OUT.exists() and OUT.read_text(encoding="utf-8") == new
        print("incident tags are up to date" if ok else "incident_tags.json is out of date: run scripts/tag_incidents.py")
        return 0 if ok else 1
    OUT.write_text(new, encoding="utf-8")
    print("wrote", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
