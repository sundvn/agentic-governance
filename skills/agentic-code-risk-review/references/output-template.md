# Output template

Follow this structure exactly. Keep the headings and their order. Keep the disclaimer block word for word, at the top
and at the end. Replace the text in angle brackets. Use "None found" or "Not decipherable from code" rather than
leaving a section empty.

~~~markdown
# Agentic code risk review: <repository or component name>

> **Disclaimers**
>
> 1. This review covers only observable risks and plausible risks inferred from the code. It does not cover deployment, infrastructure, runtime behaviour, or human-in-the-loop (HITL) interaction risks.
> 2. If the context (purpose, users, data, domain, deployment) cannot be deciphered from the code, the outcomes are limited to the risks perceived from the code alone.
> 3. This skill runs on the same model as the host agent. This skill gives a contextual, LLM-based reading of the code and is not deterministic. The rules engine in this repository is a separate, deterministic tool. If the skill's proposed scores are passed to it, the tier follows fixed rules for those scores, but the scores themselves come from the LLM and may vary.
> 4. Outputs are governed by strict output instructions but are not deterministic because LLMs are used; consistency across runs is not confirmed.
> 5. This is provided as skills / .md files to make the review process better. It is not an assessment, audit, certification or legal advice, and not a substitute for a full risk assessment.
> 6. This skill does not work with platform agents or agents that operate as apps (for example Grok Bot, AutoClaw, Duet, Dots, Muse).

## 1. Scope of what was read

- Repository / component: <name, branch or commit if known>
- Files read: <list of paths>
- Files not read or not readable: <list, or "None">
- Framework reference: Governing Agentic AI, https://governing-agentic-ai.ai.studio/

## 2. System context inferred from code

| Context item | What the code shows | Evidence (file:line) | Confidence |
|---|---|---|---|
| Purpose | <text, or "Not decipherable from code"> | <file:line> | <high / medium / low / not decipherable from code> |
| Users | | | |
| Data | | | |
| Domain or sector | | | |
| Agent type | <coding / engineered / open / ambient / not decipherable from code> | | |
| Tools and actions | | | |
| External connections | | | |
| Autonomy | | | |
| Deployment | | | |

<If any item is not decipherable from code, add:> The context could not be fully deciphered from the code. The outcomes below are limited to the risks perceived from the code alone.

## 3. Findings

| # | Finding | Evidence (file:line) | Failure category | Dimension(s) | Label | Governance controls (GC) | Technical controls (CF) | External references |
|---|---|---|---|---|---|---|---|---|
| 1 | <short title and one or two sentences> | <path:line> | <F# name> | <D#> | <Observable (seen in code) / Plausible (inferred from code)> | <GC-x.y title> | <CF-x.y title> | <from the lookup, or "none recorded in repository"> |

<Optional, one short paragraph per finding if the table cell is too short for the explanation.>

## 4. Proposed D1-D10 ratings and indicative tier

| Dimension | Proposed score (0-3) | Evidence (file:line) | Note |
|---|---|---|---|
| D1 Autonomy | | | |
| D2 Impact | | | |
| D3 Reversibility | | | |
| D4 Scale | | | |
| D5 Users | | | |
| D6 Data | | | |
| D7 Tools | | | |
| D8 Environment | | | |
| D9 Sector | | | |
| D10 Consequences | | | |
| **Sum** | <0-30> | | |

- Tier method: <"agentic-gov assess (deterministic rules)" or "tier from the rules applied by hand">
- Indicative tier from code-based ratings: <Tier N Name>
- Rule that set the tier: <tier reasons from the engine, or the rule applied by hand>
- Intake fields used for the scoring command and fields left at defaults: <list, or "not applicable">

## 5. Recommended controls (both control sets)

### Governance controls (GC)

| Control | Title | Findings addressed | Seen in code? |
|---|---|---|---|
| <GC-x.y> | | <finding #> | <present in code (file:line) / not seen in the files read> |

### Technical controls (CF)

| Control | Title | Findings addressed | Seen in code? |
|---|---|---|---|
| <CF-x.y> | | <finding #> | <present in code (file:line) / not seen in the files read> |

## 6. Gaps: what could not be assessed

- <context that was not decipherable from code>
- <files not read>
- <configuration, infrastructure or services outside the repository>
- Deployment, infrastructure, runtime behaviour and human-in-the-loop (HITL) interaction are outside the scope of this review.

## 7. Questions for the developer

- <questions that would confirm context or ratings that the code does not show>

> **Disclaimers**
>
> 1. This review covers only observable risks and plausible risks inferred from the code. It does not cover deployment, infrastructure, runtime behaviour, or human-in-the-loop (HITL) interaction risks.
> 2. If the context (purpose, users, data, domain, deployment) cannot be deciphered from the code, the outcomes are limited to the risks perceived from the code alone.
> 3. This skill runs on the same model as the host agent. This skill gives a contextual, LLM-based reading of the code and is not deterministic. The rules engine in this repository is a separate, deterministic tool. If the skill's proposed scores are passed to it, the tier follows fixed rules for those scores, but the scores themselves come from the LLM and may vary.
> 4. Outputs are governed by strict output instructions but are not deterministic because LLMs are used; consistency across runs is not confirmed.
> 5. This is provided as skills / .md files to make the review process better. It is not an assessment, audit, certification or legal advice, and not a substitute for a full risk assessment.
> 6. This skill does not work with platform agents or agents that operate as apps (for example Grok Bot, AutoClaw, Duet, Dots, Muse).
~~~
