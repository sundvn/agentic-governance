#!/usr/bin/env python3
"""Eval scorecard for the hybrid engine: tier vs expected, share of shown controls with non-generic contextual text,
validator interventions, PDF page count and (optionally) an LLM-as-judge rubric.

Live run (needs an LLM; the cases go through extraction from their .txt first):
    python scripts/eval_cases.py --provider claude-code --allow-remote --judge
Offline run with the recorded responses (synthetic; used by the tests):
    python scripts/eval_cases.py --fixtures
Options: --guides also scores the 10 curated guides; --out DIR writes scorecard.json and scorecard.md.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agentic_governance.evaluation import (CASES_DIR, LLM_DIR, assess_fixture, fixtures, judge,  # noqa: E402
                                           scorecard_row)
from agentic_governance.intake import Intake  # noqa: E402
from agentic_governance.llm import draft_intake, get_provider  # noqa: E402
from agentic_governance.llm.contextualise import contextualise  # noqa: E402
from agentic_governance.llm.fixture_provider import FixtureProvider  # noqa: E402
from agentic_governance.llm.providers import ProviderConfig, ProviderError  # noqa: E402
from agentic_governance.rules import assess  # noqa: E402


def run(provider, guides: bool = False, do_judge: bool = False, pages: bool = True, extract: bool = True) -> list[dict]:
    rows = []
    for f in fixtures():
        if f["kind"] == "guide" and not guides:
            continue
        if f["kind"] == "case" and extract:
            intake, _info = draft_intake(f["text"], provider)
            a = assess(intake)
        else:
            a = assess_fixture(f) if f["kind"] == "guide" else assess(Intake.from_dict(f["intake"]))
        a = contextualise(a, provider)
        n_pages = None
        if pages:
            try:
                from agentic_governance.pdf import fit_report
                n_pages = fit_report(a)["pages"]
            except ImportError:
                n_pages = None
        judged = judge(a, provider) if do_judge else None
        rows.append(scorecard_row(f, a, n_pages, judged))
    return rows


def summary(rows: list[dict]) -> dict:
    n = len(rows) or 1
    js = [r["judge"] for r in rows if r["judge"]]
    return {"fixtures": len(rows), "tier_matches": sum(r["tier_ok"] for r in rows),
            "contextual_pct_mean": round(sum(r["contextual_pct"] for r in rows) / n),
            "contextual_pct_min": min((r["contextual_pct"] for r in rows), default=0),
            "validator_interventions": sum(r["validator_interventions"] for r in rows),
            "two_pages": all(r["pages"] in (2, None) for r in rows),
            "judge_mean": {k: round(sum(j.get(k, 0) for j in js) / len(js), 2) for k in ("specificity", "faithfulness", "actionability")} if js else {}}


def as_markdown(rows: list[dict], s: dict, label: str) -> str:
    L = [f"# Eval scorecard ({label})", "", "| Fixture | Expected | Got | Sum | Contextual % | Validator | Pages | Judge (S/F/A) |",
         "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        j = r["judge"]
        jj = f"{j.get('specificity', '-')}/{j.get('faithfulness', '-')}/{j.get('actionability', '-')}" if j else "-"
        L.append(f"| {r['fixture']} | T{r['expected_tier']} | T{r['tier']}{'' if r['tier_ok'] else ' ✗'} | {r['sum']} | "
                 f"{r['contextual_pct']} | {r['validator_interventions']} | {r['pages'] if r['pages'] is not None else '-'} | {jj} |")
    L += ["", f"Tier matches {s['tier_matches']}/{s['fixtures']} · contextual text mean {s['contextual_pct_mean']}% "
              f"(min {s['contextual_pct_min']}%) · validator interventions {s['validator_interventions']} · "
              f"two pages: {'yes' if s['two_pages'] else 'NO'}" + (f" · judge {s['judge_mean']}" if s["judge_mean"] else ""), ""]
    return "\n".join(L)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--fixtures", action="store_true", help="use the recorded (synthetic) responses in tests/fixtures/llm")
    ap.add_argument("--provider")
    ap.add_argument("--model")
    ap.add_argument("--allow-remote", action="store_true")
    ap.add_argument("--guides", action="store_true", help="also score the 10 curated guides")
    ap.add_argument("--judge", action="store_true", help="LLM-as-judge rubric (specificity, faithfulness, actionability)")
    ap.add_argument("--no-pages", action="store_true", help="skip the PDF page count (faster)")
    ap.add_argument("--out", help="directory for scorecard.json and scorecard.md")
    a = ap.parse_args(argv)
    if a.fixtures:
        prov, label = FixtureProvider(LLM_DIR, CASES_DIR), "FixtureProvider: recorded synthetic responses, not live LLM output"
    else:
        try:
            cfg = ProviderConfig.from_env(a.provider, model=a.model)
            if a.allow_remote:
                cfg.confidential = False
            prov = get_provider(cfg)
        except ProviderError as e:
            print(f"Provider error: {e}", file=sys.stderr)
            return 2
        if not prov.available:
            print("No LLM provider: use --provider ... or --fixtures", file=sys.stderr)
            return 2
        label = f"{cfg.name} {cfg.model}"
    rows = run(prov, guides=a.guides, do_judge=a.judge, pages=not a.no_pages)
    s = summary(rows)
    md = as_markdown(rows, s, label)
    print(md)
    if a.out:
        out = Path(a.out)
        out.mkdir(parents=True, exist_ok=True)
        (out / "scorecard.json").write_text(json.dumps({"label": label, "summary": s, "rows": rows}, indent=1, ensure_ascii=False), encoding="utf-8")
        (out / "scorecard.md").write_text(md, encoding="utf-8")
    return 0 if s["tier_matches"] == s["fixtures"] and s["two_pages"] else 1


if __name__ == "__main__":
    sys.exit(main())
