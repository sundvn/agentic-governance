"""Visual language for the report: flat segmented bars on a lavender-grey panel.

Palette (from the NASSCOM reference chart): violet #7B61FF, orange-red #E34A2C, magenta #C04BD6,
near-black #121214, light grey #D0CCDA on #E8E6F0. Everything renders as inline SVG with no external assets;
the PDF renderer (pdf.py) draws the same model with fpdf2 primitives.
"""
from __future__ import annotations

from . import data as D

from html import escape as e

from .intake import ACTIONS, AGENT_TYPES_SHORT, CONNECTIONS, JURISDICTIONS, SECTORS
from .rules import Assessment

VIOLET, RED, MAGENTA, INK, GREY, PANEL = "#7B61FF", "#E34A2C", "#C04BD6", "#121214", "#D0CCDA", "#E8E6F0"
SERIES = [VIOLET, RED, MAGENTA, INK, GREY]
TIER_COLOR = {1: GREY, 2: VIOLET, 3: MAGENTA, 4: RED}
FONT = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"


def severity_color(frac: float) -> str:
    """0..1 severity -> palette colour (violet low, magenta mid, orange-red high, ink max)."""
    if frac <= 0.34:
        return VIOLET
    if frac <= 0.67:
        return MAGENTA
    if frac < 1.0:
        return RED
    return INK


def text_on(fill: str) -> str:
    return INK if fill in (GREY, PANEL) else "#FFFFFF"


ACTION_SHORT = {"read_only": "Read only", "write_internal": "Write internal", "external_messages": "External messages",
                "code_execution": "Run code", "production_change": "Change production", "commits_spend": "Commit spend", "issues_credit_refund": "Credits / refunds", "moves_money": "Move money",
                "decisions_about_people": "Decisions on people", "public_service_delivery": "Public services"}
CONN_SHORT = {"internet": "Web", "third_party_apis": "3rd-party APIs", "external_agents": "External agents", "dpi": "DPI"}
ROLE_SHORT = {"deployer": "Deployer", "provider": "Provider", "both": "Provider + Deployer"}


SCORE_WORDS = ["None / low", "Limited", "Substantial", "High"]


def factors(a: Assessment) -> list[dict]:
    """D1-D10 as level meters: {code, label, levels, sel, color, override, hit}. sel is the score (0-3)."""
    out = []
    for d in a.dimensions:
        out.append({"code": d["code"], "label": f"{d['code']} {d['name']}", "levels": SCORE_WORDS, "sel": d["score"],
                    "color": severity_color(d["score"] / 3), "override": d["override"], "hit": d.get("override_hit", False),
                    "source": d.get("source", "derived")})
    return out


def chips(i: dict) -> list[tuple[str, str, str]]:
    """(group, text, colour) chips for the categorical facts."""
    c = [("Type", AGENT_TYPES_SHORT[i["agent_type"]], INK), ("Role", ROLE_SHORT[i.get("role", "deployer")], VIOLET),
         ("3rd-party model", "Yes" if i["vendor_model"] else "No", RED if i["vendor_model"] else GREY)]
    c += [("Tool", ACTION_SHORT[a], MAGENTA) for a in i["actions"]]
    c += [("Link", CONN_SHORT[x], RED if x in ("dpi", "external_agents") else VIOLET) for x in i["external_connections"]]
    c += [("Jurisdiction", x, GREY) for x in i["jurisdictions"]]
    return c


def score_segments(a: Assessment) -> list[dict]:
    total = sum(v for v in a.breakdown.values()) or 1
    segs = [{"label": k, "points": v, "pct": round(100 * v / total)} for k, v in a.breakdown.items() if v > 0]
    for n, s in enumerate(segs):
        s["color"] = SERIES[n % len(SERIES)]
    return segs


