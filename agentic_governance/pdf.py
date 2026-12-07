"""Direct two-page PDF report with fpdf2 (pure Python). Same visual model as the HTML (visual.py), drawn with
fpdf2 primitives. Page 1: tier, levers, D1-D10, interaction setting, risks and owners. Page 2: GC and CF controls (with the granular
controls), obligations, RACI excerpt, hooks and the scoring note.
pip install "agentic-governance[pdf]"  (fpdf2)."""
from __future__ import annotations

from . import policy
from . import visual as V
from . import scoring as SC
from . import data as D
from .report import (MAX_HOOKS, SECTIONS, assumptions_view, facts_view, ctx_label, granular_line, granular_total, has_context,
                     levers_view, obligations_view, owner_view, red_flags_view, reporting_view, step_text, summary_view)
from .rules import Assessment

_SUBS = {"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...",
         "\u20b9": "INR ", "\u2192": "->", "\u2265": ">=", "\u2264": "<=", "\u00a0": " ", "\u2022": "-", "\u25a0": "#", "\u25a1": "-",
         "\u2191": "+", "\u2193": "-", "\u25b2": ">", "\u25c6": "*", "\u25c7": ""}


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
    lw_ = d.text(x, y - 0.9, f["label"].upper(), 5.3, "B", "#4A4560")
    if f.get("override"):
        d.text(x + lw_ + 1.2, y - 0.9, "OVERRIDE AT 3" if f.get("hit") else "override dim.", 5.0, "B" if f.get("hit") else "",
               V.RED if f.get("hit") else "#8A829E")
    if f.get("source") and f["source"] != "derived":
        d.text(x + w, y - 0.9, "from intake", 5.0, "I", "#5A5470", "R")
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


def _gauge(d: _Doc, a: Assessment, x, y, w, h=3.4):
    """Sum of D1-D10 on the 0-30 scale with the tier bands; marker at this report's sum."""
    mx = SC.max_score()
    th = sorted(D.tier_formula()["thresholds"], key=lambda t: t["min"])
    for n, t in enumerate(th):
        lo, hi = t["min"], (th[n + 1]["min"] if n + 1 < len(th) else mx + 1)
        bx, bw = x + w * lo / (mx + 1), w * (hi - lo) / (mx + 1)
        d.rect(bx, y, bw - 0.4, h, V.TIER_COLOR[t["tier"]], 0.35 if t["tier"] != a.tier else 1)
        d.text(bx + bw / 2, y + h * 0.75, f"T{t['tier']}  {lo}-{hi - 1}", 5.4, "B", V.text_on(V.TIER_COLOR[t["tier"]]) if t["tier"] == a.tier else V.INK, "C")
    mxp = x + w * (a.score + 0.5) / (mx + 1)
    d.rect(mxp - 0.5, y - 1.2, 1.0, h + 2.4, V.INK)
    d.text(mxp, y + h + 3.0, f"sum {a.score}", 5.6, "B", V.INK, "C")


