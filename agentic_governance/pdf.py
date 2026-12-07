"""Direct two-page PDF report with fpdf2 (pure Python). Same visual model as the HTML (visual.py), drawn with
fpdf2 primitives. Page 1: context and risks. Page 2: controls, obligations and how it is scored.
pip install "agentic-governance[pdf]"  (fpdf2)."""
from __future__ import annotations

from . import policy
from . import visual as V
from . import scoring as SC
from .report import MAX_HOOKS, SECTIONS, obligations_view
from .rules import Assessment

_SUBS = {"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...",
         "\u20b9": "INR ", "\u2192": "->", "\u2265": ">=", "\u2264": "<=", "\u00a0": " ", "\u2022": "-", "\u25a0": "#", "\u25a1": "-"}


def _s(text) -> str:
    """Core PDF fonts are Latin-1: map common typography and drop anything else."""
    t = str(text)
    for k, v in _SUBS.items():
        t = t.replace(k, v)
    return t.encode("latin-1", "replace").decode("latin-1").replace("?", "?")


def _md(t: str) -> str:
    """Neutralise fpdf2 markdown markers inside user or data text."""
    return str(t).replace("**", "*").replace("__", "_").replace("--", "-")


def _rgb(hexs: str) -> tuple[int, int, int]:
    h = hexs.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


class _Doc:
    def __init__(self, k: float):
        from fpdf import FPDF  # optional dependency
        self.k = k  # font scale
        self.pdf = FPDF(format="A4", unit="mm")
        self.pdf.set_auto_page_break(False)
        self.pdf.set_margins(9, 8, 9)
        self.pdf.add_page()
        self.W = 210 - 18

    # primitives
    def fill(self, c):
        self.pdf.set_fill_color(*_rgb(c))

    def color(self, c):
        self.pdf.set_text_color(*_rgb(c))

    def font(self, size, style=""):
        self.pdf.set_font("Helvetica", style, size * self.k)

    def rect(self, x, y, w, h, c, alpha=None):
        self.fill(c)
        if alpha is not None and alpha < 1:
            with self.pdf.local_context(fill_opacity=alpha):
                self.pdf.rect(x, y, w, h, style="F")
        else:
            self.pdf.rect(x, y, w, h, style="F")

    def text(self, x, y, s, size=7, style="", c=V.INK, align="L", w=None):
        self.font(size, style)
        self.color(c)
        s = _s(s)
        tw = self.pdf.get_string_width(s)
        if align == "C":
            x -= tw / 2
        elif align == "R":
            x -= tw
        self.pdf.text(x, y, s)
        return tw

    def para(self, x, y, w, s, size=7, style="", c=V.INK, lh=None, md=False) -> float:
        """Multi-line text; returns the new y."""
        self.font(size, style)
        self.color(c)
        self.pdf.set_xy(x, y)
        lh = lh or size * self.k * 0.42
        self.pdf.multi_cell(w, lh, _s(s), align="L", new_x="LMARGIN", new_y="NEXT", markdown=md)
        return self.pdf.get_y()

    def chip(self, x, y, s, bg, size=6.2, fg=None) -> float:
        self.font(size, "B")
        s = _s(s)
        w = self.pdf.get_string_width(s) + 2.6
        h = size * self.k * 0.5
        self.rect(x, y, w, h, bg)
        self.text(x + 1.3, y + h * 0.72, s, size, "B", fg or V.text_on(bg))
        return w

    def chips(self, x, y, w, items, size=6.2, gap=1.0) -> float:
        cx, cy = x, y
        h = size * self.k * 0.5
        for s, bg in items:
            self.font(size, "B")
            cw = self.pdf.get_string_width(_s(s)) + 2.6
            if cx + cw > x + w:
                cx, cy = x, cy + h + gap
            self.chip(cx, cy, s, bg, size)
            cx += cw + gap
        return cy + h + gap

    def lines(self, w, s, size, style="", md=False) -> int:
        self.font(size, style)
        return len(self.pdf.multi_cell(w, 1, _s(s), dry_run=True, output="LINES", markdown=md))

    def lh(self, size) -> float:
        return size * self.k * 0.42

    def band(self, x, y, w, title, color, right: str = "") -> float:
        """Section header band: H2 white caps on a solid colour bar."""
        h = 5.2
        self.rect(x, y, w, h, color)
        self.text(x + 2.2, y + 3.6, title.upper(), 7.4, "B", V.text_on(color))
        if right:
            self.text(x + w - 2.2, y + 3.6, right, 6.4, "", V.text_on(color), "R")
        return y + h


