"""Contextual text for the selected controls: one LLM call per report, then a deterministic validator.

The LLM proposes; the rules decide. The tier and the selected controls are fixed before this call. The LLM may only:
  - write contextual_text / why_here / evidence for controls that are already selected,
  - propose additions (shown as 'suggested by analysis', never as must-haves) and drops (mandatory ones refused;
    others stay listed and are flagged for the reviewer),
  - suggest an owner role, KPIs, red flags, assumptions and a short summary (this folds in the old narrative call).
validate_contextual() enforces all of that, plus length budgets and guard_narrative on every free-text field.
Output contract (JSON):
  {"controls": [{"id", "contextual_text", "why_here", "evidence"}], "proposals": {"add": [{"id", "reason"}],
   "drop": [{"id", "reason"}]}, "owner_role", "kpis": [], "red_flags": [], "assumptions": [], "summary"}
"""
from __future__ import annotations

import datetime as _dt
import hashlib
import json
import os
import re
from pathlib import Path

from .. import data as D
from ..redact import redact
from ..rules import Assessment
from .narrative import guard_narrative
from .providers import Provider

PROMPT_VERSION = "contextualise-1"
LABEL = "Contextual text written by an LLM within fixed controls"
VARIES = "LLM text may vary between runs; tier and controls do not."
BUDGET = {"contextual_text": 220, "why_here": 120, "evidence": 160, "owner_role": 90, "kpi": 90, "red_flag": 80,
          "assumption": 160, "summary": 900, "reason": 140}
MAX_KPIS, MAX_FLAGS, MAX_ASSUMPTIONS, MAX_ADDS = 4, 5, 5, 3
MANDATORY_BASE = ("GC-2.1", "GC-2.3", "GC-5.2")

SYSTEM = (
    "You tailor an AI-agent governance report to one use case. The tier and the list of controls are FIXED by a rules "
    "engine; you must not change, dispute or restate the tier, and you may only write about the control ids given. "
    "For each given control write contextual_text (at most 220 characters: what this control means for THIS use case, "
    "concretely, naming the systems, people and actions in the description) and why_here (at most 120 characters). "
    "Add evidence (a short quote from the description) when you can. Do not repeat the canonical statement. "
    "You may propose additions or drops in proposals, with a reason; they are reviewed, not applied. "
    "Also give owner_role (the accountable role for this agent), up to 4 measurable kpis, up to 5 red_flags (observable "
    "warning signs), assumptions (anything you inferred) and a summary of 120-180 words for a risk committee. "
    "Return JSON only with keys controls, proposals, owner_role, kpis, red_flags, assumptions, summary.")


# ------------------------------------------------------------------ request

def selected_ids(a: Assessment) -> dict:
    """The ids the LLM may write about, by kind."""
    return {"gc": [s["id"] for s in a.steps], "gc_also": [x["id"] for x in a.also_applies],
            "cf": [c["code"] for c in a.cf], "cf_granular": [g["id"] for c in a.cf for g in c.get("controls", [])]}


def mandatory_ids(a: Assessment) -> set:
    """Controls an LLM drop proposal can never remove: GC-2.1, GC-2.3, GC-5.2 (+ GC-6.3 at Tier 4), the conditional
    controls that apply, CF-1 and CF-10 and the every-agent-minimum granular controls."""
    from ..intake import Intake
    from ..rules import _conditions
    out = set(MANDATORY_BASE) | ({"GC-6.3"} if a.tier >= 4 else set())
    i = Intake.from_dict(a.intake)
    out |= {cid for cid, (inc, _w) in _conditions(i, a.tier).items() if inc}
    out |= {"CF-1", "CF-10"}
    out |= {g["id"] for c in a.cf for g in c.get("controls", []) if g.get("minimum")}
    return out


def build_request(a: Assessment) -> dict:
    i = a.intake
    gc = []
    for s in a.steps:
        c = D.control(s["id"]) or {}
        gc.append({"id": s["id"], "title": s["title"], "statement": c.get("statement", s.get("step", ""))})
    cf = [{"id": c["code"], "title": c["name"], "at_tier": c.get("at_tier", ""),
           "granular": [f"{g['id']} {g['title']}" for g in c.get("controls", [])][:8]} for c in a.cf]
    return {
        "use_case": i["name"], "description": i.get("description", ""), "assumptions": i.get("assumptions", []),
        "agent_type": i["agent_type"], "role": i.get("role"), "sector": i["sector"], "actions": i["actions"],
        "users_affected": i["users_affected"], "jurisdictions": i["jurisdictions"],
        "tier": a.tier, "tier_reason": a.tier_line,
        "top_risks": [f"F{c['id']} {c['name']}" for c in a.categories],
        "interaction": [x["label"] for x in a.interaction],
        "governance_controls": gc, "technical_families": cf,
    }


def cache_key(a: Assessment, model: str) -> str:
    i = {k: v for k, v in a.intake.items() if k != "source_text"}
    blob = json.dumps(i, sort_keys=True, ensure_ascii=False) + a.data_sha256 + (model or "") + PROMPT_VERSION
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()