def _profile_body(d: _Doc, a: Assessment, y: float, k0: float) -> float:
    x, w = 9, d.W
    H = 59
    d.rect(x, y, w, H, V.PANEL)
    d.text(x + 3, y + 3.6, f"D1-D10 CONTEXTUAL RISK PROFILE - sum {a.score}/{SC.max_score()} - Tier {a.tier} {a.tier_name}", 5.8, "B", "#4A4560")
    d.text(x + w - 3, y + 3.6, "override dimensions marked; any at 3 sets at least Tier 3", 5.4, "", "#4A4560", "R")
    _gauge(d, a, x + 3, y + 6.2, w - 6)
    colw = (w - 6 - 6) / 2
    for k, f in enumerate(V.factors(a)):
        col, row = (0, k) if k < 5 else (1, k - 5)
        _meter(d, f, x + 3 + col * (colw + 6), y + 18.5 + row * 7, colw)
    cx, cy, cw = x + 3, y + 18.5 + 5 * 7 + 0.6, w - 6
    d.text(cx, cy - 0.9, "REPORT COVERAGE (GC + CF families + granular CF)", 5.3, "B", "#4A4560")
    cov = V.coverage(a)
    tot = sum(c["n"] for c in cov) or 1
    for c in cov:
        sw = cw * c["n"] / tot
        d.rect(cx, cy, max(sw - 0.5, 0.2), 3.2, c["color"])
        lab = f"{c['label']} {c['n']}"
        d.font(5.4, "B")
        if d.pdf.get_string_width(lab) < sw - 1:
            d.text(cx + sw / 2, cy + 2.4, lab, 5.4, "B", V.text_on(c["color"]), "C")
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
    """rows: (badge text, badge colour, markdown main text, small secondary text[, link for the secondary text]).
    Badges for F / D / GC / CF ids link to the site section."""
    for row in rows:
        badge, col, main, sub = row[:4]
        d.rect(x, y + 0.3, badge_w, 3.6, col)
        d.text(x + badge_w / 2, y + 2.85, badge, 6.0, "B", V.text_on(col), "C")
        url = D.badge_link(badge)
        if url:
            d.pdf.link(x, y + 0.3, badge_w, 3.6, url)
        tx, tw = x + badge_w + 2, w - badge_w - 2
        yy = d.para(tx, y, tw, main, SIZES["body"], md=True)
        if sub:
            y0 = yy + 0.3
            yy = d.para(tx, y0, tw, sub, SIZES["small"], "", "#5A5470")
            if len(row) > 4 and row[4]:
                d.pdf.link(tx, y0, tw, yy - y0, row[4])
        y = yy + 1.4
    return y


def _panel_body_h(d: _Doc, w, rows, cols=1, badge_w=11.0) -> float:
    pad, gap = 2.2, 4
    cw = (w - 2 * pad - (cols - 1) * gap) / cols
    half = (len(rows) + 1) // 2
    split = [rows[:half], rows[half:]] if cols > 1 else [rows]
    return max([sum(_item_h(d, cw - badge_w - 2, r[2], r[3]) for r in part) for part in split] or [0]) + 2 * pad - 1.2


def _panel(d: _Doc, x, y, w, kind, title, rows, right="", cols=1, badge_w=11.0, body_h=None, lead="", tail="") -> float:
    """A boxed, shaded section: header band + tinted body holding rows in one or two columns (+ optional lead / tail text)."""
    tint, col = TINT[kind]
    pad, gap = 2.2, 4
    cw = (w - 2 * pad - (cols - 1) * gap) / cols
    split = [rows]
    if cols > 1:  # keep reading order top-to-bottom per column
        half = (len(rows) + 1) // 2
        split = [rows[:half], rows[half:]]
    hs = [sum(_item_h(d, cw - badge_w - 2, r[2], r[3]) for r in part) for part in split]
    body = max(hs or [0]) + 2 * pad - 1.2
    fs = SIZES["small"] + 0.3
    lead_h = (d.lines(w - 2 * pad, lead, fs, "I") * d.lh(fs) + 1.2) if lead else 0
    tail_h = (d.lines(w - 2 * pad, tail, SIZES["small"], "I", md=True) * d.lh(SIZES["small"]) + 0.6) if tail else 0
    body = max(body + lead_h + tail_h, body_h or 0)
    yb = d.band(x, y, w, title, col, right)
    d.rect(x, yb, w, body, tint)
    d.pdf.set_draw_color(*_rgb(col))
    d.pdf.set_line_width(0.3)
    d.pdf.rect(x, y, w, body + (yb - y))
    if lead:
        d.para(x + pad, yb + pad, w - 2 * pad, lead, fs, "I", "#3b3650")
    ye = yb + pad + lead_h
    for k, part in enumerate(split):
        ye = max(ye, _items(d, x + pad + k * (cw + gap), yb + pad + lead_h, cw, part, badge_w))
    if tail:
        d.para(x + pad, yb + body - tail_h - pad + 1.2, w - 2 * pad, tail, SIZES["small"], "I", "#3b3650", md=True)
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
    asm = assumptions_view(a)
    if asm:
        y = d.para(x0, y + 0.3, W * 0.8, "**Assumptions to confirm:** " + _md(" - ".join(asm)),
                   SIZES["small"] + 0.4, "", "#3b3650", md=True)
    fx = facts_view(a)
    if fx:
        y = d.para(x0, y + 0.2, W * 0.8, "**Key facts:** " + _md(" - ".join(fx)) + ".", SIZES["small"] + 0.4, "", "#3b3650", md=True)
    return y + 1.5