def coverage(a: Assessment) -> list[dict]:
    n_gc = len(a.steps) + len(a.also_applies) + len(a.suggested)
    n_g = sum(len(c.get("controls", [])) for c in a.cf)
    parts = [("TRUSTABLE", len(a.trustable)), ("Risks", len(a.categories)), ("Governance GC", n_gc),
             ("CF families", len(a.cf)), ("Granular CF", n_g)]
    tot = sum(n for _, n in parts) or 1
    cols = [VIOLET, RED, MAGENTA, INK, "#8A829E"]
    return [{"label": l, "n": n, "pct": round(100 * n / tot), "color": cols[k]} for k, (l, n) in enumerate(parts)]


# ------------------------------------------------------------------ SVG

def _t(x, y, s, size=10, fill=INK, anchor="start", weight=400):
    return (f"<text x='{x:.1f}' y='{y:.1f}' font-size='{size}' fill='{fill}' text-anchor='{anchor}' "
            f"font-weight='{weight}'>{e(str(s))}</text>")


def segbar_svg(segs: list[dict], x: float, y: float, w: float, h: float, value_key: str = "pct",
               label_key: str = "label", show_pct: bool = True, leader: float = 16) -> str:
    """Horizontal segmented bar with labels above joined by thin vertical leader lines (staggered)."""
    tot = sum(s[value_key] for s in segs) or 1
    out, cx = [], x
    for n, s in enumerate(segs):
        sw = w * s[value_key] / tot
        out.append(f"<rect x='{cx:.1f}' y='{y:.1f}' width='{max(sw - 1.5, 0.5):.1f}' height='{h}' fill='{s['color']}'/>")
        mid = cx + sw / 2
        if show_pct and sw > 24:
            out.append(_t(mid, y + h / 2 + 3.6, f"{s['pct']}%", 10, text_on(s["color"]), "middle", 700))
        ly = y - 4 - [4, leader, 2 * leader - 4][n % 3]
        out.append(f"<line x1='{mid:.1f}' y1='{y:.1f}' x2='{mid:.1f}' y2='{ly + 2:.1f}' stroke='{INK}' stroke-width='0.6'/>")
        out.append(_t(mid, ly - 1, s[label_key], 9, INK, "middle"))
        cx += sw
    return "".join(out)


def meter_svg(f: dict, x: float, y: float, w: float, h: float = 13) -> str:
    """One factor as a segmented meter: segments up to the selected level filled, the selected one labelled."""
    n = len(f["levels"])
    sw = w / n
    lab = f["label"].upper() + ("  ◆ OVERRIDE AT 3" if f.get("hit") else ("  ◇" if f.get("override") else ""))
    out = [_t(x, y - 3, lab, 8, RED if f.get("hit") else "#4A4560", weight=700)]
    for k in range(n):
        filled = k <= f["sel"]
        fill = f["color"] if filled else GREY
        op = "1" if k == f["sel"] else ("0.4" if filled else "0.75")
        out.append(f"<rect x='{x + k * sw:.1f}' y='{y:.1f}' width='{sw - 1.5:.1f}' height='{h}' fill='{fill}' fill-opacity='{op}'/>")
    sx = x + f["sel"] * sw
    lab = f["levels"][f["sel"]]
    out.append(_t(sx + (sw - 1.5) / 2, y + h - 3.3, lab if len(lab) * 5.2 < sw + 30 else lab[:12], 8.5, "#FFFFFF" if f["color"] != GREY else INK, "middle", 700))
    return "".join(out)


