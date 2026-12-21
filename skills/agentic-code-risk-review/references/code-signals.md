# Reading code for risk signals

Use this list to search the codebase. For each signal you find, record `path:line` and decide whether it is
**Observable (seen in code)** or **Plausible (inferred from code)**. The failure categories and dimensions in the last
two columns are starting points for the mapping, not fixed rules; choose the category that fits the finding and use the
exact names in `framework-lookup.md`.

Absence of a safeguard in the files you read is a signal, but write it as "not seen in the files read", not as proof
that the safeguard does not exist elsewhere.

## Where agent code usually lives

- Agent definitions: system prompts, instructions, agent or assistant constructors, graph or workflow definitions.
- Tool definitions: functions exposed to the model, tool decorators, MCP server and client configuration, plugin or
  skill manifests.
- Orchestration: loops that call the model and run tools, planners, routers, supervisor and worker agents, handoffs.
- Configuration: model settings, permission modes, allow and deny lists, environment files, dependency files.
- Integration: API clients, database access, message queues, webhooks, schedulers, browser or shell execution.

## Signals

| Signal | What to look for in code | Failure categories to consider | Dimensions to consider |
|---|---|---|---|
| Model and prompt setup | System prompt and instructions, how user or retrieved text is inserted, instruction hierarchy, prompt templates built by string concatenation | F2 Instruction & Goal, F4 Model Behaviour | D1 |
| Tool registration | The list of tools given to the model, dynamic tool loading, MCP tool discovery, tools added at runtime | F5 Skill & Capability, F6 Tool driven failures/ risks | D7 |
| Write and state-changing actions | Database writes, file writes, API calls that create or update records, configuration changes, deployments | F6, F13 Outcome & Impact | D2, D7 |
| Irreversible actions | Deletes, drops, purges, payments, transfers, refunds, sending messages or email, publishing, production changes | F13, F3 Data & Knowledge | D2, D3, D10 |
| Money actions | Payment, billing, purchase order, refund or trading calls, and any limits or caps in code | F13, F6 | D2, D5, D10 |
| Decisions about people | Scoring, ranking, eligibility, screening, approval or rejection of people | F13, F12 Human Oversight | D2, D5, D10 |
| Code or command execution | Shell calls, `subprocess`, `eval`, `exec`, code interpreters, containers started by the agent | F6, F10 Infrastructure & Runtime, F11 Security & Adversarial | D7, D2 |
| Credentials and secrets | API keys in code or config, broad service accounts, shared tokens, tokens passed to the model or logged, long-lived credentials | F1 Identity & Trust, F11 | D6, D7 |
| Permissions | Scopes requested, role checks, permission modes such as auto-approve, bypass flags | F1, F11 | D1, D7 |
| External input | Web pages, email, documents, tickets, search results, tool outputs or other agents' messages placed into the model context | F2, F11, F3 | D8 |
| External output | HTTP calls, webhooks, email or chat sending, uploads, URLs built from model output | F11, F13, F18 Consent, revocation & conduct toward third parties | D3, D8 |
| Egress limits | Allowlists, proxies, network restrictions in code or config | F11, F16 Containment & evaluation-environment failure | D8 |
| Sandboxing | Containers, sandboxes, restricted file paths, read-only mounts | F10, F16 | D7, D8 |
| Memory and state | Conversation history, vector stores, long-term memory files, shared state between users or agents, what is written to memory and from where | F9 Memory, Context & State | D6 |
| Retrieval | Document stores, indexes, data sources and their access checks | F3 | D6 |
| Multi-agent delegation | Sub-agents, handoffs, agent-to-agent calls, messages from other agents, delegated credentials | F7 Orchestration & Planning, F8 Communication & Interface, F1 | D1, D8 |
| Autonomy loops | Loops without a step limit, retry loops, schedulers, always-on processes, self-initiated tasks, recursion limits | F7, F10 | D1 |
| Budgets and limits | Step, time, token, cost or rate limits, timeouts | F7, F10 | D1, D2 |
| Human approval hooks | Confirmation steps before tool calls, interrupt or approval callbacks, permission prompts, and whether they can be skipped or auto-approved | F12, F13 | D1, D3 |
| Stop controls | Cancel, pause or kill switches, shutdown handlers | F7, F12 | D1 |
| Logging and tracing | Logs of prompts, tool calls and results, trace ids, audit records; secrets or personal data written to logs | F14 Governance & Oversight, F17 Deception & unfaithful self-reporting | D6 |
| Output handling | Model output passed to commands, queries, HTML or downstream systems without checks | F4, F6, F11 | D2 |
| Skills and third-party components | Installed skills or plugins, marketplace sources, unpinned dependencies, remote MCP servers | F5, F11 | D7, D8 |
| Identity of the agent | Agent identifiers, separate identities per agent, acting on behalf of a user | F1, F18 | D5 |
| Evaluation and test code | Tests that run against live systems or with broad credentials | F16 | D8 |
| Consent and revocation | Consent checks, opt-out handling, revocation of access or tokens, retention and deletion code | F18 | D5, D10 |
| Personal or sensitive data | Fields such as health, financial, biometric or identity data, and how they are handled | F3, F11 | D6 |

## Context clues

Context is often only partly visible in code. Useful clues include package and module names, route names, prompt text,
database schemas, sample data, README files and configuration. Record each clue with its `file:line`. If a context
item (purpose, users, data, domain or sector, deployment) has no clear clue, mark it **not decipherable from code**.
Deployment targets, infrastructure settings and runtime behaviour that live outside the repository are outside the
scope of this review.

## Agent type from code

The framework uses four agent types: coding, engineered (built with code and agentic AI frameworks), platform (created
via the UI of an AI platform) and open / ambient (for example Hermes or OpenClaw). Code in a repository is usually a
coding or engineered agent, or the configuration and skills of a self-hosted open / ambient agent. Signs of open /
ambient agents include always-on processes, self-initiated tasks, standing goals, open channels such as email or
messaging, and skills installed from a marketplace. Platform agents and agents that operate as apps do not expose
their code in the developer's environment, so this skill cannot review them.
