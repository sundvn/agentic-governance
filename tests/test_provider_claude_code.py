"""claude-code provider: mocked subprocess (CI has no Claude login)."""
import json
import subprocess

import pytest

from agentic_governance.llm import providers as P
from agentic_governance.llm.providers import ClaudeCode, ProviderConfig, ProviderError, get_provider


def cfg(**kw):
    return ProviderConfig(**{"name": "claude-code", "base_url": "https://api.anthropic.com (via Claude Code CLI)",
                             "model": "sonnet", "confidential": False, **kw})


class Run:
    def __init__(self, stdout="", stderr="", returncode=0, exc=None):
        self.stdout, self.stderr, self.returncode, self.exc = stdout, stderr, returncode, exc
        self.calls = []

    def __call__(self, cmd, **kw):
        self.calls.append((cmd, kw))
        if self.exc:
            raise self.exc
        return subprocess.CompletedProcess(cmd, self.returncode, self.stdout, self.stderr)


@pytest.fixture
def cli(monkeypatch):
    monkeypatch.setenv("CLAUDE_CLI", "/opt/claude")
    return "/opt/claude"


def test_registered_and_defaults(monkeypatch):
    monkeypatch.delenv("AG_MODEL", raising=False)
    assert "claude-code" in P.PROVIDERS and P._CLASSES["claude-code"] is ClaudeCode
    c = ProviderConfig.from_env("claude-code")
    assert c.model == "sonnet" and "api.anthropic.com" in c.base_url and not P.is_local(c.base_url)


def test_confidential_mode_requires_allow_remote():
    with pytest.raises(ProviderError, match="Confidential mode"):
        get_provider(cfg(confidential=True))
    assert isinstance(get_provider(cfg()), ClaudeCode)


def test_success_builds_command_and_returns_result(monkeypatch, cli):
    run = Run(stdout=json.dumps({"type": "result", "is_error": False, "result": "CONNECTED"}))
    monkeypatch.setattr(P.subprocess, "run", run)
    assert get_provider(cfg()).chat("Be terse.", "Reply with exactly: CONNECTED") == "CONNECTED"
    cmd, kw = run.calls[0]
    assert cmd[0] == cli and cmd[1] == "-p"
    for flag in ("--output-format", "--model", "--system-prompt", "--tools", "--strict-mcp-config", "--setting-sources",
                 "--no-session-persistence"):
        assert flag in cmd
    assert cmd[cmd.index("--system-prompt") + 1] == "Be terse."
    assert cmd[cmd.index("--tools") + 1] == "" and cmd[cmd.index("--model") + 1] == "sonnet"
    assert kw["input"] == "Reply with exactly: CONNECTED"   # prompt on stdin, not argv
    assert kw["cwd"] and kw["timeout"] == 120.0


def test_is_error_raises(monkeypatch, cli):
    monkeypatch.setattr(P.subprocess, "run", Run(stdout=json.dumps({"is_error": True, "result": "Not logged in"})))
    with pytest.raises(ProviderError, match="claude auth login"):
        get_provider(cfg()).chat("s", "u")


def test_bad_json_raises(monkeypatch, cli):
    monkeypatch.setattr(P.subprocess, "run", Run(stdout="not json", stderr="boom", returncode=1))
    with pytest.raises(ProviderError, match=r"exit 1.*boom"):
        get_provider(cfg()).chat("s", "u")


def test_timeout_raises(monkeypatch, cli):
    monkeypatch.setattr(P.subprocess, "run", Run(exc=subprocess.TimeoutExpired("claude", 5)))
    with pytest.raises(ProviderError, match="timed out after 5"):
        get_provider(cfg(timeout=5)).chat("s", "u")


def test_child_env_strips_parent_claude_session(monkeypatch, cli):
    for k, v in {"CLAUDECODE": "1", "CLAUDE_CODE_ENTRYPOINT": "cli", "CLAUDE_CODE_SSE_PORT": "1",
                 "ANTHROPIC_BASE_URL": "http://proxy", "CLAUDE_AGENT_SDK_VERSION": "1", "KEEP_ME": "yes"}.items():
        monkeypatch.setenv(k, v)
    run = Run(stdout=json.dumps({"result": "ok"}))
    monkeypatch.setattr(P.subprocess, "run", run)
    get_provider(cfg()).chat("s", "u")
    env = run.calls[0][1]["env"]
    assert env["KEEP_ME"] == "yes" and env["CLAUDE_CLI"] == cli
    assert not any(k.startswith("CLAUDE_CODE_") for k in env)
    assert not {"CLAUDECODE", "ANTHROPIC_BASE_URL", "CLAUDE_AGENT_SDK_VERSION"} & set(env)


def test_cli_discovery_order(monkeypatch, tmp_path):
    # 1. $CLAUDE_CLI wins over PATH
    monkeypatch.setenv("CLAUDE_CLI", "/env/claude")
    monkeypatch.setattr(P.shutil, "which", lambda name: "/path/claude")
    assert P.find_claude_cli() == "/env/claude"
    # 2. PATH next
    monkeypatch.delenv("CLAUDE_CLI")
    assert P.find_claude_cli() == "/path/claude"
    # 3. newest bundled desktop copy, then ~/.local/bin/claude
    monkeypatch.setattr(P.shutil, "which", lambda name: None)
    la = tmp_path / "la"
    old = la / "Claude-Data" / "a" / "claude-code" / "1.0" / "x" / "claude.exe"
    new = la / "Claude-Data" / "b" / "claude-code" / "2.0" / "x" / "claude.exe"
    for n, f in enumerate((old, new)):
        f.parent.mkdir(parents=True)
        f.write_text("")
        import os
        os.utime(f, (1000 + n, 1000 + n))
    monkeypatch.setenv("LOCALAPPDATA", str(la))
    monkeypatch.setenv("HOME", str(tmp_path / "home"))
    monkeypatch.setenv("USERPROFILE", str(tmp_path / "home"))
    assert P.find_claude_cli() == str(new)
    monkeypatch.delenv("LOCALAPPDATA")
    local = tmp_path / "home" / ".local" / "bin" / "claude"
    local.parent.mkdir(parents=True)
    local.write_text("")
    assert P.find_claude_cli() == str(local)
    local.unlink()
    with pytest.raises(ProviderError, match="not found"):
        P.find_claude_cli()