def _tier_line(d: _Doc, a: Assessment, y: float) -> float:
    x0, W = 9, d.W
    s = f"**{_md(a.tier_line)}** {_md(a.agent_focus)}"
    n = d.lines(W - 4, s, SIZES["body"], md=True)
    h = n * d.lh(SIZES["body"]) + 2.4
    d.rect(x0, y, W, h, V.INK)
    d.para(x0 + 2, y + 1.2, W - 4, s, SIZES["body"], "", "#FFFFFF", md=True)
    return y + h + 1.6


def _page1(d: _Doc, a: Assessment, narrative: str | None) -> float:
    x0, W = 9, d.W
    y = _header(d, a)
    y = _tier_line(d, a, y)
    for w_ in a.warnings:
        y = d.para(x0, y, W, "Note: " + w_, SIZES["small"] + 0.4, "", V.RED) + 0.6
    summ = summary_view(a, narrative)
    if summ:
        y = d.para(x0, y, W, "Summary (LLM-written; does not set the tier or controls): " + summ, SIZES["small"] + 0.4, "I") + 1
    y = _profile(d, a, y) + 1.0
    # tier levers | interaction setting
    lw = (W - 4) * 0.47
    rx, rw = x0 + lw + 4, W - lw - 4
    lrows = []
    for t in levers_view(a):
        m = t.rsplit("Tier ", 1)
        nt = int(m[1]) if len(m) == 2 and m[1].isdigit() else a.tier
        lrows.append((f"T{nt}", V.TIER_COLOR[nt], _md(t.rsplit(" \u2192 ", 1)[0]), ""))
    if a.capability_tiers:
        lrows.append(("CAP", V.INK, "**Per capability:** " + _md("; ".join(f"{c['name']} T{c['tier']}" for c in a.capability_tiers)), ""))
    short = {"agent_to_agent": "A2A", "agent_to_business": "A2B", "agent_to_consumer": "A2C"}
    irows = [(short[x["id"]], V.INK, f"**{_md(x['label'])}.** {_md(x['risk'])}",
              ("Safeguards: " + ", ".join(x["safeguards"]) + ". ") if x["safeguards"] else "") for x in a.interaction]
    bh = max(_panel_body_h(d, lw, lrows, badge_w=7.0), _panel_body_h(d, rw, irows, badge_w=8.0))
    y1 = _panel(d, x0, y, lw, "neutral", SECTIONS[11], lrows, right="one dimension, one level", badge_w=7.0, body_h=bh)
    y2 = _panel(d, rx, y, rw, "neutral", SECTIONS[12], irows, badge_w=8.0, body_h=bh)
    y = max(y1, y2)
    trows = [(t["letter"], _LETTER.get(t["id"], V.VIOLET), f"**{_md(t['name'])}.** {_md(t['line'])}", "") for t in a.trustable]
    rrows = []
    for c in a.categories:
        x = c.get("incident")
        rrows.append((f"F{c['id']}", V.RED, f"**{_md(c['name'])}.** {_md(c.get('question', ''))}",
                      f"Incident: {x['title']} ({x['date']}; {x['grade']})" if x else "", x["url"] if x else ""))
    bh = max(_panel_body_h(d, lw, trows, badge_w=5.0), _panel_body_h(d, rw, rrows, badge_w=7.5))
    y1 = _panel(d, x0, y, lw, "neutral", SECTIONS[2], trows, badge_w=5.0, body_h=bh)
    y2 = _panel(d, rx, y, rw, "risk", SECTIONS[3], rrows, right="incident + evidence grade", badge_w=7.5, body_h=bh)
    y = max(y1, y2)
    cw = (W - 3 * 2) / 4
    cells = [("Approves", a.approver), ("Owns", owner_view(a)), ("Reporting", reporting_view(a)), ("Audit", a.audit)]
    hh = max(d.lines(cw - 3, b, SIZES["small"] + 0.3) for _h, b in cells) * d.lh(SIZES["small"] + 0.3) + 6
    for n, (hd, body) in enumerate(cells):
        cx = x0 + n * (cw + 2)
        d.rect(cx, y, cw, hh, V.PANEL)
        d.rect(cx, y, 1.0, hh, V.INK)
        d.text(cx + 2.2, y + 3.0, hd.upper(), 5.8, "B", "#4A4560")
        d.para(cx + 2.2, y + 4.0, cw - 3, body, SIZES["small"] + 0.3)
    y += hh + 3.2
    hooks = [("IN", V.VIOLET, _md(h["text"]), h.get("label", ""), h.get("url", "")) for h in a.hooks_india[:MAX_HOOKS]] + \
            [("Global", V.INK, _md(h["text"]), h.get("label", ""), h.get("url", "")) for h in a.hooks_global[:MAX_HOOKS]]
    n_more = max(0, len(a.hooks_india) - MAX_HOOKS) + max(0, len(a.hooks_global) - MAX_HOOKS)
    y = _panel(d, x0, y, W, "neutral", SECTIONS[8], hooks, cols=2, badge_w=9.0,
               right="India first, then global" + (f" - +{n_more} in full report" if n_more else ""))
    fw = d.text(x0, y + 2.6, "RED FLAGS", 6.0, "B", V.RED) + 2
    y = d.chips(x0 + fw, y, W - fw, [(r, V.RED) for r in red_flags_view(a)[:4]], 6.0) + 0.6
    n_lines = d.lines(W - 4, "Stop condition: " + a.stop, SIZES["body"], "B")
    sh = n_lines * d.lh(SIZES["body"]) + 2.6
    d.rect(x0, y, W, sh, V.INK)
    d.para(x0 + 2, y + 1.3, W - 4, "Stop condition: " + a.stop, SIZES["body"], "B", "#FFFFFF")
    return y + sh + 3