def profile_svg(a: Assessment, width: int = 760) -> str:
    """D1-D10 profile: sum composition bar + ten 0-3 meters (override dimensions marked) + coverage bar."""
    segs = score_segments(a)
    fs = factors(a)
    H = 226
    p = [f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {width} {H}' width='100%' role='img' "
         f"aria-label='D1-D10 profile' font-family=\"{FONT}\">",
         f"<rect x='0' y='0' width='{width}' height='{H}' rx='10' fill='{PANEL}'/>"]
    p.append(_t(14, 13, f"D1-D10 CONTEXTUAL RISK PROFILE · sum {a.score}/30 · Tier {a.tier} {a.tier_name} · ◇ override dimension (◆ = at 3)", 8.5, "#4A4560", weight=700))
    if segs:
        p.append(segbar_svg(segs, 14, 52, width - 28, 18))
    colw = (width - 28 - 24) / 2
    for k, f in enumerate(fs):
        col, row = (0, k) if k < 5 else (1, k - 5)
        p.append(meter_svg(f, 14 + col * (colw + 24), 92 + row * 25, colw))
    cov = coverage(a)
    cx, cw, cy = 14, width - 28, 92 + 5 * 25 + 4
    p.append(_t(cx, cy - 3, "REPORT COVERAGE", 8, "#4A4560", weight=700))
    tot = sum(c["n"] for c in cov) or 1
    xx = cx
    for c in cov:
        sw = cw * c["n"] / tot
        p.append(f"<rect x='{xx:.1f}' y='{cy:.1f}' width='{max(sw - 1.5, .5):.1f}' height='13' fill='{c['color']}'/>")
        lab = f"{c['label']} {c['n']}"
        lab = lab if len(lab) * 5.0 < sw - 4 else (c["label"][0] + str(c["n"]) if sw > 16 else "")
        if lab:
            p.append(_t(xx + sw / 2, cy + 9.7, lab, 8, text_on(c["color"]), "middle", 700))
        xx += sw
    p.append("</svg>")
    return "".join(p)


CF_SHORT = ["Registry", "Identity", "Least priv.", "Secrets", "Sandbox", "Egress", "Allowlists",
            "Policy code", "Approvals", "Logging", "Monitoring", "Red-team", "Incident", "Retirement"]


def cf_strip_svg(a: Assessment, width: int = 440) -> str:
    """All 14 technical control families as a two-row segmented strip; the ones that apply are filled."""
    sel = {c["code"] for c in a.cf}
    per, h = 7, 17
    sw = width / per
    p = [f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {width} {2 * h + 2}' width='100%' font-family=\"{FONT}\">"]
    for k in range(14):
        code = f"CF-{k + 1}"
        x, y = (k % per) * sw, (k // per) * (h + 2)
        on = code in sel
        p.append(f"<rect x='{x:.1f}' y='{y}' width='{sw - 1.5:.1f}' height='{h}' fill='{INK if on else GREY}'><title>{e(code)}</title></rect>")
        p.append(_t(x + 3, y + 11.8, f"{k + 1}", 8, RED if on else "#4A4560", "start", 700))
        p.append(_t(x + 15, y + 11.8, CF_SHORT[k], 7.6, "#FFFFFF" if on else "#4A4560", "start", 600 if on else 400))
    p.append("</svg>")
    return "".join(p)


def chips_html(i: dict) -> str:
    out = []
    for group, text, col in chips(i):
        fg = text_on(col)
        out.append(f"<span class='pc' style='background:{col};color:{fg}' title='{e(group)}'><i>{e(group)}</i> {e(text)}</span>")
    return "<div class='pchips'>" + "".join(out) + "</div>"


def chips_md(i: dict) -> str:
    return " ".join(f"`{g}: {t}`" for g, t, _c in chips(i))


def meters_md(a: Assessment) -> list[str]:
    """D1-D10 as text meters for Markdown, e.g. D3 Reversibility ■■■■ 3 (override)."""
    rows = []
    for d in a.dimensions:
        bar = "■" * (d["score"] + 1) + "□" * (3 - d["score"])
        ov = "**override at 3**" if d.get("override_hit") else ("override dimension" if d["override"] else "")
        src = "" if d["source"] == "derived" else " (from intake)"
        rows.append(f"| {D.md_badge(d['code'])} {d['name']} | {bar} {d['score']}{src} | {ov} | {d['anchor']}" +
                    (" †" if d["anchor_source"] != "site" else "") + " |")
    out = ["| Dimension | Score (0-3) | Override | Anchor for this score |", "|---|---|---|---|"] + rows
    if any(d["anchor_source"] != "site" for d in a.dimensions):
        out += ["", "_† interpolated anchor (see How this is scored)._"]
    return out


def jurisdiction_names(i: dict) -> str:
    return ", ".join(JURISDICTIONS.get(x, x) for x in i["jurisdictions"])


_ = (ACTIONS, CONNECTIONS)  # re-exported for callers that want full labels
