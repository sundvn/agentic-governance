"""Streamlit playground: describe a use case, confirm the intake, get a visual governance two-page report.

Run:  streamlit run playground/app.py      (or: streamlit run app.py from the repo root)
Nothing is stored: inputs live only in this browser session's memory; the app writes no files and keeps no logs.
Usage statistics are disabled in .streamlit/config.toml. Confidential mode allows local LLM endpoints only.
Hosted deployments (AG_HOSTED=1, set in the Dockerfile) offer only the offline provider unless AG_ALLOW_LLM=1.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from agentic_governance import data as D  # noqa: E402
from agentic_governance import policy  # noqa: E402
from agentic_governance.intake import (ACTIONS, AGENT_TYPES, AUTONOMY, CONNECTIONS, DATA_SENSITIVITY,  # noqa: E402
                                       DOMAINS, INTERACTION, JURISDICTIONS, MONEY_ACTIONS, REVERSIBILITY, ROLES,
                                       SECTORS, USERS, Intake, normalize_actions)
from agentic_governance.llm import PROVIDERS, ProviderError, draft_intake, get_provider, write_narrative  # noqa: E402
from agentic_governance.llm.providers import ProviderConfig  # noqa: E402
from agentic_governance.redact import redact  # noqa: E402
from agentic_governance.report import to_html, to_json, to_markdown  # noqa: E402
from agentic_governance.rules import assess  # noqa: E402
from agentic_governance.visual import chips_html, profile_svg  # noqa: E402

HOSTED = os.getenv("AG_HOSTED", "0") == "1"
ALLOW_LLM = (not HOSTED) or os.getenv("AG_ALLOW_LLM", "0") == "1"

st.set_page_config(page_title="Agentic AI governance report", layout="wide")
st.markdown("""<style>
.block-container{padding-top:1.4rem}
h1,h2,h3{letter-spacing:-.01em}
.agbanner{background:#E8E6F0;border-left:5px solid #7B61FF;padding:10px 14px;font-size:.88rem;color:#121214;margin-bottom:8px}
.agbanner b{color:#121214}
.pchips .pc{display:inline-block;font-size:12px;padding:2px 8px;margin:3px 4px 0 0;font-weight:600}
.pchips .pc i{font-style:normal;font-weight:400;opacity:.75}
</style>""", unsafe_allow_html=True)
st.title("Agentic AI governance report")
st.markdown(f"<div class='agbanner'><b>{policy.TITLE}.</b> {policy.SHORT}</div>", unsafe_allow_html=True)
with st.expander("Read the full policy notice"):
    st.markdown(policy.as_markdown())
with st.expander("How this is scored"):
    from agentic_governance import scoring as _SC
    st.markdown(_SC.as_markdown())

with st.sidebar:
    st.header("LLM provider (optional)")
    providers = PROVIDERS if ALLOW_LLM else ["none"]
    prov_name = st.selectbox("Provider", providers, index=providers.index("none"),
                             help="'none' works fully offline with keyword extraction. The rules engine never needs an LLM.")
    base_cfg = ProviderConfig.from_env(prov_name) if prov_name != "none" else ProviderConfig(name="none")
    model = st.text_input("Model", value=base_cfg.model, disabled=prov_name == "none")
    base_url = st.text_input("Base URL", value=base_cfg.base_url, disabled=prov_name == "none")
    confidential = st.toggle("Confidential mode (local endpoints only)", value=True)
    use_redact = st.toggle("Redact identifiers before sending", value=not confidential)
    terms = st.text_input("Extra terms to redact (comma-separated)", value="")
    if HOSTED and not ALLOW_LLM:
        st.caption("This hosted copy runs offline only. Fork it or run it locally to connect your own LLM.")
    else:
        st.caption("API keys are read from environment variables (OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY). "
                   "If you turn confidential mode off, text goes to that provider under its terms.")
    st.divider()
    guide_pick = st.selectbox("Start from a reference use case", ["(none)"] + [u["id"] for u in D.use_cases()],
                              format_func=lambda x: x if x == "(none)" else D.use_case(x)["name"])

term_list = [t for t in terms.split(",") if t.strip()]


def provider():
    cfg = ProviderConfig(name=prov_name, model=model, base_url=base_url, api_key=base_cfg.api_key, confidential=confidential)
    return get_provider(cfg)


if "intake" not in st.session_state:
    st.session_state.intake = Intake().to_dict()
if guide_pick != "(none)" and st.session_state.get("guide_loaded") != guide_pick:
    g = D.use_case(guide_pick)
    st.session_state.intake = {**Intake().to_dict(), **g["intake"], "name": g["name"], "description": g["oneLine"]}
    st.session_state.guide_loaded = guide_pick

st.subheader("1. Describe the use case")
text = st.text_area("What will the agent do, for whom, with which systems and data? Who builds it and who uses it?", height=130,
                    placeholder="e.g. We built an agent with LangGraph that reads supplier invoices, matches them to POs and schedules "
                                "payments under ₹5 lakh without approval, for our own finance team...")
if use_redact and text:
    with st.expander("Text that would be sent to the LLM (after redaction)"):
        st.code(redact(text, term_list)[0])
if st.button("Draft intake from text", disabled=not text):
    try:
        p = provider() if prov_name != "none" else None
        intake, info = draft_intake(text, p if (p and p.available) else None, term_list, use_redact)
        st.session_state.intake = intake.to_dict()
        st.success(f"Drafted with {info['method']}. Please check every field below, especially agent type and role.")
    except ProviderError as e:
        st.error(str(e))

st.subheader("2. Confirm or edit the intake")
cur = {**Intake().to_dict(), **st.session_state.intake}
cur["actions"] = normalize_actions(cur.get("actions") or [])
r1, r2 = st.columns(2)
with r1:
    agent_type = st.radio("Agent type", list(AGENT_TYPES), index=list(AGENT_TYPES).index(cur["agent_type"]), format_func=AGENT_TYPES.get)
with r2:
    role = st.radio("Your role", list(ROLES), index=list(ROLES).index(cur["role"]), format_func=ROLES.get,
                    help="Provider and deployer follow the EU AI Act split (Art. 3(3) and 3(4)); 'both' carries both sets of duties.")
c1, c2, c3 = st.columns(3)
with c1:
    name = st.text_input("Name", cur.get("name", ""))
    autonomy = st.selectbox("Autonomy", list(AUTONOMY), index=list(AUTONOMY).index(cur["autonomy"]), format_func=AUTONOMY.get)
    reversibility = st.selectbox("Reversibility", list(REVERSIBILITY), index=list(REVERSIBILITY).index(cur["reversibility"]), format_func=REVERSIBILITY.get)
with c2:
    actions = st.multiselect("Tools / actions", list(ACTIONS), default=cur["actions"], format_func=ACTIONS.get)
    data_s = st.selectbox("Data sensitivity", list(DATA_SENSITIVITY), index=list(DATA_SENSITIVITY).index(cur["data_sensitivity"]), format_func=DATA_SENSITIVITY.get)
    sector = st.selectbox("Sector", list(SECTORS), index=list(SECTORS).index(cur["sector"]), format_func=SECTORS.get)
with c3:
    users = st.selectbox("Users affected", list(USERS), index=list(USERS).index(cur["users_affected"]), format_func=USERS.get)
    conns = st.multiselect("External / DPI connections", list(CONNECTIONS), default=cur["external_connections"], format_func=CONNECTIONS.get)
    vendor = st.checkbox("Third-party model or agent platform", value=cur["vendor_model"])
    juris = st.multiselect("Jurisdictions", list(JURISDICTIONS), default=cur["jurisdictions"], format_func=JURISDICTIONS.get)
k1, k2 = st.columns(2)
with k1:
    dom_opts = [""] + list(DOMAINS)
    domain = st.selectbox("Business domain / function (empty = inferred from the text)", dom_opts,
                          index=dom_opts.index(cur.get("domain") or ""), format_func=lambda k: DOMAINS.get(k, "(infer)"))
    critical = st.checkbox("Operates a critical function (controls or materially affects an essential service)",
                           value=bool(cur.get("operates_critical_function")),
                           help="Not for a customer-care or back-office agent of a telco or utility.")
with k2:
    limits = dict(cur.get("money_limits") or {})
    for act in [x for x in MONEY_ACTIONS if x in actions]:
        lim = limits.get(act) or {}
        v = st.number_input(f"Limit for {ACTIONS[act].split(':')[0].lower()} (0 = not stated)", min_value=0.0,
                            value=float(lim.get("limit") or 0.0), key=f"lim_{act}")
        cur_code = st.text_input(f"Currency ({act})", lim.get("currency", "INR"), key=f"cur_{act}")
        per = st.text_input(f"Per ({act}, e.g. PO, day, claim)", lim.get("per", ""), key=f"per_{act}")
        limits[act] = {"limit": v, "currency": cur_code.upper()[:3] or "USD", **({"per": per} if per else {})} if v else None
    limits = {k: v for k, v in limits.items() if v and k in actions}
description = st.text_input("One-line description", cur.get("description", "")[:300])
inter = st.multiselect("Interaction setting (empty = derived)", list(INTERACTION), default=cur.get("interaction_setting") or [],
                       format_func=INTERACTION.get)
if cur.get("dimensions"):
    st.caption("D1-D10 scores proposed in the draft (with evidence quotes; they replace the derived scores): "
               + ", ".join(f"{k} {v}" for k, v in cur["dimensions"].items()))
assump_txt = st.text_area("Assumptions to confirm (one per line; inferred by the LLM, not stated in your text)",
                          "\n".join(cur.get("assumptions") or []), height=70)
use_guide = st.checkbox("Use the reference use case's curated steps", value=False, disabled=guide_pick == "(none)")
want_ctx = st.toggle("Contextual text by the LLM (within fixed controls; tier and controls do not change)",
                     value=prov_name != "none", disabled=prov_name == "none")
want_narr = st.checkbox("Add an LLM-written summary", value=False, disabled=prov_name == "none" or want_ctx,
                        help="The contextual-text call already writes the summary.")

st.subheader("3. Generate")
ack = st.checkbox(policy.ACK, value=False, key="ack")
if st.button("Generate report", type="primary", disabled=not ack):
    try:
        intake = Intake(name=name, description=description, agent_type=agent_type, role=role, autonomy=autonomy,
                        actions=actions or ["read_only"], data_sensitivity=data_s, sector=sector, users_affected=users,
                        external_connections=conns, reversibility=reversibility, vendor_model=vendor,
                        jurisdictions=juris or ["IN"],
                        assumptions=[x.strip() for x in assump_txt.splitlines() if x.strip()],
                        source_text=cur.get("source_text", "") or text, interaction_setting=inter,
                        dimensions=cur.get("dimensions") or {}, dimension_rationale=cur.get("dimension_rationale") or {},
                        dimension_evidence=cur.get("dimension_evidence") or {}, capabilities=cur.get("capabilities") or [],
                        domain=domain, operates_critical_function=critical, money_limits=limits,
                        ambient_signals=cur.get("ambient_signals") or [],
                        agent_type_reason=cur.get("agent_type_reason") or "").validate()
        st.session_state.intake = intake.to_dict()
        result = assess(intake, guide_id=guide_pick if (use_guide and guide_pick != "(none)") else None)
        narrative = None
        if want_ctx and prov_name != "none":
            from agentic_governance.llm.contextualise import contextualise
            try:
                result = contextualise(result, provider(), use_redact, term_list)
                st.caption(result.contextual.get("label", "") + ". LLM text may vary between runs; tier and controls do not. "
                           f"Validator interventions: {len(result.llm_audit.get('validator_actions', []))}.")
            except ProviderError as e:
                st.warning(f"Contextual text skipped: {e}")
        if want_narr and not want_ctx:
            try:
                narrative = write_narrative(result, provider(), use_redact, term_list)
            except ProviderError as e:
                st.warning(f"Summary skipped: {e}")
        md, ht = to_markdown(result, narrative), to_html(result, narrative)
        st.markdown(f"**Tier {result.tier}: {result.tier_name}** · {AGENT_TYPES[intake.agent_type]} · {ROLES[intake.role].split(':')[0]}")
        if result.tier_line:
            st.markdown(f"> {result.tier_line}")
        st.markdown(profile_svg(result) + chips_html(result.intake), unsafe_allow_html=True)
        slug = "".join(ch if ch.isalnum() else "-" for ch in name.lower()).strip("-") or "use-case"
        d1, d2, d3, d4 = st.columns(4)
        try:
            from agentic_governance.pdf import to_pdf
            d1.download_button("Download PDF (2 pages)", to_pdf(result, narrative), file_name=f"{slug}-governance.pdf", mime="application/pdf")
        except ImportError:
            d1.caption("PDF needs fpdf2: pip install fpdf2")
        d2.download_button("Download HTML (printable)", ht, file_name=f"{slug}-governance.html", mime="text/html")
        d3.download_button("Download Markdown", md, file_name=f"{slug}-governance.md")
        d4.download_button("Download JSON (full)", to_json(result, narrative), file_name=f"{slug}-assessment.json")
        tab1, tab2 = st.tabs(["Visual report (2 pages)", "Full text report"])
        with tab1:
            components.html(to_html(result, narrative, print_button=False), height=2420, scrolling=True)
        with tab2:
            st.markdown(md)
    except Exception as e:  # noqa: BLE001
        st.error(str(e))

st.caption(f"{policy.SHORT}")
