"""Round-2 comparison table and acceptance checks for the 13 v2 cases (scripts/compare.py).

Rebuilds Sundar's RATINGS.md table from report JSON exports: type, tier (score), binding rule, guide (similarity),
ellipsis count and truncated assumptions, and checks the round-2 acceptance items.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ELLIPSIS = re.compile(r"…|\.\.\.(?!\w)")
SENT_END = (".", "!", "?", ")", "\"", "'")


def _strings(x, skip=("source_text", "url", "description", "statement")):
    if isinstance(x, dict):
        for k, v in x.items():
            if k not in skip:
                yield from _strings(v, skip)
    elif isinstance(x, list):
        for v in x:
            yield from _strings(v, skip)
    elif isinstance(x, str):
        yield x


def ellipses(obj, *texts: str) -> int:
    """'…' or '...' in generated text (the JSON export minus the user's own text, plus any rendered report text)."""
    return sum(len(ELLIPSIS.findall(s)) for s in _strings(obj)) + sum(len(ELLIPSIS.findall(t)) for t in texts)


def cut_assumptions(assumptions: list) -> int:
    """Assumptions that look cut: over 200 characters, ending without sentence punctuation, or with an ellipsis."""
    return sum(1 for x in assumptions or [] if len(x) > 200 or ELLIPSIS.search(x) or not x.rstrip().endswith(SENT_END))


def binding_dims(a: dict) -> str:
    out = []
    for b in a.get("binding", []):
        d = b["dimension"]
        if d == "sum":
            m = re.findall(r"(D\d+) [A-Za-z ]+? (\d)", b["rule"].split("highest:")[-1]) if "highest" in b["rule"] else []
            out.append("sum" + (f" ({'/'.join(x[0] for x in m)})" if m else ""))
        elif d == "type" or b["rule"].startswith("minimum"):
            out.append(_floor_label(b["rule"]))
        else:
            out.append(d)
    return "; ".join(out)


_FLOORS = [("critical function", "critical-function floor"), ("moves money or commits spend", "money floor"),
           ("open / ambient agent ", "open-type floor"), ("open / ambient autonomous", "open-type floor"),
           ("decisions about people", "people floor"), ("irreversible", "irreversible floor"), ("DPI", "DPI floor"),
           ("coding agent", "coding floor"), ("provider", "provider floor")]


def _floor_label(rule: str) -> str:
    tier = re.search(r"minimum Tier (\d)", rule)
    lab = next((l for k, l in _FLOORS if k in rule), "floor")
    extra = rule.split("open / ambient agent ", 1)[1] if lab == "open-type floor" and "agent " in rule else ""
    return f"{lab} T{tier.group(1) if tier else '?'}" + (f" ({extra})" if extra else "")


def row(code: str, export: dict, rendered: tuple[str, ...] = ()) -> dict:
    a = export["assessment"]
    i = a["intake"]
    g = a.get("closest_guide") or {}
    from .domains import domain_of, guide_domain
    from .intake import Intake
    it = Intake.from_dict(i)
    dom = domain_of(it)
    gid = g.get("id") if g.get("close") else None
    return {"case": code, "type": i["agent_type"], "tier": a["tier"], "score": a["score"], "binding": binding_dims(a),
            "binding_rules": [b["rule"] for b in a.get("binding", [])],
            "guide": gid, "similarity": g.get("similarity", 0.0), "domain": dom,
            "cross_domain": bool(gid and guide_domain(gid) and dom and guide_domain(gid) != dom),
            "ellipses": ellipses(export, *rendered), "cut_assumptions": cut_assumptions(i.get("assumptions")),
            "top6": [c["id"] for c in a.get("categories", [])],
            "hooks": [h["text"] for h in a.get("hooks_india", []) + a.get("hooks_global", [])],
            "gc9": sorted({s["id"] for s in a.get("steps", []) + a.get("also_applies", []) if s["id"].startswith("GC-9.")}),
            "people_facing": _facing(it), "jurisdictions": i["jurisdictions"],
            "money": _money(it), "critical": it.operates_critical_function, "actions": i["actions"]}


def _facing(i) -> bool:
    from .context import people_facing
    return people_facing(i)


def _money(i) -> list:
    from .dimensions import money_summary
    return money_summary(i)


def acceptance(rows: list[dict], md_text: dict | None = None) -> list[dict]:
    """The nine round-2 acceptance items, each {item, ok, detail}."""
    from .evaluation import ACCEPTABLE_V2_GUIDES, EXPECTED_V2_TYPE
    by = {r["case"]: r for r in rows}
    md_text = md_text or {}
    out = []

    def add(item, ok, detail):
        out.append({"item": item, "ok": bool(ok), "detail": detail})
    bad = [f"{r['case']}: {r['guide']}" for r in rows if r["guide"] not in ACCEPTABLE_V2_GUIDES.get(r["case"], {None})]
    cross = [r["case"] for r in rows if r["cross_domain"]]
    add("1. Every guide correct or 'none close'; 0 cross-domain matches", not bad and not cross,
        f"wrong: {bad or 'none'}; cross-domain: {len(cross)}")
    p1 = by.get("P1", {})
    add("2. P1 is T3, bound by D4/D9", p1.get("tier") == 3 and "D9" in p1.get("binding", "") and "D4" in p1.get("binding", ""),
        f"T{p1.get('tier')} bound by {p1.get('binding')}")
    a3 = by.get("A3", {})
    rules = " ".join(a3.get("binding_rules", []))
    add("3. A3 is open and T4 via money plus the critical-function flag",
        a3.get("type") == "open" and a3.get("tier") == 4 and "critical function" in rules and ("spend" in rules or "money" in rules),
        f"{a3.get('type')} T{a3.get('tier')}: {'; '.join(a3.get('binding_rules', []))}")
    e2 = by.get("E2", {})
    phrase = "commits spend up to USD 25k per PO"
    add("4. E2 is T3 and states 'commits spend up to USD 25k per PO'",
        e2.get("tier") == 3 and phrase in e2.get("money", []) and phrase in md_text.get("E2", phrase),
        f"T{e2.get('tier')}; money: {e2.get('money')}")
    wrong = [f"{r['case']}={r['type']}" for r in rows if r["type"] != EXPECTED_V2_TYPE[r["case"][0]]]
    add("5. A1-A3 open; C/E/P types unchanged", not wrong, f"mismatches: {wrong or 'none'}")
    el = sum(r["ellipses"] for r in rows)
    cut = sum(r["cut_assumptions"] for r in rows)
    add("6. 0 ellipses and 0 mid-sentence cuts", el == 0 and cut == 0, f"ellipses {el}, cut assumptions {cut}")
    c = [tuple(by[k]["top6"]) for k in ("C1", "C2", "C3") if k in by]
    add("7. C1-C3 do not share an identical top-6 risk list", len(c) == 3 and len(set(c)) == 3,
        "; ".join(f"C{n + 1} {list(x)}" for n, x in enumerate(c)))
    mas = [r["case"] for r in rows if r["jurisdictions"] == ["IN"] and any(h.startswith("MAS") for h in r["hooks"])]
    add("8. No MAS hooks for an India-only firm", not mas, f"cases with MAS: {mas or 'none'}")
    g9 = [r["case"] for r in rows if r["gc9"] and not r["people_facing"]]
    add("9. GC-9.x only for external or people-facing use", not g9, f"internal cases with GC-9.x: {g9 or 'none'}")
    return out


def table_md(rows: list[dict]) -> str:
    L = ["| Case | Type | Tier (score) | Binding | Guide (similarity) | Ellipses | Cut assumptions |",
         "|---|---|---|---|---|---|---|"]
    for r in rows:
        guide = f"{r['guide']} {r['similarity']:.2f}" if r["guide"] else f"none close (best {r['similarity']:.2f})"
        L.append(f"| {r['case']} | {r['type']} | T{r['tier']} ({r['score']}) | {r['binding']} | {guide} | {r['ellipses']} | "
                 f"{r['cut_assumptions']} |")
    return "\n".join(L)


def acceptance_md(items: list[dict]) -> str:
    L = ["| Acceptance item | Result | Detail |", "|---|---|---|"]
    L += [f"| {x['item']} | {'pass' if x['ok'] else 'FAIL'} | {x['detail']} |" for x in items]
    return "\n".join(L)


def from_fixtures(contextual: bool = True) -> tuple[list[dict], dict]:
    """Assess the 13 v2 fixtures offline (reviewed intakes; synthetic FixtureProvider text) and build the rows."""
    from .evaluation import CASES_DIR, LLM_DIR, assess_fixture, v2_fixtures
    from .report import to_html, to_json, to_markdown
    rows, mds = [], {}
    fp = None
    if contextual:
        from .llm.fixture_provider import FixtureProvider
        fp = FixtureProvider(LLM_DIR, CASES_DIR)
    for f in v2_fixtures():
        a = assess_fixture(f)
        if fp is not None:
            from .llm.contextualise import contextualise
            a = contextualise(a, fp)
        md, ht = to_markdown(a), to_html(a)
        mds[f["code"]] = md
        rows.append(row(f["code"], json.loads(to_json(a)), (_gen_only(md, a), _gen_only(ht, a))))
    return rows, mds


def _gen_only(text: str, a) -> str:
    """Rendered text minus the user's own description (which the report quotes verbatim)."""
    d = a.intake.get("description") or ""
    return text.replace(d, "") if d else text


def from_dir(d: str | Path) -> list[dict]:
    rows = []
    for p in sorted(Path(d).glob("*.json")):
        code = p.name.split("_")[0].split(".")[0]
        rows.append(row(code, json.loads(p.read_text(encoding="utf-8"))))
    return rows
