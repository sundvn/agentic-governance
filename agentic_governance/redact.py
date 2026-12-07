"""Best-effort redaction of identifiers before text leaves the machine.

Covers emails, phone numbers, Aadhaar-like and card-like numbers, PAN, IPv4 addresses,
URLs and any custom terms (e.g. client or project names). Regex redaction is not a
guarantee: review the text that will be sent (the playground shows it).
"""
from __future__ import annotations

import re

PATTERNS = [
    ("EMAIL", re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")),
    ("URL", re.compile(r"https?://\S+")),
    ("IP", re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")),
    ("PAN", re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b")),
    ("AADHAAR", re.compile(r"\b\d{4}[ -]?\d{4}[ -]?\d{4}\b")),
    ("CARD", re.compile(r"\b(?:\d[ -]?){13,19}\b")),
    ("PHONE", re.compile(r"(?:\+?\d{1,3}[ -]?)?(?:\(?\d{2,5}\)?[ -]?)?\d{3,5}[ -]?\d{4,5}\b")),
]


def redact(text: str, terms: list[str] | None = None) -> tuple[str, dict]:
    """Return (redacted_text, counts). Custom terms are replaced case-insensitively."""
    counts: dict[str, int] = {}
    out = text
    for n, term in enumerate([t for t in (terms or []) if t.strip()], 1):
        rx = re.compile(re.escape(term.strip()), re.IGNORECASE)
        out, k = rx.subn(f"[TERM-{n}]", out)
        if k:
            counts[f"TERM-{n}"] = k
    for label, rx in PATTERNS:
        out, k = rx.subn(f"[{label}]", out)
        if k:
            counts[label] = counts.get(label, 0) + k
    return out, counts
