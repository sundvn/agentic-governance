"""Optional LLM pick of the reference guide (R2-1), behind --guide-pick.

The rules engine ranks the curated guides (same business domain only) and passes the top 3 structural candidates. The
LLM may only choose one of those ids or "none", with a one-line reason. Anything else is ignored and the rules'
choice stands. The pick never changes the tier or the controls; it only changes which guide the report names.
"""
from __future__ import annotations

import json
import re

from .. import data as D
from ..rules import GUIDE_MIN, Assessment
from ..text import fit_text
from .providers import Provider

PROMPT_VERSION = "guide-pick-1"
SYSTEM = ("You choose which curated reference guide, if any, matches an AI-agent use case. You are given the use case "
          "and up to three candidate guides that a rules engine found structurally similar. Choose a candidate only if it "
          "describes the same business function; otherwise choose \"none\". Return JSON only: "
          '{"choice": "<candidate id or none>", "reason": "<one line, at most 150 characters>"}')


def build_request(a: Assessment) -> dict:
    g = a.closest_guide or {}
    cands = []
    for c in g.get("candidates", []):
        u = D.use_case(c["id"]) or {}
        cands.append({"id": c["id"], "name": c["name"], "summary": u.get("oneLine", ""), "similarity": c["similarity"]})
    i = a.intake
    return {"use_case": i["name"], "description": i.get("description", ""), "domain": g.get("domain", ""),
            "agent_type": i["agent_type"], "candidates": cands}


def validate_pick(raw, a: Assessment) -> tuple[dict, str]:
    """(pick, note). pick = {choice: id|None, reason}. Only a listed candidate or 'none' is accepted."""
    cands = {c["id"]: c for c in (a.closest_guide or {}).get("candidates", [])}
    try:
        m = re.search(r"\{.*\}", raw or "", re.S)
        v = json.loads(m.group(0)) if m else {}
    except (json.JSONDecodeError, TypeError):
        v = {}
    choice = str(v.get("choice", "")).strip() if isinstance(v, dict) else ""
    reason = fit_text(str(v.get("reason", "")) if isinstance(v, dict) else "", 160)
    if choice.lower() == "none":
        return {"choice": None, "reason": reason}, "accepted: none"
    if choice in cands:
        return {"choice": choice, "reason": reason}, "accepted"
    return {}, f"ignored: {choice or 'no choice'} is not a candidate"


def pick_guide(a: Assessment, provider: Provider) -> Assessment:
    """Ask the LLM to choose among the rules' candidates; record the call in the audit record."""
    g = a.closest_guide or {}
    audit = {"prompt_version": PROMPT_VERSION, "candidates": [c["id"] for c in g.get("candidates", [])]}
    if not g.get("candidates"):
        audit["note"] = "no candidates; not asked"
    else:
        try:
            raw = provider.chat(SYSTEM, json.dumps(build_request(a), ensure_ascii=False))
            pick, note = validate_pick(raw, a)
        except Exception as e:  # noqa: BLE001 - the rules' choice stands
            pick, note = {}, f"failed: {type(e).__name__}"
        audit.update(pick=pick, note=note)
        if pick:
            if pick["choice"] is None:
                g.update(id=None, name=None, close=False, picked_by="llm", pick_reason=pick["reason"])
            else:
                c = next(x for x in g["candidates"] if x["id"] == pick["choice"])
                g.update(id=c["id"], name=c["name"], similarity=c["similarity"], close=c["similarity"] >= GUIDE_MIN,
                         picked_by="llm", pick_reason=pick["reason"])
    a.closest_guide = g
    a.llm_audit = {**(a.llm_audit or {}), "guide_pick": audit}
    return a
