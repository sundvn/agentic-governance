"""FixtureProvider: a recorded-response provider for tests and the eval script (no network, deterministic).

Responses live in a directory as <slug>.<kind>.json, where slug is the use-case name slugified and kind is
'contextual' (contextualise call), 'guide' (optional guide pick) or 'judge' (eval rubric); 'shorten'
re-prompts are answered from shorten.json (original text -> shortened text). Extraction calls are answered from an optional
cases directory: the <case>.intake.json next to the <case>.txt whose text was sent.
The bundled fixtures (tests/fixtures/llm) are synthetic recordings written for the tests, not live LLM output."""
from __future__ import annotations

import json
import re
from pathlib import Path

from .providers import Provider, ProviderConfig, ProviderError


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", str(name).lower()).strip("-")


class FixtureProvider(Provider):
    def __init__(self, directory: str | Path, cases_dir: str | Path | None = None, model: str = "fixture"):
        super().__init__(ProviderConfig(name="fixture", model=model, base_url="fixture://local", confidential=False))
        self.dir = Path(directory)
        self.cases = Path(cases_dir) if cases_dir else None
        self.calls: list[tuple[str, str]] = []

    @property
    def available(self) -> bool:
        return True

    def _kind(self, system: str) -> str:
        from .contextualise import SHORTEN_SYSTEM
        from .contextualise import SYSTEM as CTX
        from .extract import SYSTEM as EXT
        from .guide_pick import SYSTEM as GUIDE
        if system == CTX:
            return "contextual"
        if system == EXT:
            return "extract"
        if system == SHORTEN_SYSTEM:
            return "shorten"
        if system == GUIDE:
            return "guide"
        return "judge"

    def _chat(self, system: str, user: str) -> str:
        kind = self._kind(system)
        self.calls.append((kind, user[:80]))
        if kind == "extract":
            if self.cases is None:
                raise ProviderError("FixtureProvider: no cases directory for extraction")
            for t in sorted(self.cases.glob("*.txt")):
                if t.read_text(encoding="utf-8").strip() in user:
                    d = json.loads(t.with_suffix(".intake.json").read_text(encoding="utf-8"))
                    d.pop("source_text", None)
                    return json.dumps(d)
            raise ProviderError("FixtureProvider: no recorded extraction for this text")
        if kind == "shorten":
            # Recorded shortenings, keyed by field key, in shorten.json (optional). Unknown keys get no answer, so
            # the deterministic sentence-boundary cut is used.
            f = self.dir / "shorten.json"
            rec = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
            req = json.loads(user)
            return json.dumps({"fields": {x["key"]: rec[x["text"]] for x in req.get("fields", []) if x["text"] in rec}})
        try:
            name = json.loads(user).get("use_case", "")
        except (json.JSONDecodeError, AttributeError):
            name = ""
        f = self.dir / f"{slug(name)}.{kind}.json"
        if not f.exists():
            raise ProviderError(f"FixtureProvider: no recorded {kind} response {f.name}")
        return f.read_text(encoding="utf-8")
