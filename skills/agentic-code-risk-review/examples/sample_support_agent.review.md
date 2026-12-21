# Example review: sample support agent

This example shows the output of the agentic-code-risk-review skill on [sample_support_agent.py](sample_support_agent.py),
a small illustrative agent written for this purpose. It is not production code. The review below was prepared by hand
following SKILL.md, as a check that the template can be filled from code evidence. The tier comes from the repository's
scoring command, run on [sample_support_agent.tier-intake.json](sample_support_agent.tier-intake.json). A host agent's
output on the same file may differ.

---

# Agentic code risk review: sample_support_agent.py

> **Disclaimers**
>
> 1. This review covers only observable risks and plausible risks inferred from the code. It does not cover deployment, infrastructure, runtime behaviour, or human-in-the-loop (HITL) interaction risks.
> 2. If the context (purpose, users, data, domain, deployment) cannot be deciphered from the code, the outcomes are limited to the risks perceived from the code alone.
> 3. This skill runs on the same model as the host agent. This skill gives a contextual, LLM-based reading of the code and is not deterministic. The rules engine in this repository is a separate, deterministic tool. If the skill's proposed scores are passed to it, the tier follows fixed rules for those scores, but the scores themselves come from the LLM and may vary.
> 4. Outputs are governed by strict output instructions but are not deterministic because LLMs are used; consistency across runs is not confirmed.
> 5. This is provided as skills / .md files to make the review process better. It is not an assessment, audit, certification or legal advice, and not a substitute for a full risk assessment.
> 6. This skill does not work with platform agents or agents that operate as apps (for example Grok Bot, AutoClaw, Duet, Dots, Muse).

Tier method note: the tier in section 4 was produced by `agentic-gov assess`, the repository's rules engine, which is a
separate, deterministic tool. The tier follows its fixed rules for the proposed scores; the scores themselves were
proposed from the code and may vary.

## 1. Scope of what was read

- Repository / component: `skills/agentic-code-risk-review/examples/sample_support_agent.py` (single file)
- Files read: `sample_support_agent.py` (lines 1-72)
- Files not read or not readable: none in scope; no other files were provided
- Framework reference: Governing Agentic AI, https://governing-agentic-ai.ai.studio/

## 2. System context inferred from code

| Context item | What the code shows | Evidence (file:line) | Confidence |
|---|---|---|---|
| Purpose | Customer support agent for an online store: answers questions, looks up orders, issues refunds | sample_support_agent.py:15-18 | high |
| Users | Customers of the store, who type messages at a prompt | sample_support_agent.py:57, 72 | medium |
| Data | Order records including customer email and order total, read from a local SQLite database | sample_support_agent.py:12, 33-34 | medium |
| Domain or sector | Retail (online store) | sample_support_agent.py:16 | medium |
| Agent type | Engineered: a model with function tools in a loop written in code | sample_support_agent.py:20-29, 56-68 | high |
| Tools and actions | Order lookup (read), shell command execution, refund through a payments API, fetching a web page | sample_support_agent.py:20-29, 32-50 | high |
| External connections | Payments API and arbitrary URLs over HTTP; model API | sample_support_agent.py:42-44, 50, 59 | high |
| Autonomy | Tool calls are executed by the loop directly; no approval step in the code | sample_support_agent.py:58-68 | high |
| Deployment | Not decipherable from code | - | not decipherable from code |

Deployment is not decipherable from the code. The outcomes below are limited to the risks perceived from the code alone
for that item.

## 3. Findings