def cache_dir(explicit: str | None = None) -> Path | None:
    """Opt-in local cache: --cache DIR or AG_LLM_CACHE=DIR. Off by default."""
    d = explicit or os.environ.get("AG_LLM_CACHE", "").strip()
    return Path(d) if d else None


# ------------------------------------------------------------------ validator

_SENT = re.compile(r"(?<=[.!?])\s+")


def truncate(text: str, limit: int) -> str:
    """Clip to `limit` characters at a sentence boundary (or a word boundary with an ellipsis)."""
    t = " ".join(str(text or "").split())
    if len(t) <= limit:
        return t
    out = ""
    for sent in _SENT.split(t):
        nxt = (out + " " + sent).strip()
        if len(nxt) > limit:
            break
        out = nxt
    if out:
        return out
    return t[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:") + "…"


def _clean(text, limit: int, a: Assessment, allowed: set, actions: list | None = None, label: str = "") -> str:
    """Strip markup, run guard_narrative (drops sentences naming another tier or unselected ids), clip to the budget."""
    if not isinstance(text, str):
        return ""
    t = " ".join(re.sub(r"<[^>]+>", "", text).split())
    g = guard_narrative(t, a, extra_allowed=allowed)
    if actions is not None and label and len(g) < len(t):
        actions.append(f"{label}: sentence(s) naming another tier or an unselected control removed")
    return truncate(g, limit)


def validate_contextual(raw, a: Assessment) -> tuple[dict, list]:
    """Return (clean, actions). clean = {controls: {id: {...}}, suggested, flagged, owner_role, kpis, red_flags,
    assumptions, summary}. actions = list of validator interventions (strings). Never raises."""
    actions: list[str] = []
    if isinstance(raw, str):
        m = re.search(r"\{.*\}", raw, re.S)
        try:
            raw = json.loads(m.group(0)) if m else None
        except json.JSONDecodeError:
            raw = None
    if not isinstance(raw, dict):
        return {"controls": {}, "suggested": [], "flagged": [], "owner_role": "", "kpis": [], "red_flags": [],
                "assumptions": [], "summary": ""}, ["unparseable LLM output: canonical text used throughout"]
    sel = selected_ids(a)
    selected = set(sel["gc"]) | set(sel["gc_also"]) | set(sel["cf"]) | set(sel["cf_granular"])
    catalog = D.catalog_ids()
    mand = mandatory_ids(a)
    # additions first, so accepted ids may be named in the free text
    suggested = []
    props = raw.get("proposals") if isinstance(raw.get("proposals"), dict) else {}
    for p in props.get("add") or []:
        pid = p.get("id") if isinstance(p, dict) else p
        if not isinstance(pid, str):
            continue
        if pid not in catalog:
            actions.append(f"add {pid}: not in the catalog, ignored")
        elif pid in selected:
            actions.append(f"add {pid}: already selected, ignored")
        elif len(suggested) >= MAX_ADDS:
            actions.append(f"add {pid}: over the {MAX_ADDS}-addition cap, ignored")
        elif pid in {x["id"] for x in suggested}:
            actions.append(f"add {pid}: duplicate, ignored")
        else:
            c = D.control(pid) or D.cf_control(pid) or {"title": D.cf_name(pid)}
            suggested.append({"id": pid, "title": c.get("title", ""), "reason": p.get("reason", "") if isinstance(p, dict) else ""})
            actions.append(f"add {pid}: accepted as suggested by analysis (not a must-have)")
    allowed = selected | {s["id"] for s in suggested}
    for s in suggested:
        s["reason"] = _clean(s["reason"], BUDGET["reason"], a, allowed)
    flagged = []
    for p in props.get("drop") or []:
        pid = p.get("id") if isinstance(p, dict) else p
        reason = _clean(p.get("reason", "") if isinstance(p, dict) else "", BUDGET["reason"], a, allowed)
        if not isinstance(pid, str) or pid not in selected:
            actions.append(f"drop {pid}: not a selected control, ignored")
        elif pid in mand:
            actions.append(f"drop {pid}: refused (mandatory or floor control)")
        else:
            flagged.append({"id": pid, "reason": reason or "no reason given"})
            actions.append(f"drop {pid}: kept and flagged for reviewer")
    controls = {}
    for c in raw.get("controls") or []:
        if not isinstance(c, dict):
            continue
        cid = c.get("id")
        if cid not in catalog:
            actions.append(f"control {cid}: not in the catalog, dropped")
            continue
        if cid not in selected:
            actions.append(f"control {cid}: not selected for this use case, dropped")
            continue
        raw_text = " ".join(str(c.get("contextual_text") or "").split())
        text = _clean(raw_text, BUDGET["contextual_text"], a, allowed, actions, f"control {cid}")
        if not text:
            actions.append(f"control {cid}: empty after checks, canonical text used")
            continue
        if len(raw_text) > BUDGET["contextual_text"]:
            actions.append(f"control {cid}: contextual_text truncated to {BUDGET['contextual_text']}")
        canon = (D.control(cid) or {}).get("statement", "")
        if canon and _similar(text, canon):
            actions.append(f"control {cid}: restates the canonical statement, canonical text used")
            continue
        why = _clean(c.get("why_here", ""), BUDGET["why_here"], a, allowed)
        if isinstance(c.get("why_here"), str) and len(" ".join(c["why_here"].split())) > BUDGET["why_here"]:
            actions.append(f"control {cid}: why_here truncated to {BUDGET['why_here']}")
        controls[cid] = {"contextual_text": text, "why_here": why,
                         "evidence": _clean(c.get("evidence", ""), BUDGET["evidence"], a, allowed)}
    def _list(key, n, lim):
        xs = [x for x in (raw.get(key) or []) if isinstance(x, str) and x.strip()] if isinstance(raw.get(key), list) else []
        if len(xs) > n:
            actions.append(f"{key}: kept the first {n} of {len(xs)}")
        return [y for y in (_clean(x, lim, a, allowed, actions, key) for x in xs[:n]) if y]
    clean = {"controls": controls, "suggested": suggested, "flagged": flagged,
             "owner_role": _clean(raw.get("owner_role", ""), BUDGET["owner_role"], a, allowed, actions, "owner_role"),
             "kpis": _list("kpis", MAX_KPIS, BUDGET["kpi"]), "red_flags": _list("red_flags", MAX_FLAGS, BUDGET["red_flag"]),
             "assumptions": _list("assumptions", MAX_ASSUMPTIONS, BUDGET["assumption"]),
             "summary": _clean(raw.get("summary", ""), BUDGET["summary"], a, allowed, actions, "summary")}
    n_shown = len(a.steps) + len(a.cf)
    n_ctx = sum(1 for k in controls if k in set(sel["gc"]) | set(sel["cf"]))
    if n_ctx < n_shown:
        actions.append(f"{n_shown - n_ctx} of {n_shown} shown controls have no valid contextual text: canonical text used")
    return clean, actions


def _similar(a: str, b: str) -> bool:
    ta, tb = set(re.findall(r"[a-z]{4,}", a.lower())), set(re.findall(r"[a-z]{4,}", b.lower()))
    return bool(ta) and len(ta & tb) / len(ta) > 0.8


# ------------------------------------------------------------------ apply

def apply(a: Assessment, clean: dict, audit: dict | None = None) -> Assessment:
    """Attach validated contextual content to the Assessment. Tier, steps and CF lists are not changed."""
    for s in a.steps:
        c = clean["controls"].get(s["id"])
        if c:
            s["contextual"], s["why_here"], s["ctx_evidence"] = c["contextual_text"], c["why_here"], c["evidence"]
    for f in a.cf:
        c = clean["controls"].get(f["code"])
        if c:
            f["contextual"], f["why_here"] = c["contextual_text"], c["why_here"]
        for g in f.get("controls", []):
            cg = clean["controls"].get(g["id"])
            if cg:
                g["contextual"] = cg["contextual_text"]
    a.suggested, a.flagged = clean["suggested"], clean["flagged"]
    a.contextual = {k: clean[k] for k in ("owner_role", "kpis", "red_flags", "assumptions", "summary")}
    a.contextual["label"] = LABEL
    a.contextual["cached"] = bool(audit and audit.get("cache") in ("hit", "miss"))
    if audit is not None:
        a.llm_audit = audit
    return a


def contextualise(a: Assessment, provider: Provider, use_redaction: bool = False, redact_terms: list[str] | None = None,
                  cache: str | None = None) -> Assessment:
    """One LLM call (or a cache hit), validated, applied. Returns the same Assessment with contextual fields."""
    payload = json.dumps(build_request(a), ensure_ascii=False)
    if use_redaction:
        payload, _ = redact(payload, redact_terms)
    model = getattr(provider.cfg, "model", "")
    cdir = cache_dir(cache)
    key = cache_key(a, model)
    raw, cache_state = None, "off"
    if cdir is not None:
        f = cdir / f"{key}.json"
        if f.exists():
            raw, cache_state = f.read_text(encoding="utf-8"), "hit"
    if raw is None:
        raw = provider.chat(SYSTEM, payload)
        if cdir is not None:
            cdir.mkdir(parents=True, exist_ok=True)
            (cdir / f"{key}.json").write_text(raw, encoding="utf-8")
            cache_state = "miss"
    clean, actions = validate_contextual(raw, a)
    audit = {"provider": provider.cfg.name, "model": model, "prompt_version": PROMPT_VERSION,
             "data_sha256": a.data_sha256, "cache": cache_state, "cache_key": key if cdir is not None else "",
             "validated": clean, "validator_actions": actions,
             "timestamp": _dt.datetime.now(_dt.timezone.utc).isoformat(timespec="seconds"),
             "note": "" if cdir is not None else VARIES}
    return apply(a, clean, audit)
