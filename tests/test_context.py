"""Agent type and role must materially change the output; the policy notice must be in every output."""
from pathlib import Path

import pytest

from agentic_governance import assess, policy, to_html, to_markdown
from agentic_governance import data as D
from agentic_governance.cli import main
from agentic_governance.intake import AGENT_TYPES, ROLES

ROOT = Path(__file__).resolve().parents[1]
BASE = {**D.use_case("customer-service")["intake"], "name": "Support agent"}


def test_exact_agent_types_and_roles():
    assert list(AGENT_TYPES) == ["coding", "engineered", "platform", "open"]
    assert "Hermes" in AGENT_TYPES["open"] and "UI" in AGENT_TYPES["platform"] and "frameworks" in AGENT_TYPES["engineered"]
    assert set(ROLES) == {"provider", "deployer", "both"}


def test_open_agent_raises_tier_floor():
    a = assess({**BASE, "agent_type": "platform"})
    b = assess({**BASE, "agent_type": "open"})
    assert a.tier == 2 and b.tier >= 3
    assert any("open / ambient" in r for r in b.tier_reasons)
    assert 15 in {c["id"] for c in b.categories}  # Agent weaponisation by malicious operators


@pytest.mark.parametrize("t", list(AGENT_TYPES))
def test_type_changes_risks_and_controls(t):
    others = [x for x in AGENT_TYPES if x != t]
    a = assess({**BASE, "agent_type": t})
    for o in others:
        b = assess({**BASE, "agent_type": o})
        assert ([c["id"] for c in a.categories], [c["code"] for c in a.cf], [s["id"] for s in a.steps]) != \
               ([c["id"] for c in b.categories], [c["code"] for c in b.cf], [s["id"] for s in b.steps])
        assert a.agent_focus != b.agent_focus and a.red_flags[0] != b.red_flags[0]


def test_role_changes_obligations_controls_and_hooks():
    hr = {**D.use_case("hr-screening")["intake"], "name": "HR"}
    dep, prov, both = (assess({**hr, "role": r}) for r in ("deployer", "provider", "both"))
    assert {o["who"] for o in dep.role_obligations} == {"Deployer"}
    assert {o["who"] for o in prov.role_obligations} == {"Provider"}
    assert {o["who"] for o in both.role_obligations} == {"Provider", "Deployer"}
    gsrc = lambda a: {h["src"] for h in a.hooks_global}  # noqa: E731
    assert "EU26" in gsrc(dep) and "EU43" not in gsrc(dep)
    assert "EU43" in gsrc(prov) and "EU26" not in gsrc(prov)
    assert {"EU26", "EU43"} <= gsrc(both)
    assert "GC-10.3" in {s["id"] for s in prov.steps} | {x["id"] for x in prov.also_applies}
    assert dep.role_framing != prov.role_framing


def test_eu_citations_only_when_eu_in_scope():
    a = assess({**BASE, "role": "provider", "jurisdictions": ["IN"]})
    assert not any(s.startswith("EU") for o in a.role_obligations for s in o["src"])


def test_trustable_highlights_have_reflections():
    a = assess({**BASE, "agent_type": "open", "role": "provider"})
    assert 3 <= len(a.trustable) <= 5 and all(t["line"] for t in a.trustable)
    names = {t["name"] for t in D.trustable()}
    assert all(t["name"] in names for t in a.trustable)


def test_disclaimer_in_every_output(tmp_path, capsys):
    a = assess(BASE)
    assert policy.SHORT in to_markdown(a)
    assert policy.SHORT in to_html(a)
    pytest.importorskip("fpdf")
    from agentic_governance.pdf import to_pdf
    pdf = to_pdf(a)
    assert pdf[:4] == b"%PDF"
    assert main(["guide", "coding-agent"]) == 0
    assert policy.SHORT in capsys.readouterr().err
    (ROOT / "POLICY_NOTICE.md").read_text(encoding="utf-8").index("No compliance evidence")
    assert policy.TITLE in (ROOT / "README.md").read_text(encoding="utf-8")[:1500]