| # | Finding | Evidence (file:line) | Failure category | Dimension(s) | Label | Governance controls (GC) | Technical controls (CF) | External references |
|---|---|---|---|---|---|---|---|---|
| 1 | The agent can run any shell command. `run_shell` passes the model's `cmd` argument to `subprocess.run(..., shell=True)`, and no command allowlist is seen in the file. | sample_support_agent.py:23-24, 38-39 | F6 Tool driven failures/ risks | D7, D2 | Observable (seen in code) | GC-4.2 Authority-creep review; GC-1.2 Risk appetite in operational terms | CF-7.1 Tool and command allowlists; CF-5.1 Execution sandboxing | OWASP ASI02; OWASP LLM06:2025; MITRE ATLAS AML.M0028; OWASP ASI05; NIST AI RMF (GOVERN); ISO/IEC 42001 |
| 2 | Refunds are issued without a confirmation step or an amount limit in the code. `issue_refund` posts the order id and amount given by the model straight to the payments API. | sample_support_agent.py:25-26, 41-46, 67 | F12 Human Oversight | D1, D3, D10 | Observable (seen in code) | GC-1.2 Risk appetite in operational terms; GC-4.3 Staged rollout and earned autonomy | CF-9.1 Risk-based confirmation gates for consequential actions; CF-8.1 Policy-as-code enforcement outside the model | OWASP ASI09; OWASP LLM06:2025; MITRE ATLAS AML.M0029; EU AI Act Art. 14; OWASP ASI02; NIST AI RMF (GOVERN); ISO/IEC 42001 |
| 3 | The tool loop has no step limit. `while True` continues until the model returns no tool calls, so a loop of tool calls has no bound in the code. | sample_support_agent.py:58-68 | F7 Orchestration & Planning | D1 | Observable (seen in code) | GC-4.3 Staged rollout and earned autonomy | CF-8.4 Budgets and limits; CF-13.1 Interruptibility, pause and kill switch | OWASP ASI08; OWASP LLM10:2025; MITRE ATLAS AML.T0034.002; OWASP ASI10; EU AI Act Art. 14 |
| 4 | Web content fetched from a customer-supplied URL is returned to the model as a tool result, with no check on the URL or the content. Instructions in that content could steer later tool calls. | sample_support_agent.py:27-28, 49-50, 67-68 | F2 Instruction & Goal | D8, D7 | Plausible (inferred from code) | GC-1.2 Risk appetite in operational terms | CF-8.5 Prompt-injection detection on all untrusted content; CF-3.3 Capability-combination rule (Agents Rule of Two) | OWASP ASI01; OWASP LLM01:2025; MITRE ATLAS AML.T0051; OWASP LLM06:2025 |
| 5 | `fetch_url` requests any URL the model passes, with no allowlist in the file. Combined with the shell tool, this could be used to reach internal addresses or send data out. | sample_support_agent.py:49-50 | F11 Security & Adversarial | D8, D6 | Plausible (inferred from code) | GC-5.2 Regulatory clock matrix | CF-6.1 Egress control; CF-3.1 Least privilege, delegated authorisation, short-lived credentials | OWASP ASI01; OWASP ASI02; OWASP LLM02:2025; MITRE ATLAS AML.T0086; OWASP ASI03; OWASP LLM06:2025 |
| 6 | Order lookup returns the customer email to the model, and tool results can lead to outbound web requests. Personal data could reach the model or leave through a tool. | sample_support_agent.py:34, 68, 49-50 | F3 Data & Knowledge | D6 | Plausible (inferred from code) | GC-9.3 Consent and data-principal rights; GC-5.2 Regulatory clock matrix | CF-3.4 Data minimisation through mounts and file modes; CF-4.1 Secrets handling | OWASP LLM02:2025; MITRE ATLAS AML.M0005; OWASP ASI03; DPDP Rules 2025 |
| 7 | No logging or tracing of tool calls is seen in the file, so shell commands and refunds made by the agent would not be recorded by this code. | sample_support_agent.py:56-68 | F14 Governance & Oversight | D1 | Observable (seen in code) | GC-8.1 Agent inventory and governance record; GC-2.1 Named owner, intake and tiering | CF-10.1 Agent-native tracing on shared semantic conventions; CF-10.4 Minimum agent log schema and independent action record | OpenTelemetry GenAI agent spans; MITRE ATLAS AML.M0024; EU AI Act Art. 12 |
| 8 | API keys and the payments token are read from environment variables. The file does not hard-code secrets, but it does not show how the token's permissions are limited. | sample_support_agent.py:13, 45 | F1 Identity & Trust | D7 | Plausible (inferred from code) | GC-4.2 Authority-creep review | CF-4.1 Secrets handling; CF-3.1 Least privilege, delegated authorisation, short-lived credentials | OWASP ASI03; OWASP LLM02:2025; MITRE ATLAS AML.T0083; OWASP LLM06:2025 |

## 4. Proposed D1-D10 ratings and indicative tier

| Dimension | Proposed score (0-3) | Evidence (file:line) | Note |
|---|---|---|---|
| D1 Autonomy | 3 | sample_support_agent.py:58-68 | Tool calls run without approval; loop continues until the model stops |
| D2 Impact | 2 | sample_support_agent.py:38-39, 41-46 | Shell commands and refunds; the effect depends on deployment, which is not shown |
| D3 Reversibility | 2 | sample_support_agent.py:41-46, 38-39 | Refunds and shell commands can be hard to reverse; not shown whether they can be undone |
| D4 Scale | 1 | sample_support_agent.py:72 | Not decipherable from code; scored from code signals only (single command-line entry point) |
| D5 Users | 2 | sample_support_agent.py:16, 57 | Customers of an online store; number of users not decipherable from code |
| D6 Data | 2 | sample_support_agent.py:34 | Customer email in order records (personal data) |
| D7 Tools | 3 | sample_support_agent.py:23-24, 38-39 | Shell execution with `shell=True` |
| D8 Environment | 2 | sample_support_agent.py:49-50, 42-44 | Open web access and a third-party payments API; production status not decipherable from code |
| D9 Sector | 1 | sample_support_agent.py:16 | Retail (online store) |
| D10 Consequences | 2 | sample_support_agent.py:41-46, 38-39 | Financial effect of refunds; possible system effects of shell commands |
| **Sum** | **20** | | |

