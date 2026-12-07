from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
from agentic_governance.cli import main


def test_cli_guide(capsys):
    assert main(["guide", "insurance-claims"]) == 0
    out = capsys.readouterr().out
    assert "# Governance report: Insurance claims processing agent" in out


def test_cli_assess_offline(capsys):
    # Independent of pytest's temp folder (which can be unwritable on locked-down Windows machines):
    # write into a throwaway folder inside the repo's tests directory and remove it afterwards.
    import shutil
    import tempfile
    d = Path(tempfile.mkdtemp(prefix="_cli_out_", dir=Path(__file__).resolve().parent))
    try:
        out = d / "report"
        rc = main(["assess", "--file", str(ROOT / "examples" / "procurement_usecase.txt"), "--provider", "none", "--yes",
                   "--format", "both", "--out", str(out)])
        assert rc == 0
        assert (d / "report.md").exists() and (d / "report.html").exists()
        rc = main(["assess", "--file", str(ROOT / "examples" / "procurement_usecase.txt"), "--provider", "none", "--yes",
                   "--format", "json", "--out", str(out)])
        assert rc == 0
        import json
        exp = json.loads((d / "report.json").read_text(encoding="utf-8"))
        src = (ROOT / "examples" / "procurement_usecase.txt").read_text(encoding="utf-8")
        assert exp["assessment"]["intake"]["source_text"] == src
    finally:
        shutil.rmtree(d, ignore_errors=True)


def test_cli_requires_confirmation(capsys):
    assert main(["assess", "--file", str(ROOT / "examples" / "procurement_usecase.txt"), "--provider", "none"]) == 3


def test_cli_claude_code_needs_allow_remote(capsys, monkeypatch):
    monkeypatch.setenv("AG_CONFIDENTIAL", "1")
    assert main(["assess", "--use-case", "coding-agent", "--provider", "claude-code"]) == 2
    assert "Confidential mode" in capsys.readouterr().err


def test_cli_remote_blocked_in_confidential(capsys, monkeypatch):
    monkeypatch.setenv("AG_CONFIDENTIAL", "1")
    assert main(["assess", "--use-case", "coding-agent", "--provider", "openai"]) == 2
