from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def _app():
    st_testing = pytest.importorskip("streamlit.testing.v1")
    return st_testing.AppTest.from_file(str(ROOT / "playground" / "app.py"), default_timeout=60).run()


def _gen(at):
    return [b for b in at.button if b.label == "Generate report"][0]


def test_playground_requires_acknowledgement():
    at = _app()
    assert not at.exception
    assert _gen(at).disabled
    text = " ".join(m.value for m in at.markdown)
    assert "informational guidance" in text.lower()


def test_playground_generates_onepager():
    at = _app()
    at.sidebar.selectbox[1].select("citizen-dpi").run()
    at.checkbox(key="ack").check().run()
    _gen(at).click().run()
    assert not at.exception
    text = " ".join(m.value for m in at.markdown)
    assert "Tier 4: Critical" in text and "<svg" in text and "Policy notice" in text


def test_playground_writes_nothing(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    before = {p for p in ROOT.rglob("*") if "__pycache__" not in p.parts and ".pytest_cache" not in p.parts}
    at = _app()
    at.sidebar.selectbox[1].select("procurement-ap").run()
    at.checkbox(key="ack").check().run()
    _gen(at).click().run()
    assert not at.exception
    after = {p for p in ROOT.rglob("*") if "__pycache__" not in p.parts and ".pytest_cache" not in p.parts}
    assert after == before and list(tmp_path.iterdir()) == []