def _segbar(d: _Doc, segs, x, y, w, h):
    tot = sum(s["pct"] for s in segs) or 1
    cx = x
    for n, s in enumerate(segs):
        sw = w * s["pct"] / tot
        d.rect(cx, y, max(sw - 0.5, 0.2), h, s["color"])
        mid = cx + sw / 2
        if sw > 7:
            d.text(mid, y + h * 0.68, f"{s['pct']}%", 6.5, "B", V.text_on(s["color"]), "C")
        ly = y - 1.2 - [1.2, 4.2, 7.2][n % 3]
        d.pdf.set_draw_color(*_rgb(V.INK))
        d.pdf.set_line_width(0.15)
        d.pdf.line(mid, y, mid, ly + 0.6)
        d.text(mid, ly, s["label"], 5.8, "", V.INK, "C")
        cx += sw


def _meter(d: _Doc, f, x, y, w, h=3.6):
    n = len(f["levels"])
    sw = w / n
    d.text(x, y - 0.9, f["label"].upper(), 5.3, "B", "#4A4560")
    for k in range(n):
        filled = k <= f["sel"]
        d.rect(x + k * sw, y, sw - 0.5, h, f["color"] if filled else V.GREY,
               1 if k == f["sel"] else (0.4 if filled else 0.75))
    d.text(x + f["sel"] * sw + (sw - 0.5) / 2, y + h * 0.72, f["levels"][f["sel"]][:16], 5.6, "B",
           "#FFFFFF" if f["color"] != V.GREY else V.INK, "C")


def _profile(d: _Doc, a: Assessment, y: float) -> float:
    k0, d.k = d.k, 1.0  # fixed geometry: do not scale the profile's type
    try:
        return _profile_body(d, a, y, k0)
    finally:
        d.k = k0


def _profile_body(d: _Doc, a: Assessment, y: float, k0: float) -> float:
    x, w = 9, d.W
    H = 52
    d.rect(x, y, w, H, V.PANEL)
    d.text(x + 3, y + 3.6, f"WHAT DRIVES THE TIER - score {a.score}/18 - Tier {a.tier} {a.tier_name}", 5.8, "B", "#4A4560")
    segs = V.score_segments(a)
    if segs:
        _segbar(d, segs, x + 3, y + 15, w - 6, 4.6)
    colw = (w - 6 - 6) / 2
    for k, f in enumerate(V.factors(a.intake)):
        col, row = (0, k) if k < 4 else (1, k - 4)
        _meter(d, f, x + 3 + col * (colw + 6), y + 24 + row * 7, colw)
    cx, cy = x + 3 + colw + 6, y + 24 + 3 * 7
    d.text(cx, cy - 0.9, "REPORT COVERAGE", 5.3, "B", "#4A4560")
    cov = V.coverage(a)
    tot = sum(c["n"] for c in cov) or 1
    for c in cov:
        sw = colw * c["n"] / tot
        d.rect(cx, cy, max(sw - 0.5, 0.2), 3.6, c["color"])
        lab = f"{c['label'].split(' (')[0]} {c['n']}"
        d.font(5.4, "B")
        if d.pdf.get_string_width(lab) < sw - 1:
            d.text(cx + sw / 2, cy + 2.6, lab, 5.4, "B", V.text_on(c["color"]), "C")
        cx += sw
    items = [(f"{g}: {t}", col) for g, t, col in V.chips(a.intake)]
    d.k = k0
    return d.chips(x, y + H + 1.2, w, items, 5.8)



