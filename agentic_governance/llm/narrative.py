"""Narrative around a deterministic Assessment. The LLM never changes the tier or the controls:
the report renders those from the Assessment, and guard_narrative removes sentences that contradict them."""
from __future__ import annotations

import json
import re

from ..redact import redact
from ..rules import Assessment
from .providers import Provider

SYSTEM = ("You write a short executive summary (120-180 words) of an AI-agent governance assessment for a risk committee. "
          "Use ONLY the facts in the JSON. Do not change, add or dispute the tier, controls, approver or cadence. "
          "Plain English, no headings, no bullet lists.")


def write_narrative(a: Assessment, provider: Provider, use_redaction: bool = False, redact_terms: list[str] | None = None) -> str:
    facts = {
        "use_case": a.intake["name"], "description": a.intake.get("description", ""), "tier": a.tier, "tier_name": a.tier_name,
        "why": a.tier_reasons, "top_categories": [c["name"] for c in a.categories],
        "must_have_controls": [f"{s['id']} {s['title']}" for s in a.steps], "approver": a.approver,
        "reporting": a.reporting, "audit": a.audit, "stop_condition": a.stop,
        "agent_type": a.intake.get("agent_type"), "role": a.intake.get("role"), "type_focus": a.agent_focus,
        "role_obligations": [o["text"] for o in a.role_obligations][:6],
        "trustable_highlights": [f"{t['name']}: {t['line']}" for t in a.trustable],
    }
    payload = json.dumps(facts, ensure_ascii=False)
    if use_redaction:
        payload, _ = redact(payload, redact_terms)
    text = provider.chat(SYSTEM, payload)
    return guard_narrative(text, a)


def guard_narrative(text: str, a: Assessment, extra_allowed: set | None = None) -> str:
    """Drop sentences that name a different tier or control ids (GC or CF) not in the assessment."""
    allowed = {s["id"] for s in a.steps} | {x["id"] for x in a.also_applies} | {x["id"] for x in a.suggested}
    allowed |= {c["code"] for c in a.cf} | {g["id"] for c in a.cf for g in c.get("controls", [])}
    allowed |= set(extra_allowed or ())
    keep = []
    for sent in re.split(r"(?<=[.!?])\s+", (text or "").strip()):
        tiers = {int(n) for n in re.findall(r"\b(?:Tier|T)\s*-?\s*([1-4])\b", sent, re.I)}
        ids = set(re.findall(r"\b(?:GC|CF)-\d+(?:\.\d+)?\b", sent))
        if tiers - {a.tier} or (ids - allowed):
            continue
        keep.append(sent)
    return " ".join(keep).strip()
