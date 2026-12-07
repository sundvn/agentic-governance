from agentic_governance import assess, to_html, to_markdown
from agentic_governance import data as D
from agentic_governance.report import SECTIONS


def test_markdown_has_all_sections():
    a = assess({**D.use_case("citizen-dpi")["intake"], "name": "Citizen agent"})
    md = to_markdown(a)
    for s in SECTIONS:
        if s == "Suggested by analysis":   # only when the LLM proposed an accepted addition
            continue
        assert f"## {s}" in md
    assert "Tier 4: Critical" in md and "GC-6.4" in md and "**India**" in md
    assert md.index("**India**") < md.index("**Global**")


def test_html_printable():
    a = assess(D.use_case("coding-agent")["intake"])
    h = to_html(a)
    assert h.startswith("<!doctype html>") and "window.print()" in h and "@media print" in h
    assert "Tier 2 · Standard" in h


def test_narrative_is_labelled():
    a = assess(D.use_case("coding-agent")["intake"])
    md = to_markdown(a, narrative="A short summary.")
    assert "## Summary" in md and "does not set the tier" in md