# ------------------------------------------------------------------ layout
TINT = {"risk": ("#FBE6E1", V.RED), "gc": ("#ECE8FF", V.VIOLET), "cf": ("#F6E4FA", V.MAGENTA), "neutral": ("#F3F2F7", V.INK)}
SIZES = {"h1": 15, "body": 7.0, "small": 6.1}
_LETTER = {"Tp": V.VIOLET, "R": V.RED, "U": V.MAGENTA, "S": V.INK, "Tr": V.VIOLET, "A": V.RED, "B": V.MAGENTA, "L": V.INK, "E": V.RED}
BOTTOM = 284.0  # last usable y on a page (footer below)


def _item_h(d: _Doc, w, main: str, sub: str) -> float:
    h = d.lines(w, main, SIZES["body"], md=True) * d.lh(SIZES["body"])
    if sub:
        h += d.lines(w, sub, SIZES["small"]) * d.lh(SIZES["small"]) + 0.3
    return h + 1.4


def _items(d: _Doc, x, y, w, rows, badge_w=11.0) -> float:
    """rows: (badge text, badge colour, markdown main text, small secondary text). Same format for GC, CF and risks."""
    for badge, col, main, sub in rows:
        d.rect(x, y + 0.3, badge_w, 3.6, col)
        d.text(x + badge_w / 2, y + 2.85, badge, 6.0, "B", V.text_on(col), "C")
        tx, tw = x + badge_w + 2, w - badge_w - 2
        yy = d.para(tx, y, tw, main, SIZES["body"], md=True)
        if sub:
            yy = d.para(tx, yy + 0.3, tw, sub, SIZES["small"], "", "#5A5470")
        y = yy + 1.4
    return y


def _panel_body_h(d: _Doc, w, rows, cols=1, badge_w=11.0) -> float:
    pad, gap = 2.2, 4
    cw = (w - 2 * pad - (cols - 1) * gap) / cols
    half = (len(rows) + 1) // 2
    split = [rows[:half], rows[half:]] if cols > 1 else [rows]
    return max([sum(_item_h(d, cw - badge_w - 2, r[2], r[3]) for r in part) for part in split] or [0]) + 2 * pad - 1.2


def _panel(d: _Doc, x, y, w, kind, title, rows, right="", cols=1, badge_w=11.0, body_h=None, lead="") -> float:
    """A boxed, shaded section: header band + tinted body holding rows in one or two columns."""
    tint, col = TINT[kind]
    pad, gap = 2.2, 4
    cw = (w - 2 * pad - (cols - 1) * gap) / cols
    split = [rows[k::cols] for k in range(cols)] if cols > 1 else [rows]
    if cols > 1:  # keep reading order top-to-bottom per column
        half = (len(rows) + 1) // 2
        split = [rows[:half], rows[half:]]
    hs = [sum(_item_h(d, cw - badge_w - 2, r[2], r[3]) for r in part) for part in split]
    body = max(hs or [0]) + 2 * pad - 1.2
    lead_h = (d.lines(w - 2 * pad, lead, SIZES["small"] + 0.3) * d.lh(SIZES["small"] + 0.3) + 1.2) if lead else 0
    body = max(body + lead_h, body_h or 0)
    yb = d.band(x, y, w, title, col, right)
    d.rect(x, yb, w, body, tint)
    d.pdf.set_draw_color(*_rgb(col))
    d.pdf.set_line_width(0.3)
    d.pdf.rect(x, y, w, body + (yb - y))
    if lead:
        d.para(x + pad, yb + pad, w - 2 * pad, lead, SIZES["small"] + 0.3, "I", "#3b3650")
    for k, part in enumerate(split):
        _items(d, x + pad + k * (cw + gap), yb + pad + lead_h, cw, part, badge_w)
    return yb + body + 3.2


def _footer(d: _Doc, a: Assessment, page: int, full_notice: bool):
    from . import policy
    y = 287.5 if not full_notice else 283
    d.pdf.set_draw_color(*_rgb(V.VIOLET))
    d.pdf.set_line_width(0.5)
    d.pdf.line(9, y - 1, 201, y - 1)
    k0, d.k = d.k, 1.0
    if full_notice:
        d.para(9, y, 170, f"**{policy.TITLE}.** {_md(policy.SHORT)}", 5.8, "", "#3b3650", md=True)
    else:
        d.text(9, y + 2, f"{policy.TITLE}: guidance only, not compliance evidence. Full notice on page 2.", 5.8, "", "#3b3650")
    d.text(201, y + 2, f"Page {page} of 2", 6.4, "B", V.INK, "R")
    d.text(201, y + 5, f"agentic_governance - data {a.data_sha256[:8]}", 5.2, "", "#5A5470", "R")
    d.k = k0