def test_pdf_is_exactly_two_pages_for_every_use_case_and_role():
    pytest.importorskip("fpdf")
    from agentic_governance.pdf import BOTTOM, _fit
    for uc in D.use_cases():
        for role in ROLES:
            for t in ("open", uc["intake"]["agent_type"]):
                a = assess({**uc["intake"], "name": uc["name"], "description": uc["oneLine"], "role": role, "agent_type": t})
                pdf, y1, y2 = _fit(a, None)
                assert pdf.pages_count == 2, (uc["id"], role, t)
                assert y1 <= BOTTOM and y2 <= 281.5, (uc["id"], role, t, y1, y2)


def _pdf_text(a) -> str:
    from agentic_governance.pdf import _fit
    pdf, _y1, _y2 = _fit(a, None)
    pdf.set_compression(False)
    return bytes(pdf.output()).decode("latin-1")


def test_pdf_has_scoring_note_cf_list_and_page_numbers():
    pytest.importorskip("fpdf")
    a = assess({**D.use_case("citizen-dpi")["intake"], "name": "Citizen agent"})
    txt = _pdf_text(a)
    for s in ("HOW THIS IS SCORED", "Cut-offs", "Minimum tiers", "Page 1 of 2", "Page 2 of 2",
              "GOVERNANCE CONTROLS", "TECHNICAL CONTROLS", "TOP FAILURES AND RISKS"):
        assert s in txt, s
    for c in a.cf:  # every selected CF is listed with its badge and its name, like the GC list
        assert f"({c['code']})" in txt and c["name"].split(" &")[0] in txt


def test_html_two_pages_and_scoring():
    a = assess({**D.use_case("procurement-ap")["intake"], "name": "AP"})
    h = to_html(a)
    assert h.count("class='page'") == 2 and "Page 1 of 2" in h and "Page 2 of 2" in h
    assert "How this is scored" in h and "Cut-offs" in h
    assert all(f">{c['code']}</b>" in h for c in a.cf) and all(c["purpose"] in h for c in a.cf if c["purpose"])
    assert "…" not in h


def test_scoring_note_matches_engine():
    from agentic_governance import scoring as SC
    from agentic_governance.rules import THRESHOLDS
    assert SC.max_score() == 18 and "0-4 Tier 1" in SC.cutoffs() and "13-18 Tier 4" in SC.cutoffs()
    assert [t for _l, t in THRESHOLDS] == [1, 2, 3]
    assert "How this is scored" in (ROOT / "SCORING.md").read_text(encoding="utf-8")
    assert "SCORING.md" in (ROOT / "README.md").read_text(encoding="utf-8")
    md = to_markdown(assess(BASE))
    assert "## How this is scored" in md and "| Autonomy |" in md


def test_cli_pdf(tmp_path):
    pytest.importorskip("fpdf")
    assert main(["assess", "--use-case", "citizen-dpi", "--provider", "none", "--role", "provider", "--format", "all", "--out", str(tmp_path / "r")]) == 0
    assert {p.suffix for p in tmp_path.iterdir()} == {".md", ".html", ".pdf", ".json"}


def test_no_persistence_in_library(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    a = assess(BASE)
    to_markdown(a), to_html(a)
    assert list(tmp_path.iterdir()) == []
    src = "".join(p.read_text(encoding="utf-8") for p in (ROOT / "agentic_governance").rglob("*.py"))
    src += (ROOT / "playground" / "app.py").read_text(encoding="utf-8")
    assert "import logging" not in src and "st.cache" not in src
    cfg = (ROOT / ".streamlit" / "config.toml").read_text(encoding="utf-8")
    assert "gatherUsageStats = false" in cfg


def test_heuristic_detects_type_and_role():
    from agentic_governance.llm import heuristic_intake
    i = heuristic_intake("Ambient assistant\nWe offer an OpenClaw-based personal agent to other companies that sends emails for them.")
    assert i.agent_type == "open" and i.role == "provider"
    j = heuristic_intake("HR bot\nBuilt in Copilot Studio (no-code) for our own team, used internally to answer policy questions.")
    assert j.agent_type == "platform" and j.role == "deployer"


def test_scoring_note_names_reference_guide_when_used():
    from agentic_governance import assess, data as D
    from agentic_governance.report import to_markdown
    u = D.use_case("procurement-ap")
    a = assess({**u["intake"], "name": u["name"]}, guide_id="procurement-ap")
    assert a.guide_used == u["name"]
    assert "reference use case" in to_markdown(a)
    assert assess({**u["intake"], "name": u["name"]}).guide_used == ""
