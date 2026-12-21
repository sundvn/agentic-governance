# agentic-governance

> **Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence,
> certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not
> stored or retained by this utility; users remain responsible for their own compliance decisions.
> Full text: [POLICY_NOTICE.md](POLICY_NOTICE.md).

Visual two-page governance reports for agentic AI use cases, built on the NASSCOM framework's **two control sets, used
together**: the **40 governance controls** (GC-1 to GC-10, aligned to TRUSTABLE) and the **66 granular technical
controls** (CF-1.1 to CF-14.x, grouped under the 14 CF families), linked to the 18 failure categories and tiered with the
10 contextual risk dimensions **D1-D10**. **The LLM proposes, the rules decide** (0.6.0).

Describe a use case, confirm a short intake form, and get a two-page A4 report (PDF, printable HTML, Markdown, JSON).

**Page 1 (tier, context and risk):**

- the **tier badge** and a one-line reason from the **binding** dimension or rule (e.g. "Tier 4 because D2 impact, D3
  reversibility and D10 consequences all = 3");
- the **D1-D10 profile**: the 0-30 sum on the tier bands and ten 0-3 meters, with the override dimensions marked;
- **tier levers**: which one-level change to one dimension would move the tier (computed by re-running the rules);
- the **interaction setting** (agent-to-agent / -business / -consumer) with the exposure and safeguards for that setting;
- **TRUSTABLE highlights**; **top failures and risks**, each with one matching incident from the 78-incident register and
  its evidence grade; who **approves, owns and reports** (with the LLM's suggested owner role and KPIs when an LLM is used);
  regulatory hooks (India first); red flags and the stop condition.

**Page 2 (controls and method):** **governance controls (GC)** (violet; contextual text when an LLM is used, otherwise the
canonical step) and "suggested by analysis" additions; **technical controls (CF)** (magenta; elevated families first, with
what is expected at your tier and the **granular controls** under each family); **role obligations**; a **RACI excerpt**
with the lifecycle actors relevant to the agent type; the **How this is scored** note; the full policy notice. F / D / GC /
CF badges link to the matching section of https://governing-agentic-ai.ai.studio/ in the HTML and the PDF.

**Fit to the use case.** People-facing controls (GC-9.1 to GC-9.4) and the TRUSTABLE "Transparent" line about
telling people they face an agent apply only when people outside the team are affected (external users or citizens,
decisions about people, public services, or outbound messages); an internal coding or SRE agent no longer gets them.
"Also applies" shows the 8 controls that best match the top risks; the full list is in the JSON export. Technical
control families are marked **elevated for this use case** (with the reason) or **baseline at this tier**, elevated
first. When no curated guide is a close match (similarity below 0.65, or a guide from a different business domain), the
report says so and links to the site's agent-type chapter instead of naming a misleading one. With the EU in scope, Annex III areas the intake establishes (employment 4(a)/(b), credit scoring 5(b), public
benefits 5(a)) are stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and health pricing only)
stays conditional. India sector regulators are added by sector (RBI and SEBI for BFSI, IRDAI, ICMR for health, NCIIPC); hooks are
filtered by jurisdiction (no MAS or HKMA hook unless Singapore or Hong Kong is in scope).

**How it is scored (0.6.0):** the site's tier calculator. Each of D1-D10 (autonomy, impact, reversibility, scale, users,
data, tools, environment, sector, consequences) scores 0-3, derived from the intake (or given explicitly in
`intake.dimensions`); the sum (0-30) gives 0-7 Tier 1, 8-15 Tier 2, 16-23 Tier 3, 24-30 Tier 4. Any override dimension
(D2, D3, D5, D6, D7, D9, D10) at exactly 3 sets at least Tier 3, and D2, D3 and D10 all at 3 set Tier 4 (the calculator's
"multiple critical overrides" clause). The engine's minimum tiers then apply (e.g. decisions about people or DPI: Tier 3+;
open / ambient agents: Tier 3+). The 10 curated guides and the 6 brief cases all reach their expected tiers (a test
checks this). Full method: [SCORING.md](SCORING.md); a compact note is printed on page 2. Per-capability tiering
(`intake.capabilities`, tier each capability and take the highest) is behind a flag: `--per-capability` or `AG_PER_CAPABILITY=1`.

**Round 2 (0.6.0).**

