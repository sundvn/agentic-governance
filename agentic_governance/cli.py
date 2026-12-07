"""Command line: agentic-gov assess | guide | list | schema.

If the `agentic-gov` script is not on PATH (common on Windows after `pip install --user`), run
`python -m agentic_governance.cli ...` (or `python -m agentic_governance ...`) instead."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import data as D
from .intake import Intake, IntakeError, CHOICES, MULTI
from .llm import ProviderError, draft_intake, get_provider, write_narrative, PROVIDERS
from .llm.providers import ProviderConfig
from . import policy
from .report import to_html, to_json, to_markdown
from .rules import assess


def _provider(a):
    cfg = ProviderConfig.from_env(a.provider, model=a.model, base_url=a.base_url)
    if a.allow_remote:
        cfg.confidential = False
    return get_provider(cfg)


def _contextualise(a, prov, result, terms):
    """Contextual text (on by default when a provider is available; --no-contextualise turns it off)."""
    want = a.contextualise if a.contextualise is not None else prov.available
    if not want:
        return result
    if not prov.available:
        print("--contextualise needs an LLM provider; skipped.", file=sys.stderr)
        return result
    from .llm.contextualise import contextualise
    try:
        result = contextualise(result, prov, a.redact, terms, cache=a.cache)
        acts = result.llm_audit.get("validator_actions", [])
        print(f"Contextual text: {len(acts)} validator intervention(s); cache {result.llm_audit.get('cache')}.", file=sys.stderr)
    except ProviderError as e:
        print(f"Contextual text skipped: {e}", file=sys.stderr)
    return result


def _write(a, assessment, narrative=None) -> None:
    md, ht = to_markdown(assessment, narrative), to_html(assessment, narrative)
    print(f"{policy.TITLE}: {policy.SHORT}", file=sys.stderr)
    if a.format in ("pdf", "all") and not a.out:
        print("--format pdf needs --out PATH", file=sys.stderr)
        raise SystemExit(2)
    if a.format == "json" and not a.out:
        print(to_json(assessment, narrative))
        return
    if a.out:
        out = Path(a.out)
        if a.format in ("json", "all"):
            out.with_suffix(".json").write_text(to_json(assessment, narrative), encoding="utf-8")
            print(f"Wrote {out.with_suffix('.json')}", file=sys.stderr)
        if a.format in ("pdf", "all"):
            from .pdf import to_pdf
            out.with_suffix(".pdf").write_bytes(to_pdf(assessment, narrative))
            print(f"Wrote {out.with_suffix('.pdf')}", file=sys.stderr)
        if a.format == "all":
            a.format = "both"
        if a.format in ("md", "both"):
            out.with_suffix(".md").write_text(md, encoding="utf-8")
            print(f"Wrote {out.with_suffix('.md')}", file=sys.stderr)
        if a.format in ("html", "both"):
            out.with_suffix(".html").write_text(ht, encoding="utf-8")
            print(f"Wrote {out.with_suffix('.html')}", file=sys.stderr)
    else:
        print(ht if a.format == "html" else md)


def cmd_assess(a) -> int:
    terms = [t for t in (a.redact_terms or "").split(",") if t.strip()]
    try:
        prov = _provider(a)
    except ProviderError as e:
        print(f"Provider error: {e}", file=sys.stderr)
        return 2
    if a.intake:
        intake = Intake.from_dict(json.loads(Path(a.intake).read_text(encoding="utf-8")))
    elif a.use_case and not a.file:
        g = D.use_case(a.use_case)
        if not g:
            print(f"Unknown use case {a.use_case}", file=sys.stderr)
            return 2
        intake = Intake.from_dict({**g["intake"], "name": g["name"], "description": g["oneLine"]})
    else:
        if not a.file:
            print("Give --file usecase.txt, --intake intake.json or --use-case ID", file=sys.stderr)
            return 2
        text = Path(a.file).read_text(encoding="utf-8")
        try:
            intake, info = draft_intake(text, prov if prov.available else None, terms, a.redact)
        except ProviderError as e:
            print(f"LLM unavailable ({e}); using offline heuristics.", file=sys.stderr)
            from .llm import heuristic_intake
            intake, info = heuristic_intake(text), {"method": "heuristic"}
        print(f"Draft intake ({info['method']}):", file=sys.stderr)
        shown = {k: v for k, v in intake.to_dict().items() if k != "source_text"}
        print(json.dumps(shown, indent=1), file=sys.stderr)
        if a.save_intake:
            Path(a.save_intake).write_text(json.dumps(intake.to_dict(), indent=1, ensure_ascii=False), encoding="utf-8")
            print(f"Saved draft to {a.save_intake}; edit it and rerun with --intake.", file=sys.stderr)
        if not a.yes:
            if not sys.stdin.isatty():
                print("Confirm the draft with --yes, or edit it (--save-intake) and rerun with --intake.", file=sys.stderr)
                return 3
            if input("Use this intake? [y/N] ").strip().lower() != "y":
                print("Stopped. Save with --save-intake, edit, and rerun with --intake.", file=sys.stderr)
                return 3
    if a.agent_type:
        intake.agent_type = a.agent_type
    if a.role:
        intake.role = a.role
    try:
        result = assess(intake, guide_id=a.use_case, per_capability=a.per_capability)
    except (IntakeError, ValueError) as e:
        print(f"Intake error: {e}", file=sys.stderr)
        return 2
    result = _contextualise(a, prov, result, terms)
    if a.guide_pick and not a.use_case:
        if prov.available:
            from .llm.guide_pick import pick_guide
            result = pick_guide(result, prov)
        else:
            print("--guide-pick needs an LLM provider; the rules' guide choice is used.", file=sys.stderr)
    narrative = None
    if a.narrative and prov.available and not result.contextual.get("summary"):
        try:
            narrative = write_narrative(result, prov, a.redact, terms)
        except ProviderError as e:
            print(f"Narrative skipped: {e}", file=sys.stderr)
    _write(a, result, narrative)
    return 0


def cmd_guide(a) -> int:
    g = D.use_case(a.id)
    if not g:
        print(f"Unknown use case {a.id}. Try: agentic-gov list", file=sys.stderr)
        return 2
    result = assess(Intake.from_dict({**g["intake"], "name": g["name"], "description": g["oneLine"]}), guide_id=g["id"])
    a.narrative = False
    _write(a, result)
    return 0


def cmd_list(_a) -> int:
    for u in D.use_cases():
        print(f"{u['id']:20} Tier {u['tier']}  {u['name']}")
    return 0


def cmd_schema(_a) -> int:
    print(json.dumps({**{k: list(v) for k, v in CHOICES.items()}, **{k: list(v) for k, v in MULTI.items()},
                      "vendor_model": [True, False], "name": "str", "description": "str"}, indent=1))
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="agentic-gov", description="Two-page governance reports for agentic AI use cases. " + policy.SHORT)
    sub = p.add_subparsers(dest="cmd", required=True)

    def out_args(sp):
        sp.add_argument("--format", choices=["md", "html", "both", "pdf", "json", "all"], default="md",
                        help="both = md + html; json = full export (all controls, verbatim source text); "
                             "all = md + html + pdf + json (pdf needs fpdf2)")
        sp.add_argument("--out", help="output path without extension (default: print to stdout)")

    s = sub.add_parser("assess", help="assess a use case from free text or an intake JSON")
    s.add_argument("--file", help="text file describing the use case")
    s.add_argument("--intake", help="intake JSON (skips extraction)")
    s.add_argument("--use-case", help="use a curated guide id for steps/hooks (see: agentic-gov list)")
    s.add_argument("--agent-type", choices=list(CHOICES["agent_type"]), help="override the agent type")
    s.add_argument("--role", choices=list(CHOICES["role"]), help="provider, deployer or both (overrides the intake)")
    s.add_argument("--provider", choices=PROVIDERS, default=None, help="LLM provider (default: $AG_PROVIDER or ollama)")
    s.add_argument("--model")
    s.add_argument("--base-url")
    s.add_argument("--allow-remote", action="store_true", help="turn off confidential mode (allow non-local endpoints)")
    s.add_argument("--redact", action="store_true", help="redact identifiers before sending text to the LLM")
    s.add_argument("--redact-terms", help="comma-separated names to redact (clients, projects)")
    s.add_argument("--narrative", action="store_true", help="add an LLM-written summary (tier/controls unchanged); "
                   "the contextualisation call already writes one")
    s.add_argument("--contextualise", dest="contextualise", action="store_true", default=None,
                   help="LLM-written contextual text for the selected controls (default: on when a provider is available)")
    s.add_argument("--no-contextualise", dest="contextualise", action="store_false", help="canonical control text only")
    s.add_argument("--cache", help="opt-in local cache directory for LLM contextual text (or $AG_LLM_CACHE); off by default")
    s.add_argument("--guide-pick", action="store_true",
                   help="let the LLM choose the reference guide among the rules' top 3 same-domain candidates or 'none' "
                        "(recorded in the audit record; the tier and controls do not change)")
    s.add_argument("--per-capability", action="store_true",
                   help="tier each entry of intake.capabilities and use the highest (or $AG_PER_CAPABILITY=1)")
    s.add_argument("--yes", "-y", action="store_true", help="accept the drafted intake without prompting")
    s.add_argument("--save-intake", help="save the drafted intake JSON to this path")
    out_args(s)
    s.set_defaults(func=cmd_assess)
    g = sub.add_parser("guide", help="print a curated use-case report")
    g.add_argument("id")
    out_args(g)
    g.set_defaults(func=cmd_guide)
    sub.add_parser("list", help="list the use-case guides").set_defaults(func=cmd_list)
    sub.add_parser("schema", help="print the intake schema").set_defaults(func=cmd_schema)
    sub.add_parser("notice", help="print the policy notice").set_defaults(func=lambda _a: print(policy.as_text()) or 0)
    return p


def main(argv=None) -> int:
    a = build_parser().parse_args(argv)
    return a.func(a)


if __name__ == "__main__":
    sys.exit(main())
