"""Text shortening without ellipses or mid-word cuts (R2-5).

fit_text(s, n) returns s unchanged when it fits. Otherwise it keeps whole sentences; failing that, whole clauses
(cut at ; : , or a dash) ending with a full stop; failing that, whole words ending with a full stop. It never adds
an ellipsis and never cuts inside a word.
"""
from __future__ import annotations

import re

_SENT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"'(\[])")
_CLAUSE = re.compile(r"[;:,]\s+|\s+[-\u2013\u2014]\s+|\s+\((?=[^)]*$)")
_STOP = (".", "!", "?")


def _end(t: str) -> str:
    t = t.rstrip(" ,;:-\u2013\u2014(")
    t = re.sub(r"\s+(and|or|but|with|to|of|the|a|an|for|in|on|by|at|from|as|via|if|that|which)$", "", t, flags=re.I)
    t = t.rstrip(" ,;:-\u2013\u2014(")
    if t.endswith("…"):
        t = t[:-1].rstrip()
    if t.endswith("..."):
        t = t[:-3].rstrip()
    return t if not t or t.endswith(_STOP) or t.endswith(")") else t + "."


def fit_text(s: str, n: int) -> str:
    t = " ".join(str(s or "").split()).replace("…", "").rstrip()
    t = re.sub(r"\.\.\.(?=\s|$)", ".", t)
    if len(t) <= n:
        return t
    # 1. whole sentences
    out = ""
    for sent in _SENT.split(t):
        nxt = (out + " " + sent).strip()
        if len(nxt) > n:
            break
        out = nxt
    if out and len(out) >= n * 0.4:
        return _end(out)
    # 2. whole clauses of the first sentence that does not fit
    head = (out + " ") if out else ""
    rest = t[len(out):].strip() if out else t
    budget = n - len(head) - 1
    best = ""
    for m in _CLAUSE.finditer(rest):
        if m.start() > budget:
            break
        best = rest[: m.start()]
    if best and len(best) >= budget * 0.4:
        return _end(head + best)
    if out:
        return _end(out)
    # 3. whole words
    cut = t[: n - 1]
    if " " in cut and not t[n - 1: n].isspace():
        cut = cut.rsplit(" ", 1)[0]
    return _end(cut)


def has_ellipsis(s: str) -> bool:
    return "…" in str(s) or "..." in str(s)
