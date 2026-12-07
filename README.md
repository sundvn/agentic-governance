# agentic-governance

> **Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence,
> certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not
> stored or retained by this utility; users remain responsible for their own compliance decisions.
> Full text: [POLICY_NOTICE.md](POLICY_NOTICE.md).

Visual two-page governance reports for agentic AI use cases, built on the governance controls in
`GovernanceControlsPage.tsx` (10 governance control families GC-1 to GC-10 aligned to NASSCOM TRUSTABLE,
linked to the 18 failure categories and the CF-1 to CF-14 technical controls).

Describe a use case, confirm a short intake form, and get a two-page A4 report (PDF, printable HTML, Markdown, JSON).

**Page 1 (context and risk):**

- a **context profile** under a quarter page: what drives the tier (segmented bar), level meters for autonomy, reversibility,
  tools and actions, data sensitivity, users affected, sector and external/DPI connections, and chips for agent type,
  role, third-party model, tools, connections and jurisdictions;
- the **tier** and why; **TRUSTABLE highlights** with a one-line reflection each (neutral panel); **top failures and risks**
  with the category question and example failure types (shaded orange-red panel); who approves, owns, reports and audits;
  regulatory hooks (India first); **role obligations**; red flags and the stop condition.

**Page 2 (controls and method):** **governance controls (GC)** (violet panel) and **technical controls (CF)** (magenta
panel) in the same format (ID badge, bold name, description, evidence or what is expected at your tier); the
**How this is scored** note; the full policy notice. Pages are numbered "Page 1 of 2" / "Page 2 of 2".

**Fit to the use case (0.4.0).** People-facing controls (GC-9.1 to GC-9.4) and the TRUSTABLE "Transparent" line about
telling people they face an agent apply only when people outside the team are affected (external users or citizens,
decisions about people, public services, or outbound messages); an internal coding or SRE agent no longer gets them.
"Also applies" shows the 8 controls that best match the top risks; the full list is in the JSON export. Technical
control families are marked **elevated for this use case** (with the reason) or **baseline at this tier**, elevated
first. When no curated guide is a close match (similarity below 0.5), the report says so instead of naming a misleading
one. With the EU in scope, Annex III areas the intake establishes (employment 4(a)/(b), credit scoring 5(b), public
benefits 5(a)) are stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and health pricing only)
stays conditional. India sector regulators are added by sector (RBI and SEBI for BFSI, IRDAI, ICMR for health, NCIIPC).

**How it is scored:** seven factors (autonomy, tools and actions, data sensitivity, sector, users affected, external/DPI,
reversibility) score 0-18; 0-4 is Tier 1, 5-8 Tier 2, 9-12 Tier 3 and 13-18 Tier 4. Minimum tiers then apply (e.g. decisions
about people or DPI: Tier 3+; open / ambient agents: Tier 3+). Full method: [SCORING.md](SCORING.md), also printed on page 2.

**Agent type and role change the result.** The four agent types (coding; engineered, built with code and agentic AI
frameworks; platform, created via the UI of an AI platform; open / ambient autonomous agents such as Hermes or OpenClaw)
shift the risk emphasis, the technical and governance controls and, for open / ambient agents, the tier floor (Tier 3+).
The role (provider, deployer or both, following the EU AI Act Art. 3(3)/3(4) split) sets the obligations, extra controls
and the EU hooks (Art. 26 deployer duties vs Art. 16/43 provider duties).

**The result is deterministic.** A rules engine sets the tier, controls, owners, cadence and hooks.
An LLM is optional and does only two things: (1) drafts the intake from your free text, which you
confirm or edit, and (2) writes a short summary around the result. It cannot change the tier or the controls.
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
  log prompts, responses or reports, use no caches or databases, and write files only where you ask (`--out`, downloads).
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
agentic-gov assess --file my_usecase.txt --provider ollama --narrative

# a local OpenAI-compatible server (vLLM / LM Studio) stays confidential
OPENAI_BASE_URL=http://localhost:8000/v1 AG_MODEL=my-model agentic-gov assess --file my_usecase.txt --provider openai

# hosted API: you must opt out of confidential mode explicitly
agentic-gov assess --file my_usecase.txt --provider anthropic --allow-remote --redact --redact-terms "Client X"

