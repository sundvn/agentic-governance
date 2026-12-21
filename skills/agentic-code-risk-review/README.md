# Agentic code risk review skill

A reusable Markdown skill that a coding tool, an engineered agent or an autonomous self-hosted agent can load to guide a
developer on the risks and control considerations of an agentic AI system. It works from the code and the context that
can be learnt from the code, using the Governing Agentic AI framework in this repository.

Start with [SKILL.md](SKILL.md). Further reading: https://governing-agentic-ai.ai.studio/

## What it uses from the framework

- The 18 failure categories, F1-F18.
- The 10 risk dimensions, D1-D10, each scored 0-3, and the tier rules (0-7 Tier 1 Minimal, 8-15 Tier 2 Standard,
  16-23 Tier 3 Enhanced, 24-30 Tier 4 Critical, with the override rules).
- Both control sets, always together: the 40 governance controls (GC-1 to GC-10) and the 66 granular technical controls
  (CF-1 to CF-14).
- The external references recorded in the repository for those controls, including OWASP (Top 10 for Agentic
  Applications ASI01-ASI10 and the LLM Top 10), NIST AI RMF, MITRE ATLAS, ISO/IEC 42001 and the EU AI Act.

The principle is "LLM proposes, rules decide": the agent proposes the D1-D10 ratings with code evidence, and the tier
comes from the repository's deterministic scoring command (`agentic-gov`) when it is available, or from the tier rules
applied by hand otherwise.

## Where it can be used

- Coding tools: command-line and IDE coding agents (Claude Code, Cursor, Codex and similar).
- Engineered agents: agents built with code and agent frameworks.
- Autonomous self-hosted agents: Hermes-style and OpenClaw-style agents that run in the developer's environment and can
  read the repository.

## Where it does not work

It does **not** work with platform agents or agents that operate as apps, for example Grok Bot, AutoClaw, Duet, Dots,
Muse and similar app-hosted or platform-hosted agents. Those agents do not expose the codebase or the agent code for
inspection in the developer's own environment.

## Files

| File | Contents |
|---|---|
| [SKILL.md](SKILL.md) | The skill: when to use it, scope, procedure, output rules and disclaimers |
| [references/code-signals.md](references/code-signals.md) | What to look for in code |
| [references/framework-lookup.md](references/framework-lookup.md) | F, D, GC and CF ids with names and external references |
| [references/framework-lookup.json](references/framework-lookup.json) | The same lookup, machine readable |
| [references/output-template.md](references/output-template.md) | The required output structure |
| [references/tier-intake.example.json](references/tier-intake.example.json) | Example intake for `agentic-gov assess` |
| [scripts/build_lookup.py](scripts/build_lookup.py) | Regenerates the lookup from repository data |
| [examples/](examples/) | A small sample agent and an example review (illustrative only) |

## Installation

Copy the whole `agentic-code-risk-review` folder, including `references/`, so the links in SKILL.md keep working.
Folder locations differ between tools and versions; the notes below describe what tools typically use. Check the
documentation of your tool.

- **Claude Code style tools** typically load skills from a skills folder in the project (for example
  `.claude/skills/agentic-code-risk-review/`) or in the user's home folder. You can also point the tool to SKILL.md
  from the project's instruction file.
- **Codex style tools and other agents that read `AGENTS.md`** typically follow instructions in `AGENTS.md`. Add a
  line there telling the agent to read `skills/agentic-code-risk-review/SKILL.md` when asked for a risk or control
  review of agent code.
- **Cursor style IDE agents** typically use project rules. Add a rule that refers to
  `skills/agentic-code-risk-review/SKILL.md`, or attach the file when you ask for a review.
- **Engineered agents** built with agent frameworks can load SKILL.md and its references as instructions or as a
  retrievable document when a code risk review is requested.
- **Hermes-style and OpenClaw-style autonomous agents** typically load skills from a skills directory. Place the
  `agentic-code-risk-review` folder there, or give the agent the path to SKILL.md.

Then ask, for example: "Review this repository with the agentic code risk review skill."

To get the tier from the rules, install this repository's command (`pip install` from a clone of the repository) or run
it from the clone with `python3 -m agentic_governance.cli`.

## Keeping the lookup current

After the framework data changes, regenerate the lookup from the repository root:

~~~bash
python3 skills/agentic-code-risk-review/scripts/build_lookup.py
python3 skills/agentic-code-risk-review/scripts/build_lookup.py --check   # exit 1 if the lookup is out of date
~~~

## Disclaimers

1. This review covers only observable risks and plausible risks inferred from the code. It does not cover deployment, infrastructure, runtime behaviour, or human-in-the-loop (HITL) interaction risks.
2. If the context (purpose, users, data, domain, deployment) cannot be deciphered from the code, the outcomes are limited to the risks perceived from the code alone.
3. This skill runs on the same model as the host agent. This skill gives a contextual, LLM-based reading of the code and is not deterministic. The rules engine in this repository is a separate, deterministic tool. If the skill's proposed scores are passed to it, the tier follows fixed rules for those scores, but the scores themselves come from the LLM and may vary.
4. Outputs are governed by strict output instructions but are not deterministic because LLMs are used; consistency across runs is not confirmed.
5. This is provided as skills / .md files to make the review process better. It is not an assessment, audit, certification or legal advice, and not a substitute for a full risk assessment.
6. This skill does not work with platform agents or agents that operate as apps (for example Grok Bot, AutoClaw, Duet, Dots, Muse).

The rules engine in this repository (`agentic-gov`) is a separate tool from this skill. If it is used to turn the
proposed D1-D10 scores into a tier, the output names it.

## Licence

Apache License 2.0, the same as this repository. See [LICENSE](../../LICENSE).