def _raci_panel(d: _Doc, a: Assessment, x, y, w, body_h=None) -> float:
    tint, col = TINT["neutral"]
    r = a.raci
    pad = 2.2
    actors = r.get("short") or r.get("actors", [])
    rows = r.get("rows", [])
    fs = SIZES["small"] - 0.4
    c1 = w * 0.34
    cw = (w - 2 * pad - c1) / max(1, len(actors))
    hdr = max([d.lines(cw - 0.4, x_, fs - 0.4, "B") for x_ in actors] or [1]) * d.lh(fs - 0.4) + 0.8
    rh = [max(1, d.lines(c1 - 1, row["activity"], fs, "B")) * d.lh(fs) + 0.7 for row in rows]
    body = max(hdr + sum(rh) + 2 * pad + d.lh(fs) + 0.8, body_h or 0)
    yb = d.band(x, y, w, SECTIONS[13], col, "actors for this agent type")
    d.rect(x, yb, w, body, tint)
    d.pdf.set_draw_color(*_rgb(col))
    d.pdf.set_line_width(0.3)
    d.pdf.rect(x, y, w, body + (yb - y))
    yy = yb + pad
    for k, act in enumerate(actors):
        d.para(x + pad + c1 + k * cw, yy, cw - 0.4, act, fs - 0.4, "B", "#4A4560", lh=d.lh(fs - 0.4))
    yy += hdr
    for row, h in zip(rows, rh):
        d.rect(x + pad, yy, w - 2 * pad, h - 0.3, "#FFFFFF")
        d.para(x + pad + 0.6, yy + 0.3, c1 - 1, row["activity"], fs, "B")
        for k, v in enumerate(row["cells"]):
            cx = x + pad + c1 + k * cw
            if v in ("A", "R"):
                d.rect(cx + 0.2, yy + 0.1, cw - 0.6, h - 0.5, V.RED if v == "A" else V.VIOLET)
            d.text(cx + cw / 2, yy + h / 2 + 0.9, v, fs, "B", "#FFFFFF" if v in ("A", "R") else V.INK, "C")
        yy += h
    d.para(x + pad, yy + 0.5, w - 2 * pad, "R responsible - A accountable - C consulted - I informed", fs, "I", "#5A5470")
    return yb + body + 3.2