# Claude on your Claude Pro / Max / Team subscription, no API key (remote, so --allow-remote is required)
claude auth login                   # once
agentic-gov assess --file my_usecase.txt --provider claude-code --allow-remote --narrative --yes --format all --out report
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
free text ──(optional LLM or offline keywords)──> draft Intake ──(you confirm/edit)──> rules engine ──> Assessment ──> Markdown / HTML
                                                                                                   └──(optional LLM)──> summary (guarded)
```

- `agentic_governance/intake.py`: the intake schema (agent type, role, autonomy, tools/actions, data sensitivity, sector,
  users affected, external/DPI connections, reversibility, vendor model, jurisdictions).
- `agentic_governance/rules.py`: scoring over seven factors (0–18) gives Tier 1–4, with floors, e.g. decisions about
  people or DPI connections are at least Tier 3; autonomous action in critical infrastructure is Tier 4. Then it ranks
  failure categories, selects governance controls (tier plus conditions such as vendors, personal data, DPI, EU high-risk),
  picks the must-have steps, maps CF controls, owners, cadence, regulatory hooks, red flags and the stop condition.
  Weights and thresholds sit at the top of the file so a fork can recalibrate them.
- `agentic_governance/context.py`: agent-type profiles (risk emphasis, CF and GC pins, tier floors, red flags), provider /
  deployer obligations and framing, and the TRUSTABLE highlights with one-line reflections.
- `agentic_governance/visual.py`, `report.py`, `pdf.py`: the visual language (palette violet #7B61FF, orange-red #E34A2C,
  magenta #C04BD6, ink #121214, grey #D0CCDA on #E8E6F0), inline SVG for HTML / Streamlit, and the fpdf2 PDF renderer,
  each laid out as exactly two A4 pages.
- `agentic_governance/scoring.py`: the "How this is scored" note, built from the engine's own weights and cut-offs (SCORING.md, page 2, playground).
- `agentic_governance/policy.py`: the policy notice used in the README, playground, CLI and every report footer.
- `agentic_governance/llm/narrative.py`: the summary gets only the result's facts, and `guard_narrative` removes any
  sentence that names a different tier or a control that is not in the result.
- `--use-case ID` / the playground's reference guide uses the curated steps from that guide; the tier still comes from the engine
  and the report warns if your intake scores differently.

## Single source of data

`web/GovernanceControlsPage.tsx` is the source of truth. Its data constants are JSON literals, exported by

```bash
python scripts/sync_from_tsx.py          # writes agentic_governance/data/*.json
python scripts/sync_from_tsx.py --check  # CI: fails if the JSON is out of date
```

Files: `failure_categories.json` (18), `families.json` (10 families, 40 controls), `cf_families.json` (CF-1..14),
`tiers.json`, `trustable.json`, `use_cases.json` (10 guides, each with an `intake` preset), `sources.json`, `reg_meta.json`,
`owners.json`, `narrative.json`, `manifest.json` (TSX hash). A test checks that every reference guide's intake gets
the same tier from the engine as the guide states.

`tests/fixtures/cases/` holds the six end-to-end test cases from the hybrid-engine brief (free text plus a reviewed
intake each). Tests check closest-guide matching, people-facing control fit and EU Annex III hooks on them; their tiers
are not asserted until the D1–D10 rescoring lands.

## Layout

```
agentic_governance/   core: data, intake, rules, context, visual, report, pdf, policy, redact, cli; llm/ providers, extract, narrative
app.py                entry point for `streamlit run app.py`
Dockerfile            optional local container for the playground
.github/workflows/    ci.yml (tests + data check)
scripts/              sync_from_tsx.py
data (in package)     agentic_governance/data/*.json, synced from the TSX
playground/app.py     Streamlit playground
examples/             sample text, intake JSON, custom provider, output/ sample reports
tests/                offline pytest suite
web/                  GovernanceControlsPage.tsx (source of truth)
```

## Status and licence

Working draft for consultation. See the policy notice above: guidance only, not legal advice or compliance evidence.
Check the regulatory hooks against the current texts.
Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
This repository is shared as knowledge, for the convenience of industry to use, adapt and build upon.
It is not a product, a service, a certification scheme, legal advice or compliance evidence,
and it implies no endorsement, warranty or obligation.