def _header(d: _Doc, a: Assessment) -> float:
    i = a.intake
    role = i.get("role", "deployer")
    x0, W = 9, d.W
    d.text(x0, 11, "GOVERNANCE REPORT - NASSCOM TRUSTABLE", 6.0, "B", "#4A4560")
    bx = 201
    for s, bg in [(V.ROLE_SHORT[role], V.VIOLET), (f"{V.AGENT_TYPES_SHORT[i['agent_type']]} agent", V.INK),
                  (f"Tier {a.tier} - {a.tier_name}", V.TIER_COLOR[a.tier])]:
        d.font(7.4, "B")
        bw = d.pdf.get_string_width(_s(s)) + 2.6
        bx -= bw
        d.chip(bx, 8.3, s, bg, 7.4)
        bx -= 1.2
    y = d.para(x0, 13, W * 0.62, i["name"], SIZES["h1"], "B", lh=6.2)
    if i.get("description"):
        y = d.para(x0, y + 0.3, W * 0.8, i["description"], SIZES["body"] + 0.4, "", "#3b3650")
    if i.get("assumptions"):
        y = d.para(x0, y + 0.3, W * 0.8, "**Assumptions to confirm:** " + _md(" - ".join(i["assumptions"])),
                   SIZES["small"] + 0.4, "", "#3b3650", md=True)
    return y + 1.5


def _page1(d: _Doc, a: Assessment, narrative: str | None) -> float:
    x0, W = 9, d.W
    y = _header(d, a)
    for w_ in a.warnings:
        y = d.para(x0, y, W, "Note: " + w_, SIZES["small"] + 0.4, "", V.RED) + 0.6
    if narrative:
        y = d.para(x0, y, W, "Summary (LLM-written; does not set the tier or controls): " + narrative, SIZES["small"] + 0.4, "I") + 1
    y = _profile(d, a, y) + 0.6
    y = d.para(x0, y, W, f"**Tier and why.** {_md(' '.join(a.tier_reasons))} {_md(a.agent_focus)}", SIZES["body"], md=True) + 2.5
    lw = (W - 4) * 0.47
    rx, rw = x0 + lw + 4, W - lw - 4
    trows = [(t["letter"], _LETTER.get(t["id"], V.VIOLET), f"**{_md(t['name'])}.** {_md(t['line'])}", "") for t in a.trustable]
    rrows = [(f"F{c['id']}", V.RED, f"**{_md(c['name'])}.** {_md(c.get('question', ''))}",
              ("e.g. " + "; ".join(c.get("examples", []))) if c.get("examples") else "") for c in a.categories]
    bh = max(_panel_body_h(d, lw, trows, badge_w=5.0), _panel_body_h(d, rw, rrows, badge_w=7.5))
    y1 = _panel(d, x0, y, lw, "neutral", SECTIONS[2], trows, badge_w=5.0, body_h=bh)
    y2 = _panel(d, rx, y, rw, "risk", SECTIONS[3], rrows, right="ranked by weight", badge_w=7.5, body_h=bh)
    y = max(y1, y2)
    # approve / own / report / audit
    cw = (W - 3 * 2) / 4
    cells = [("Approves", a.approver), ("Owns", a.owner), ("Reporting", a.reporting), ("Audit", a.audit)]
    hh = max(d.lines(cw - 3, b, SIZES["small"] + 0.3) for _h, b in cells) * d.lh(SIZES["small"] + 0.3) + 6
    for n, (hd, body) in enumerate(cells):
        cx = x0 + n * (cw + 2)
        d.rect(cx, y, cw, hh, V.PANEL)
        d.rect(cx, y, 1.0, hh, V.INK)
        d.text(cx + 2.2, y + 3.0, hd.upper(), 5.8, "B", "#4A4560")
        d.para(cx + 2.2, y + 4.0, cw - 3, body, SIZES["small"] + 0.3)
    y += hh + 3.2
    # regulatory hooks (two columns, neutral)
    hooks = [("IN", V.VIOLET, _md(h["text"]), h.get("label", "")) for h in a.hooks_india[:MAX_HOOKS]] + \
            [("Global", V.INK, _md(h["text"]), h.get("label", "")) for h in a.hooks_global[:MAX_HOOKS]]
    n_more = max(0, len(a.hooks_india) - MAX_HOOKS) + max(0, len(a.hooks_global) - MAX_HOOKS)
    y = _panel(d, x0, y, W, "neutral", SECTIONS[8], hooks, cols=2, badge_w=9.0,
               right="India first, then global" + (f" - +{n_more} in full report" if n_more else ""))
    return _obligations_flags_stop(d, a, y)


