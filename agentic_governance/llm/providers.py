"""A tiny provider interface over plain HTTP (standard library only).

Providers: none (offline), ollama (local, default), openai (any OpenAI-compatible base_url:
OpenAI, Azure OpenAI-compatible gateways, vLLM, LM Studio, Together, Groq, OpenRouter...),
anthropic, gemini. Configuration comes from environment variables; no keys live in the repo.

Confidential mode (default on) only allows endpoints on this machine (localhost, 127.0.0.1, ::1).
Nothing is logged: prompts and responses are kept in memory and returned to the caller.
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from urllib.parse import urlparse

PROVIDERS = ["none", "ollama", "openai", "anthropic", "gemini"]
LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "0.0.0.0"}


class ProviderError(RuntimeError):
    pass


@dataclass
class ProviderConfig:
    name: str = "ollama"
    model: str = ""
    base_url: str = ""
    api_key: str = field(default="", repr=False)
    confidential: bool = True
    timeout: float = 120.0
    temperature: float = 0.1

    @classmethod
    def from_env(cls, name: str | None = None, **overrides) -> "ProviderConfig":
        name = (name or os.getenv("AG_PROVIDER") or "ollama").lower()
        env = os.environ
        defaults = {
            "none": ("", ""),
            "ollama": (env.get("OLLAMA_HOST", "http://localhost:11434"), env.get("AG_MODEL", "llama3.1")),
            "openai": (env.get("OPENAI_BASE_URL", "https://api.openai.com/v1"), env.get("AG_MODEL", "gpt-4o-mini")),
            "anthropic": (env.get("ANTHROPIC_BASE_URL", "https://api.anthropic.com"), env.get("AG_MODEL", "claude-3-5-sonnet-latest")),
            "gemini": (env.get("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta"), env.get("AG_MODEL", "gemini-1.5-flash")),
        }
        if name not in defaults:
            raise ProviderError(f"Unknown provider {name!r}; choose from {PROVIDERS}")
        keys = {"openai": env.get("OPENAI_API_KEY", ""), "anthropic": env.get("ANTHROPIC_API_KEY", ""),
                "gemini": env.get("GEMINI_API_KEY", env.get("GOOGLE_API_KEY", ""))}
        base, model = defaults[name]
        conf_env = env.get("AG_CONFIDENTIAL", "1").strip().lower() not in ("0", "false", "no")
        cfg = cls(name=name, model=model, base_url=base, api_key=keys.get(name, ""), confidential=conf_env)
        for k, v in overrides.items():
            if v not in (None, ""):
                setattr(cfg, k, v)
        return cfg


def is_local(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return host in LOCAL_HOSTS or host.endswith(".localhost")


class Provider:
    """Base class: subclasses implement _chat(system, user) -> str."""

    def __init__(self, cfg: ProviderConfig):
        self.cfg = cfg
        if cfg.name != "none" and cfg.confidential and not is_local(cfg.base_url):
            raise ProviderError(
                f"Confidential mode allows only local endpoints; {cfg.name} at {cfg.base_url} is remote. "
                "Use Ollama/another local server, or turn confidential mode off (AG_CONFIDENTIAL=0 or --allow-remote) "
                "after checking your data-sharing terms. Consider --redact.")

    @property
    def available(self) -> bool:
        return self.cfg.name != "none"

    def chat(self, system: str, user: str) -> str:
        if not self.available:
            raise ProviderError("No LLM provider configured (provider 'none').")
        return self._chat(system, user)

    def _chat(self, system: str, user: str) -> str:  # pragma: no cover - overridden
        raise NotImplementedError

    def _post(self, url: str, payload: dict, headers: dict) -> dict:
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"),
                                     headers={"Content-Type": "application/json", **headers}, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=self.cfg.timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            raise ProviderError(f"{self.cfg.name} returned HTTP {e.code}: {e.read()[:300]!r}") from None
        except urllib.error.URLError as e:
            raise ProviderError(f"Could not reach {self.cfg.name} at {url}: {e.reason}") from None


class NoProvider(Provider):
    pass


class Ollama(Provider):
    def _chat(self, system: str, user: str) -> str:
        r = self._post(self.cfg.base_url.rstrip("/") + "/api/chat", {
            "model": self.cfg.model, "stream": False, "options": {"temperature": self.cfg.temperature},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}, {})
        return r.get("message", {}).get("content", "")


class OpenAICompatible(Provider):
    def _chat(self, system: str, user: str) -> str:
        h = {"Authorization": f"Bearer {self.cfg.api_key}"} if self.cfg.api_key else {}
        r = self._post(self.cfg.base_url.rstrip("/") + "/chat/completions", {
            "model": self.cfg.model, "temperature": self.cfg.temperature,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}, h)
        return r["choices"][0]["message"]["content"]


class Anthropic(Provider):
    def _chat(self, system: str, user: str) -> str:
        if not self.cfg.api_key:
            raise ProviderError("Set ANTHROPIC_API_KEY.")
        r = self._post(self.cfg.base_url.rstrip("/") + "/v1/messages", {
            "model": self.cfg.model, "max_tokens": 1500, "temperature": self.cfg.temperature, "system": system,
            "messages": [{"role": "user", "content": user}]},
            {"x-api-key": self.cfg.api_key, "anthropic-version": "2023-06-01"})
        return "".join(b.get("text", "") for b in r.get("content", []))


class Gemini(Provider):
    def _chat(self, system: str, user: str) -> str:
        if not self.cfg.api_key:
            raise ProviderError("Set GEMINI_API_KEY (or GOOGLE_API_KEY).")
        url = f"{self.cfg.base_url.rstrip('/')}/models/{self.cfg.model}:generateContent"
        r = self._post(url, {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"temperature": self.cfg.temperature}}, {"x-goog-api-key": self.cfg.api_key})
        cands = r.get("candidates") or [{}]
        return "".join(p.get("text", "") for p in cands[0].get("content", {}).get("parts", []))


_CLASSES = {"none": NoProvider, "ollama": Ollama, "openai": OpenAICompatible, "anthropic": Anthropic, "gemini": Gemini}


def get_provider(cfg: ProviderConfig | None = None, **kw) -> Provider:
    cfg = cfg or ProviderConfig.from_env(**kw)
    return _CLASSES[cfg.name](cfg)