- **Money is split** into `commits_spend`, `issues_credit_refund` and `moves_money`, each with an optional
  `money_limits` entry (`{limit, currency, per}`). D5 and D10 scale with the band: under USD 1k, under 25k, 25k or more
  (no limit stated counts as the middle band). The bands can be set with `AG_MONEY_BANDS="1000,25000"`; the FX table
  is approximate and for banding only. The legacy `payments` action is read as `moves_money`. Committing spend in
  negotiation with other agents, without per-action approval, sets D3 = 3.
- **Sectors.** The new sectors are telecom, energy and utilities, and pharma and life sciences (D9 3), education (2), and
  manufacturing and retail (1). The T4 critical-infrastructure floor now needs the explicit flag
  `operates_critical_function` (an essential service) plus acting autonomy. A telecom customer-care bot is no longer
  treated as critical infrastructure.
- **Agent type.** Open / ambient is tested first: a name such as OpenClaw or Hermes, or two or more ambient signals
  including always-on or marketplace skills. The reason is recorded in `agent_type_reason`.
- **Guides.** A business-domain field has weight 0.35. A guide from another domain scores 0, and the threshold is 0.65.
  `--guide-pick` asks the LLM to choose among the rules' top 3 candidates or "none". The rules stay authoritative, and
  the pick is recorded in the audit.
- **Risks and incidents.** Case-specific triggers weigh at least as much as the agent-type prior. Incidents are
  matched by agent type and sector (`data/incident_tags.json`, keyword-derived by `scripts/tag_incidents.py`). An
  incident is omitted when its match is below 0.5, and uncertain tags are marked.
- **Assumptions.** At most 5 assumptions of 200 characters each, written as "field = value: reason".
- **Links.** Every F, D, GC, CF, SCALES and TRUSTABLE badge links to its site route, in the HTML and the Markdown.

**Agent type and role change the result.** The four agent types (coding; engineered, built with code and agentic AI
frameworks; platform, created via the UI of an AI platform; open / ambient autonomous agents such as Hermes or OpenClaw)
shift the risk emphasis, the technical and governance controls and, for open / ambient agents, the tier floor (Tier 3+).
The role (provider, deployer or both, following the EU AI Act Art. 3(3)/3(4) split) sets the obligations, extra controls
and the EU hooks (Art. 26 deployer duties vs Art. 16/43 provider duties).

**The LLM proposes, the rules decide.** A rules engine sets the tier, controls, owners, cadence and hooks.
An LLM is optional and does only two things: (1) drafts the intake from your free text (it may propose D1-D10 scores, but a
score of 2 or 3 needs a verbatim quote from your text or it is discarded), which you confirm or edit, and (2) in one
**contextualisation** call, writes text for the selected controls for your use case, a suggested owner role, KPIs,
red flags, assumptions and the summary. A validator (`validate_contextual`) then drops unknown or unselected ids, puts
accepted additions under "suggested by analysis" (never must-haves), refuses drops of mandatory controls (GC-2.1, GC-2.3,
GC-5.2, GC-6.3 at Tier 4, the conditional controls, CF-1, CF-10 and the every-agent-minimum granular controls), keeps any
other proposed drop listed as "flagged for reviewer", runs `guard_narrative` over every free-text field, enforces length
budgets (contextual text 220, why-here 120, 4 KPIs, 5 red flags; cut at a sentence boundary) and falls back to the canonical
statement on any failure. Reports label it "Contextual text written by an LLM within fixed controls"; HTML keeps the
canonical statement in a collapsed line, Markdown in an appendix, the PDF in the JSON only. It is on by default when a
provider is available (`--no-contextualise` to turn it off; a toggle in the playground).
The drafting prompt scores from the evidence in your text; anything the LLM infers goes into **Assumptions to confirm**
(shown on the report), never into the description. Your original text is kept verbatim in `intake.source_text`, which
appears only in the JSON export (`--format json`), not in the Markdown, HTML or PDF.

## Quickstart (offline, no LLM)