def _scoring_box(d: _Doc, a: Assessment, y: float) -> float:
    """Compact D1-D10 scoring note in two columns (the full method is in SCORING.md and the Markdown report)."""
    x0, W = 9, d.W
    pad, gap = 2.2, 4
    fs = SIZES["small"]
    notes = [m.replace("--", "-") for m in SC.compact_note(a)]
    cw = (W - 2 * pad - gap) / 2
    hs = [d.lines(cw, m, fs, md=True) * d.lh(fs) + 0.8 for m in notes]
    left, right, hl = [], [], 0.0
    half = sum(hs) / 2
    for m, h in zip(notes, hs):
        (left if hl + h / 2 <= half else right).append((m, h))
        if hl + h / 2 <= half:
            hl += h
    h = max(sum(x[1] for x in left), sum(x[1] for x in right))
    yb = d.band(x0, y, W, SC.TITLE, V.INK, "deterministic - an LLM never changes the tier or controls")
    d.rect(x0, yb, W, h + 2 * pad, "#F7F6FB")
    d.pdf.set_draw_color(*_rgb(V.INK))
    d.pdf.set_line_width(0.3)
    d.pdf.rect(x0, y, W, h + 2 * pad + (yb - y))
    for k, col in enumerate((left, right)):
        yy = yb + pad
        for m, _h in col:
            yy = d.para(x0 + pad + k * (cw + gap), yy, cw, m, fs, md=True) + 0.8
    return yb + h + 2 * pad + 2.5


