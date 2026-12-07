"""Evaluation helpers for scripts/eval_cases.py and the golden tests: the 16 fixtures (10 curated guides + 6 cases),
the scorecard metrics and an optional LLM-as-judge rubric."""
from __future__ import annotations

import json
import re
from pathlib import Path

from . import data as D
from .intake import Intake
from .rules import Assessment, assess

ROOT = Path(__file__).resolve().parents[1]
CASES_DIR = ROOT / "tests" / "fixtures" / "cases"
LLM_DIR = ROOT / "tests" / "fixtures" / "llm"
V2_DIR = ROOT / "tests" / "fixtures" / "usecases_v2"
EXPECTED_CASES = {"case1": 3, "case2": 4, "case3": 3, "case4": 4, "case5": 2, "case6": 4}
# Round-2 cases (Sundar's v2 set): the tiers his RATINGS.md accepts, with A3 and P1 as corrected by the round-2 brief
# (A3 T4 through money and the critical-function flag; P1 T3, not the old critical-infrastructure T4) and E2 T3.
EXPECTED_V2 = {"A1": 4, "A2": 4, "A3": 4, "C1": 3, "C2": 3, "C3": 3, "E1": 3, "E2": 3, "E3": 3,
               "P1": 3, "P2": 3, "P3": 3, "P4": 3}
EXPECTED_V2_TYPE = {"A": "open", "C": "coding", "E": "engineered", "P": "platform"}
# Guides that are correct for each v2 case; None means 'no close guide' is the right answer.
ACCEPTABLE_V2_GUIDES = {"A1": {None}, "A2": {None}, "A3": {None}, "C1": {"coding-agent", None},
                        "C2": {"coding-agent", None}, "C3": {"coding-agent", None}, "E1": {"insurance-claims"},
                        "E2": {"procurement-ap", None}, "E3": {None}, "P1": {"customer-service", None},
                        "P2": {"it-ops-sre"}, "P3": {"procurement-ap"}, "P4": {"hr-screening"}}

JUDGE_SYSTEM = ("You grade the contextual text of an AI-agent governance report. For the use case and the controls given, "
                "score 1-5: specificity (is each text about THIS use case?), faithfulness (does it stay within the control and "
                "the facts given?), actionability (can an owner act on it?). Return JSON only: "
                '{"specificity": n, "faithfulness": n, "actionability": n, "comment": "one sentence"}')


def case_files() -> list[Path]:
    return sorted(CASES_DIR.glob("case*.txt"))


def fixtures() -> list[dict]:
    """[{slug, kind, expected, intake, guide_id, text}] for the 10 guides and the 6 cases."""
    out = []
    for u in D.use_cases():
        out.append({"slug": u["id"], "kind": "guide", "expected": u["tier"], "guide_id": u["id"], "text": "",
                    "intake": {**u["intake"], "name": u["name"], "description": u["oneLine"]}})
    for t in case_files():
        key = t.name.split("_")[0]
        out.append({"slug": t.stem, "kind": "case", "expected": EXPECTED_CASES[key], "guide_id": None,
                    "text": t.read_text(encoding="utf-8"), "intake": json.loads(t.with_suffix(".intake.json").read_text(encoding="utf-8"))})
    return out


def v2_files() -> list[Path]:
    return sorted(V2_DIR.glob("*.txt"))


def v2_fixtures() -> list[dict]:
    """[{slug, code, kind, expected, intake, guide_id, text}] for the 13 round-2 cases (reviewed intakes)."""
    out = []
    for t in v2_files():
        code = t.name.split("_")[0]
        out.append({"slug": t.stem, "code": code, "kind": "v2", "expected": EXPECTED_V2[code], "guide_id": None,
                    "text": t.read_text(encoding="utf-8"),
                    "intake": json.loads(t.with_suffix(".intake.json").read_text(encoding="utf-8"))})
    return out


def assess_fixture(f: dict) -> Assessment:
    return assess(Intake.from_dict(f["intake"]), guide_id=f["guide_id"])


def shown_controls(a: Assessment) -> list[tuple[str, str]]:
    """(id, text) for every control rendered with text on the visual report: GC must-haves and CF families."""
    return [(s["id"], s.get("contextual", "")) for s in a.steps] + [(c["code"], c.get("contextual", "")) for c in a.cf]


def contextual_share(a: Assessment) -> float:
    """Share of shown controls with non-generic contextual text: present (validated), not a restatement of the canonical
    statement (the validator already refuses those) and not repeated verbatim for another control."""
    rows = shown_controls(a)
    if not rows:
        return 0.0
    texts = [t for _i, t in rows if t]
    dup = {t for t in texts if texts.count(t) > 1}
    ok = sum(1 for _i, t in rows if t and t not in dup and len(t) >= 40)
    return ok / len(rows)


def judge(a: Assessment, provider) -> dict:
    payload = json.dumps({"use_case": a.intake["name"], "description": a.intake.get("description", ""),
                          "controls": [{"id": i, "text": t} for i, t in shown_controls(a) if t]}, ensure_ascii=False)
    raw = provider.chat(JUDGE_SYSTEM, payload)
    m = re.search(r"\{.*\}", raw or "", re.S)
    try:
        d = json.loads(m.group(0)) if m else {}
    except json.JSONDecodeError:
        d = {}
    out = {k: int(d[k]) for k in ("specificity", "faithfulness", "actionability") if isinstance(d.get(k), (int, float)) and 1 <= d[k] <= 5}
    out["comment"] = str(d.get("comment", ""))[:200]
    return out


def scorecard_row(f: dict, a: Assessment, pages: int | None, judged: dict | None) -> dict:
    acts = a.llm_audit.get("validator_actions", []) if a.llm_audit else []
    return {"fixture": f["slug"], "kind": f["kind"], "expected_tier": f["expected"], "tier": a.tier,
            "tier_ok": a.tier == f["expected"], "sum": a.score, "binding": a.tier_line,
            "contextual_pct": round(100 * contextual_share(a)), "validator_interventions": len(acts),
            "validator_actions": acts, "pages": pages, "judge": judged or {}}