```bash
git clone <your fork> && cd agentic-governance-py
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev,pdf]"        # core has no dependencies; pdf adds fpdf2
agentic-gov list                    # the 10 reference use cases
agentic-gov guide procurement-ap    # a curated reference report
agentic-gov assess --file examples/procurement_usecase.txt --provider none --yes --format both --out report
agentic-gov assess --intake examples/citizen_dpi_intake.json --format all --out citizen   # md + html + pdf
agentic-gov assess --use-case citizen-dpi --agent-type open --role provider --format pdf --out what-if
agentic-gov assess --use-case coding-agent --format json   # full JSON export (all controls, canonical statements)
agentic-gov notice                  # the policy notice
pytest -q                           # all tests run offline
```

If `agentic-gov` is not found after installing (on Windows, pip can put the script in a folder that is not on `PATH`),
use `python -m agentic_governance.cli ...` (or `python -m agentic_governance ...`) with the same arguments.

Playground:

```bash
pip install -e ".[playground,pdf]"
streamlit run app.py                # opens on http://localhost:8501 (same as playground/app.py)
```

The playground shows the policy notice, a text box, agent-type and role pickers, an editable intake form, a provider
picker, a confidential-mode switch and redaction options. You tick an acknowledgement before "Generate report";
the result shows the visual two-page report with PDF / HTML / Markdown / JSON downloads. Optional local container: `docker build -t agentic-gov . && docker run -p 8501:8501 agentic-gov`.

## Confidential mode: what leaves your machine

