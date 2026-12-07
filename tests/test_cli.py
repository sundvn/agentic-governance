from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
from agentic_governance.cli import main


def test_cli_guide(capsys):
    assert main(["guide", "insurance-claims"]) == 0
    out = capsys.readouterr().out
    assert "# Governance report: Insurance claims processing agent" in out


def test_cli_assess_offline(tmp_path, capsys):
    out = tmp_path / "report"
    rc = main(["assess", "--file", str(ROOT / "examples" / "procurement_usecase.txt"), "--provider", "none", "--yes", "--format", "both", "--out", str(out)])
    assert rc == 0
    assert (tmp_path / "report.md").exists() and (tmp_path / "report.html").exists()


def test_cli_requires_confirmation(capsys):
    assert main(["assess", "--file", str(ROOT / "examples" / "procurement_usecase.txt"), "--provider", "none"]) == 3


def test_cli_remote_blocked_in_confidential(capsys, monkeypatch):
    monkeypatch.setenv("AG_CONFIDENTIAL", "1")
    assert main(["assess", "--use-case", "coding-agent", "--provider", "openai"]) == 2