def _obligations_flags_stop(d: _Doc, a: Assessment, y: float) -> float:
    i = a.intake
    x0, W = 9, d.W
    orows = [(o["who"][:3].upper(), V.MAGENTA if o["who"] == "Provider" else V.VIOLET,
              f"{_md(o['text'])}", ", ".join(o["gc"]) + (("  " + ", ".join(o["src"])) if o.get("src") else ""))
             for o in obligations_view(a)]
    y = _panel(d, x0, y, W, "neutral", f"{SECTIONS[6]} - {V.ROLE_SHORT[i.get('role', 'deployer')]}", orows, cols=2, badge_w=7.0, lead=a.role_framing)
    fw = d.text(x0, y + 2.6, "RED FLAGS", 6.0, "B", V.RED) + 2
    y = d.chips(x0 + fw, y, W - fw, [(r, V.RED) for r in a.red_flags[:4]], 6.0) + 0.6
    n_lines = d.lines(W - 4, "Stop condition: " + a.stop, SIZES["body"], "B")
    sh = n_lines * d.lh(SIZES["body"]) + 2.6
    d.rect(x0, y, W, sh, V.INK)
    d.para(x0 + 2, y + 1.3, W - 4, "Stop condition: " + a.stop, SIZES["body"], "B", "#FFFFFF")
    y += sh + 3
    return y


def _scoring_box(d: _Doc, a: Assessment, y: float) -> float:
    """Boxed note: factor table and score line on the left, minimum tiers and selection method on the right."""
    x0, W = 9, d.W
    pad, gap = 2.2, 4
    fs = SIZES["small"]
    lw = (W - 2 * pad - gap) * 0.52
    rw = W - 2 * pad - gap - lw
    c1, c3 = 27, 9
    c2 = lw - c1 - c3
    rows = SC.factor_rows()
    rh = [max(d.lines(c1 - 1, f, fs, "B"), d.lines(c2, lv, fs)) * d.lh(fs) + 0.7 for f, lv, _m in rows]
    guide = f" Steps, owners and hooks from the reference use case '{a.guide_used}'; the tier is the engine's." if a.guide_used else ""
    sc_line = (f"**Score** = sum of the seven factors, 0-{SC.max_score()}. **Cut-offs:** {SC.cutoffs()}. "
               f"**This report:** {a.score}/{SC.max_score()}, Tier {a.tier}{' after minimum tiers' if len(a.tier_reasons) > 1 else ''}.{guide}")
    right = ["**Minimum tiers** (after the score; the higher tier wins): " + _md(" ".join(SC.FLOORS))]
    right += [f"**{h}.** {_md(b)}" for h, b in SC.METHOD]
    hl = d.lines(lw, SC.INTRO, fs, "I") * d.lh(fs) + 1 + sum(rh) + 1 + d.lines(lw, sc_line, fs, md=True) * d.lh(fs)
    hr = sum(d.lines(rw, m, fs, md=True) * d.lh(fs) + 0.8 for m in right)
    h = max(hl, hr)
    yb = d.band(x0, y, W, SC.TITLE, V.INK, "deterministic - an LLM never changes the tier or controls")
    d.rect(x0, yb, W, h + 2 * pad, "#F7F6FB")
    d.pdf.set_draw_color(*_rgb(V.INK))
    d.pdf.set_line_width(0.3)
    d.pdf.rect(x0, y, W, h + 2 * pad + (yb - y))
    lx, rx = x0 + pad, x0 + pad + lw + gap
    yy = d.para(lx, yb + pad, lw, SC.INTRO, fs, "I", "#3b3650") + 1
    for (f, lv, mx), r in zip(rows, rh):
        d.rect(lx, yy, lw, r - 0.25, "#FFFFFF")
        d.para(lx + 0.8, yy + 0.35, c1 - 1, f, fs, "B")
        d.para(lx + c1, yy + 0.35, c2, lv, fs)
        d.text(lx + lw - 0.8, yy + 0.35 + d.lh(fs) * 0.8, f"max {mx}", fs, "B", V.VIOLET, "R")
        yy += r
    d.para(lx, yy + 1, lw, sc_line, fs, md=True)
    yr = yb + pad
    for m in right:
        yr = d.para(rx, yr, rw, m, fs, md=True) + 0.8
    return yb + h + 2 * pad + 2.5