- **Local-only by default.** With `AG_CONFIDENTIAL=1` (the default) the library refuses any LLM endpoint
  that is not on this machine (`localhost`, `127.0.0.1`, `::1`). Use [Ollama](https://ollama.com) or another local server.
- **Provider `none` sends nothing anywhere.** Intake drafting falls back to offline keyword rules; the report is the same.
- **Redaction.** `--redact` (or the playground switch) removes emails, phone numbers, Aadhaar-like and card-like numbers,
  PAN, IP addresses and URLs, plus any names you list (`--redact-terms "Acme,Project Falcon"`), before text is sent.
  Regex redaction is best effort: the playground shows the exact text that would be sent.
- **No storage, logging or telemetry.** The library and playground keep inputs in memory for the session only; they do not
  log prompts, responses or reports, use no databases, and write files only where you ask (`--out`, downloads). The only
  cache is **opt-in and off by default**: `--cache DIR` (or `AG_LLM_CACHE=DIR`) stores the LLM's contextual-text response on
  your disk under `sha256(intake + catalogue hash + model + prompt version)`, so a re-run gives the same text. Without it the
  report says "LLM text may vary between runs; tier and controls do not."
- **Audit record.** When an LLM is used, the JSON export carries `audit_record`: provider, model, prompt version, data
  sha256, the validated LLM JSON, every validator action and a UTC timestamp.
  Streamlit usage statistics are disabled in `.streamlit/config.toml`. Tests check that generating a report writes nothing.
- **Hosted deployments** set `AG_HOSTED=1`, which limits the provider to `none` (offline) unless the
  operator sets `AG_ALLOW_LLM=1`. Nothing entered is persisted.
- If you turn confidential mode off to use a hosted API, your text goes to that provider under its terms.

## Fork and connect your LLM

Configuration is through environment variables (see `.env.example`); no keys live in the repo.

| Provider | `--provider` | Settings |
|---|---|---|
| None (offline) | `none` | nothing |
| Ollama / local (default) | `ollama` | `OLLAMA_HOST` (default `http://localhost:11434`), `AG_MODEL` (e.g. `llama3.1`, `qwen2.5`) |
| Any OpenAI-compatible server | `openai` | `OPENAI_BASE_URL` (OpenAI, vLLM, LM Studio, OpenRouter, Groq, Together, internal gateways), `OPENAI_API_KEY`, `AG_MODEL` |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY`, `AG_MODEL` |
| Google Gemini | `gemini` | `GEMINI_API_KEY` (or `GOOGLE_API_KEY`), `AG_MODEL` |
| Claude through a Claude subscription (headless Claude Code) | `claude-code` | Claude Code CLI signed in once with `claude auth login`; optional `CLAUDE_CLI` (path), `AG_MODEL` (default `sonnet`) |

```bash
# local, confidential
ollama pull llama3.1
agentic-gov assess --file my_usecase.txt --provider ollama          # contextual text on by default with a provider

# a local OpenAI-compatible server (vLLM / LM Studio) stays confidential
OPENAI_BASE_URL=http://localhost:8000/v1 AG_MODEL=my-model agentic-gov assess --file my_usecase.txt --provider openai

# hosted API: you must opt out of confidential mode explicitly
agentic-gov assess --file my_usecase.txt --provider anthropic --allow-remote --redact --redact-terms "Client X"

# Claude on your Claude Pro / Max / Team subscription, no API key (remote, so --allow-remote is required)
claude auth login                   # once
agentic-gov assess --file my_usecase.txt --provider claude-code --allow-remote --yes --format all --out report --cache .agcache
```

**claude-code provider.** It runs `claude -p --output-format json --tools "" --strict-mcp-config --setting-sources ""
--no-session-persistence` with your prompt on stdin, in an empty temporary folder, so no tools run and no session is
saved; usage counts against the signed-in Claude subscription. The CLI is found via `$CLAUDE_CLI`, then `claude` on
`PATH`, then the copy bundled with the Claude desktop app (`%LOCALAPPDATA%/Claude-Data/.../claude.exe`, newest), then
`~/.local/bin/claude`. Variables inherited from a parent Claude Code session (`CLAUDE_CODE_*`, `CLAUDECODE`,
`ANTHROPIC_BASE_URL`, `CLAUDE_AGENT_SDK_VERSION`) are removed from the child's environment, so it uses its own login.
`claude -p` does not expose temperature: LLM text (intake draft, summary) can vary between runs; the tier and controls do not.

To add another provider, subclass `agentic_governance.llm.providers.Provider` and implement `_chat(system, user) -> str`
(see `examples/custom_provider.py`). The interface is the only thing a provider sees.

## How it works

```
free text ──(optional LLM or offline keywords)──> draft Intake ──(you confirm/edit)──> rules engine (D1-D10, floors, GC + CF selection)
   ──> Assessment ──(optional LLM: contextualise, one call)──> validate_contextual ──> Markdown / HTML / PDF / JSON (+ audit record)
```

- `agentic_governance/intake.py`: the intake schema (agent type, role, autonomy, tools/actions, data sensitivity, sector,
  users affected, external/DPI connections, reversibility, vendor model, jurisdictions).
- `agentic_governance/dimensions.py`: D1-D10 derivation from the intake, the site's tier formula (thresholds in
  `data/tier_formula.json`), overrides, the engine floors (each tied to the dimension it rests on), the binding rule,
  the levers and the interaction setting.
- `agentic_governance/rules.py`: ranks failure categories (each with one incident), selects governance controls (tier
  plus conditions such as vendors, personal data, DPI, EU high-risk), picks the must-have steps, maps CF families and the
  granular controls under them, owners, cadence, the RACI excerpt, regulatory hooks, red flags and the stop condition.
- `agentic_governance/context.py`: agent-type profiles (risk emphasis, CF and GC pins, tier floors, red flags), provider /
  deployer obligations and framing, and the TRUSTABLE highlights with one-line reflections.
- `agentic_governance/visual.py`, `report.py`, `pdf.py`: the visual language (palette violet #7B61FF, orange-red #E34A2C,
  magenta #C04BD6, ink #121214, grey #D0CCDA on #E8E6F0), inline SVG for HTML / Streamlit, and the fpdf2 PDF renderer,
  each laid out as exactly two A4 pages.
- `agentic_governance/scoring.py`: the "How this is scored" note, built from the engine's own weights and cut-offs (SCORING.md, page 2, playground).
- `agentic_governance/policy.py`: the policy notice used in the README, playground, CLI and every report footer.
- `agentic_governance/llm/contextualise.py`: the contextualisation prompt (`contextualise-2`; the model is told each budget minus 15%, one logged re-prompt shortens anything still over, then a sentence-boundary cut, never "…"), `validate_contextual`,
  the opt-in cache and the audit record. `llm/narrative.py`: `guard_narrative` removes any sentence that names a different
  tier or a GC / CF id that is not in the result (the separate `--narrative` call is kept for compatibility).
- `agentic_governance/llm/fixture_provider.py` and `scripts/eval_cases.py`: a recorded-response provider and the eval
  scorecard (tier vs expected, share of controls with non-generic contextual text, validator interventions, page count,
  optional LLM-as-judge rubric). `python scripts/eval_cases.py --fixtures --guides --judge` runs offline on the recorded
  responses in `tests/fixtures/llm/` (synthetic, written by `make_fixtures.py`, not live LLM output);
  `python scripts/eval_cases.py --provider claude-code --allow-remote --judge` runs it live.
- `--use-case ID` / the playground's reference guide uses the curated steps from that guide; the tier still comes from the engine
  and the report warns if your intake scores differently.

## Single source of data

`web/GovernanceControlsPage.tsx` is the source of truth. Its data constants are JSON literals, exported by

```bash
python scripts/sync_from_tsx.py          # writes agentic_governance/data/*.json
python scripts/sync_from_tsx.py --check  # CI: fails if the JSON is out of date
```

Files: `failure_categories.json` (18), `families.json` (10 families, 40 controls), `cf_families.json` (CF-1..14),
`cf_details.json` and `cf_controls.json` (the 66 granular technical controls, from `web/AgenticControlsPage.tsx`),
`dimensions.json` (D1-D10: the site's score-0 and score-3 anchors verbatim; the score-1 and score-2 anchors are marked
"interpolated (owner to confirm)"), `tier_formula.json`, `incidents.json` (the 78-incident register with failure
categories and evidence grades), `site_routes.json` (hash routes for deep links), `raci.json` (9 actors x 12 activities),
`interaction_settings.json`, `tiers.json`, `trustable.json`, `use_cases.json` (10 guides, each with an `intake` preset),
`sources.json`, `reg_meta.json`, `owners.json`, `narrative.json`, `manifest.json` (TSX hash). The framework data is
shared under the same Apache 2.0 licence as the code. A test checks that every reference guide's intake gets the same
tier from the engine as the guide states.

`tests/fixtures/cases/` holds the six end-to-end test cases from the hybrid-engine brief (free text plus a reviewed
intake each); tests assert their expected tiers (T3, T4, T3, T4, T2, T4). `tests/fixtures/usecases_v2/` holds the 13
round-2 cases (A1-A3 open / ambient, C1-C3 coding, E1-E3 engineered, P1-P4 platform), each with a reviewed intake whose
assumptions are flagged; `python scripts/compare.py --fixtures --md` prints the comparison table and the nine acceptance
checks offline (exit 1 if any fails).

## Skill: agentic code risk review

[`skills/agentic-code-risk-review/`](skills/agentic-code-risk-review/README.md) is a Markdown skill (SKILL.md style) that
coding tools (Claude Code, Cursor, Codex and similar), engineered agents and autonomous self-hosted agents (Hermes-style,
OpenClaw-style) can load to guide a developer on the risks and control considerations of an agentic AI system, based on
the code and the context that can be learnt from it. It uses the same framework: F1-F18, D1-D10 with the tier rules,
and both control sets (40 GC and 66 CF controls), linked to OWASP and other external sources recorded in this repository.
It does not work with platform agents or agents that operate as apps (for example Grok Bot, AutoClaw, Duet, Dots, Muse),
because those do not expose the codebase or agent code for inspection in the developer's own environment. It covers only
observable and plausible risks inferred from the code, not deployment, infrastructure, runtime behaviour or
human-in-the-loop (HITL) interaction risks. See the skill's README for installation and the full disclaimers.

## Layout

```
agentic_governance/   core: data, intake, dimensions, rules, context, visual, report, pdf, scoring, evaluation, policy, redact, cli;
                      llm/ providers, extract, contextualise, narrative, fixture_provider
app.py                entry point for `streamlit run app.py`
Dockerfile            optional local container for the playground
.github/workflows/    ci.yml (tests + data check)
scripts/              sync_from_tsx.py, eval_cases.py, compare.py, tag_incidents.py
data (in package)     agentic_governance/data/*.json, synced from the TSX
playground/app.py     Streamlit playground
examples/             sample text, intake JSON, custom provider, output/ sample reports
tests/                offline pytest suite
web/                  GovernanceControlsPage.tsx and AgenticControlsPage.tsx (source of truth)
```

## Status and licence

Working draft for consultation. See the policy notice above: guidance only, not legal advice or compliance evidence.
Check the regulatory hooks against the current texts.
Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
This repository is shared as knowledge, for the convenience of industry to use, adapt and build upon.
It is not a product, a service, a certification scheme, legal advice or compliance evidence,
and it implies no endorsement, warranty or obligation.