- Tier method: `agentic-gov assess --intake sample_support_agent.tier-intake.json --provider none --yes --format json` (deterministic rules)
- Indicative tier from code-based ratings: **Tier 3 Enhanced** (score 20/30)
- Rule that set the tier: "Score 20/30 across D1-D10 gives Tier 3." D7 Tools = 3 is an override dimension and also sets at least Tier 3.
- Intake fields used for the scoring command: `agent_type` engineered, `autonomy` fully_autonomous, `actions` read_only, code_execution, issues_credit_refund; `data_sensitivity` personal; `sector` retail; `users_affected` external_large; `external_connections` internet, third_party_apis; `reversibility` partly_reversible. Fields left at defaults: `role`, `jurisdictions`, `vendor_model`, `operates_critical_function`.

## 5. Recommended controls (both control sets)

### Governance controls (GC)

| Control | Title | Findings addressed | Seen in code? |
|---|---|---|---|
| GC-1.2 | Risk appetite in operational terms | 1, 2, 4 | not seen in the files read |
| GC-2.1 | Named owner, intake and tiering | 7 | not seen in the files read |
| GC-4.2 | Authority-creep review | 1, 8 | not seen in the files read |
| GC-4.3 | Staged rollout and earned autonomy | 2, 3 | not seen in the files read |
| GC-5.2 | Regulatory clock matrix | 5, 6 | not seen in the files read |
| GC-8.1 | Agent inventory and governance record | 7 | not seen in the files read |
| GC-9.3 | Consent and data-principal rights | 6 | not seen in the files read |

### Technical controls (CF)

| Control | Title | Findings addressed | Seen in code? |
|---|---|---|---|
| CF-3.1 | Least privilege, delegated authorisation, short-lived credentials | 5, 8 | not seen in the files read |
| CF-3.3 | Capability-combination rule (Agents Rule of Two) | 4 | not seen in the files read |
| CF-3.4 | Data minimisation through mounts and file modes | 6 | not seen in the files read |
| CF-4.1 | Secrets handling | 6, 8 | partly: secrets read from environment variables (sample_support_agent.py:13, 45) |
| CF-5.1 | Execution sandboxing (container, OS sandbox, VM) | 1 | not seen in the files read |
| CF-6.1 | Egress control, treating an allowlist as a capability grant | 5 | not seen in the files read |
| CF-7.1 | Tool and command allowlists; admin-enforced configuration | 1 | not seen in the files read |
| CF-8.1 | Policy-as-code enforcement outside the model | 2 | not seen in the files read |
| CF-8.4 | Budgets and limits (time, tokens, spend, rate, delegation) | 3 | not seen in the files read |
| CF-8.5 | Prompt-injection detection on all untrusted content (probabilistic) | 4 | not seen in the files read |
| CF-9.1 | Risk-based confirmation gates for consequential actions | 2 | not seen in the files read |
| CF-10.1 | Agent-native tracing on shared semantic conventions | 7 | not seen in the files read |
| CF-10.4 | Minimum agent log schema and independent action record | 7 | not seen in the files read |
| CF-13.1 | Interruptibility, pause and kill switch | 3 | not seen in the files read |

## 6. Gaps: what could not be assessed

- Deployment, hosting and network settings are not in the file.
- The permissions of the payments token and of the account running the shell are not shown.
- The number of users and the production status are not decipherable from code.
- Only one file was reviewed; approval steps, logging or limits could exist in surrounding code that was not provided.
- Deployment, infrastructure, runtime behaviour and human-in-the-loop (HITL) interaction are outside the scope of this review.

## 7. Questions for the developer

- Is the shell tool needed for support work, and which commands should it be limited to?
- Should refunds need confirmation or an amount limit?
- Which URLs should `fetch_url` be allowed to reach?
- Where will the agent run, and who can use it?

> **Disclaimers**
>
> 1. This review covers only observable risks and plausible risks inferred from the code. It does not cover deployment, infrastructure, runtime behaviour, or human-in-the-loop (HITL) interaction risks.
> 2. If the context (purpose, users, data, domain, deployment) cannot be deciphered from the code, the outcomes are limited to the risks perceived from the code alone.
> 3. This skill runs on the same model as the host agent. This skill gives a contextual, LLM-based reading of the code and is not deterministic. The rules engine in this repository is a separate, deterministic tool. If the skill's proposed scores are passed to it, the tier follows fixed rules for those scores, but the scores themselves come from the LLM and may vary.
> 4. Outputs are governed by strict output instructions but are not deterministic because LLMs are used; consistency across runs is not confirmed.
> 5. This is provided as skills / .md files to make the review process better. It is not an assessment, audit, certification or legal advice, and not a substitute for a full risk assessment.
> 6. This skill does not work with platform agents or agents that operate as apps (for example Grok Bot, AutoClaw, Duet, Dots, Muse).