def _page2(d: _Doc, a: Assessment) -> float:
    from .report import also_more, cf_count, cf_sub
    i = a.intake
    x0, W = 9, d.W
    d.text(x0, 11, f"{_s(i['name'])} - Tier {a.tier} {a.tier_name} - {V.AGENT_TYPES_SHORT[i['agent_type']]} agent - "
                   f"{V.ROLE_SHORT[i.get('role', 'deployer')]}", 6.4, "B", "#4A4560")
    y = 14
    more = also_more(a)
    grows = [(s["id"], V.VIOLET, f"**{_md(s['title'])}.** {_md(step_text(s))}",
              " - ".join(x for x in [("Why here: " + s["why_here"]) if s.get("why_here") else "",
                                     ("Evidence: " + s["evidence"]) if s.get("evidence") else ""] if x)) for s in a.steps]
    grows += [(x["id"], "#8A829E", f"**{SECTIONS[14]}: {_md(x['title'])}.** {_md(x.get('reason', ''))}", "") for x in a.suggested]
    tail = ""
    if a.flagged:
        tail += "Flagged for reviewer: " + _md("; ".join(f"{x['id']}: {x['reason']}" for x in a.flagged)) + ". "
    if has_context(a):
        tail += _md(ctx_label(a)) + " (canonical statements in the JSON)."
    y = _panel(d, x0, y, W, "gc", f"{SECTIONS[4]} - {len(a.steps)} must-have steps", grows, right=more, tail=tail)
    crows = []
    for c in a.cf:
        gl = granular_line(c, compact=True)
        crows.append((c["code"], V.MAGENTA if c.get("elevated", True) else "#8A829E",
                      (f"__{_md(cf_sub(c))}.__ " if cf_sub(c) else "") + f"**{_md(c['name'])}.** {_md(c.get('contextual') or c.get('purpose', ''))}" +
                      (f" __At Tier {a.tier}: {_md(c['at_tier'])}.__" if c.get("at_tier") else ""),
                      (f"{len(c.get('controls', []))} granular: {gl}" if c.get("controls") else "")))
    ycf = y
    y = _panel(d, x0, y, W, "cf", f"{SECTIONS[5]} - {cf_count(a)} - {granular_total(a)} of 66 granular", crows,
               tail="> = granular control elevated for this use case. Owners and full descriptions in the Markdown / JSON.")
    sel = {c["code"] for c in a.cf}
    sx = 201 - 2.2 - 14 * 2.9
    for k in range(14):
        on = f"CF-{k + 1}" in sel
        d.rect(sx + k * 2.9, ycf + 1.2, 2.5, 2.8, "#FFFFFF" if on else "#8E2FA3")
    # role obligations | RACI excerpt
    lw = (W - 4) * 0.5
    rx, rw = x0 + lw + 4, W - lw - 4
    orows = [(o["who"][:3].upper(), V.MAGENTA if o["who"] == "Provider" else V.VIOLET, f"{_md(o['text'])}",
              ", ".join(o["gc"]) + (("  " + ", ".join(o["src"])) if o.get("src") else "")) for o in obligations_view(a)]
    y1 = _panel(d, x0, y, lw, "neutral", f"{SECTIONS[6]} - {V.ROLE_SHORT[i.get('role', 'deployer')]}", orows, badge_w=7.0, lead=a.role_framing)
    y2 = _raci_panel(d, a, rx, y, rw, body_h=y1 - y - 3.2 - 5.2) if a.raci.get("rows") else y
    y = max(y1, y2)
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


def _measure(a: Assessment, narrative: str | None, page: int, k: float) -> float:
    """Last y of one page laid out at scale k (pages are independent, so each is sized on its own)."""
    d = _Doc(k)
    return _page1(d, a, narrative) if page == 1 else _page2(d, a)


SCALES = (1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.66, 0.62, 0.58)
LIMIT = {1: BOTTOM, 2: 281.5}


def _scale(a: Assessment, narrative: str | None, page: int) -> float:
    return next((k for k in SCALES if _measure(a, narrative, page, k) <= LIMIT[page]), SCALES[-1])


def _fit(a: Assessment, narrative: str | None):
    """Exactly two pages: each page keeps the design type size and only tightens if its content would overflow."""
    k1, k2 = _scale(a, narrative, 1), _scale(a, narrative, 2)
    pdf, y1, y2 = _build(a, narrative, k1, k2)
    return pdf, y1, y2, k1, k2


def fit_report(a: Assessment, narrative: str | None = None) -> dict:
    """Layout facts for tests and the eval: pages, scales and the last y on each page (must be <= the page bottom)."""
    pdf, y1, y2, k1, k2 = _fit(a, narrative)
    return {"pages": pdf.pages_count, "y1": y1, "y2": y2, "k1": k1, "k2": k2, "fits": y1 <= LIMIT[1] and y2 <= LIMIT[2]}


def to_pdf(a: Assessment, narrative: str | None = None) -> bytes:
    """Return the two-page report as PDF bytes."""
    pdf = _fit(a, narrative)[0]
    return bytes(pdf.output())