def _page2(d: _Doc, a: Assessment) -> float:
    from .report import obligations_view  # noqa: F401  (kept for API parity)
    i = a.intake
    x0, W = 9, d.W
    d.text(x0, 11, f"{_s(i['name'])} - Tier {a.tier} {a.tier_name} - {V.AGENT_TYPES_SHORT[i['agent_type']]} agent - "
                   f"{V.ROLE_SHORT[i.get('role', 'deployer')]}", 6.4, "B", "#4A4560")
    y = 14
    from .report import also_more, cf_count, cf_sub
    more = also_more(a)
    grows = [(s["id"], V.VIOLET, f"**{_md(s['title'])}.** {_md(s['step'])}" +
              (f" __Evidence: {_md(s['evidence'])}__" if s.get("evidence") else ""), "") for s in a.steps]
    y = _panel(d, x0, y, W, "gc", f"{SECTIONS[4]} - {len(a.steps)} must-have steps", grows, right=more)
    crows = [(c["code"], V.MAGENTA if c.get("elevated", True) else "#8A829E",
              (f"__{_md(cf_sub(c))}.__ " if cf_sub(c) else "") + f"**{_md(c['name'])}.** {_md(c.get('purpose', ''))}" +
              (f" __At Tier {a.tier}: {_md(c['at_tier'])}.__" if c.get("at_tier") else "") +
              (f" __Owner: {_md(c['owner'])}.__" if c.get("owner") else ""), "") for c in a.cf]
    ycf = y
    y = _panel(d, x0, y, W, "cf", f"{SECTIONS[5]} - {cf_count(a)}", crows)
    # x-of-14 summary squares in the CF band
    sel = {c["code"] for c in a.cf}
    sx = 201 - 2.2 - 14 * 2.9
    for k in range(14):
        on = f"CF-{k + 1}" in sel
        d.rect(sx + k * 2.9, ycf + 1.2, 2.5, 2.8, "#FFFFFF" if on else "#8E2FA3")
    return _scoring_box(d, a, y)


def _build(a: Assessment, narrative: str | None, k1: float, k2: float):
    d = _Doc(k1)
    y1 = _page1(d, a, narrative)
    _footer(d, a, 1, False)
    d.pdf.add_page()
    d.k = k2
    y2 = _page2(d, a)
    _footer(d, a, 2, True)
    return d.pdf, y1, y2


def _fit(a: Assessment, narrative: str | None):
    """Exactly two pages: each page keeps the design type size and only tightens if its content would overflow."""
    scales = (1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7)
    k1 = next((k for k in scales if _build(a, narrative, k, 0.7)[1] <= BOTTOM), scales[-1])
    k2 = next((k for k in scales if _build(a, narrative, k1, k)[2] <= 281.5), scales[-1])
    return _build(a, narrative, k1, k2)


def to_pdf(a: Assessment, narrative: str | None = None) -> bytes:
    """Return the two-page report as PDF bytes."""
    pdf, _y1, _y2 = _fit(a, narrative)
    return bytes(pdf.output())
