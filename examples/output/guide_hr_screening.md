# Governance report: HR recruitment screening agent
_Screens applications, ranks candidates and drafts shortlists and messages; recruiters make the decision._

**Tier 3: Enhanced** · Engineered agent (built with code and agentic AI frameworks) · Deployer

> Tier 3 because D6 Data = 3 (override: at least Tier 3) (+2 more).

## D1-D10 profile

`Type: Engineered` `Role: Deployer` `3rd-party model: Yes` `Tool: Decisions on people` `Tool: External messages` `Link: 3rd-party APIs` `Jurisdiction: IN` `Jurisdiction: EU`

| Dimension | Score (0-3) | Override | Anchor for this score |
|---|---|---|---|
| [D1](https://governing-agentic-ai.ai.studio/#/dimensions) Autonomy | ■■□□ 1 |  | Limited: closer to the score-0 anchor; some exposure, bounded or occasional. † |
| [D2](https://governing-agentic-ai.ai.studio/#/dimensions) Impact | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D3](https://governing-agentic-ai.ai.studio/#/dimensions) Reversibility | ■■□□ 1 | override dimension | Limited: closer to the score-0 anchor; some exposure, bounded or occasional. † |
| [D4](https://governing-agentic-ai.ai.studio/#/dimensions) Scale | ■■■□ 2 |  | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D5](https://governing-agentic-ai.ai.studio/#/dimensions) Users | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D6](https://governing-agentic-ai.ai.studio/#/dimensions) Data | ■■■■ 3 | **override at 3** | High-volume personal/PII, confidential, regulated, or externally shared data |
| [D7](https://governing-agentic-ai.ai.studio/#/dimensions) Tools | ■■□□ 1 | override dimension | Limited: closer to the score-0 anchor; some exposure, bounded or occasional. † |
| [D8](https://governing-agentic-ai.ai.studio/#/dimensions) Environment | ■■■□ 2 |  | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D9](https://governing-agentic-ai.ai.studio/#/dimensions) Sector | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D10](https://governing-agentic-ai.ai.studio/#/dimensions) Consequences | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |

_† interpolated anchor (see How this is scored)._

Sum 18/30 · composition: D1 6% · D2 11% · D3 6% · D4 11% · D5 11% · D6 17% · D7 6% · D8 11% · D9 11% · D10 11%

## Tier and why

Score 18/30 across D1-D10 gives Tier 3.

**Binding:** D6 Data = 3 (override: at least Tier 3); minimum Tier 3: it makes or shapes decisions about people; the sum of D1-D10 = 18/30 also gives Tier 3 (highest: D6 Data 3, D2 Impact 2).

_Custom orchestration, memory and tool wiring are yours to test, log and change-control._

## Tier levers

- No single one-level change lowers Tier 3.

## Interaction setting

- **Agent-to-consumer** (User-Centric controls, D3 and the DPDP Rules): The workflow may do more than the person intended, or share data across services unexpectedly. Safeguards: User authority, Action preview, Escalation.

## TRUSTABLE highlights

- **[T](https://governing-agentic-ai.ai.studio/#/wheel) Transparent** (principle): Tell people they are dealing with an agent and on whose behalf, in every outbound message.
- **[R](https://governing-agentic-ai.ai.studio/#/wheel) Risk Managed** (principle): Tier 3 sets who may accept residual risk; express the appetite as limits the gateway can enforce.
- **[U](https://governing-agentic-ai.ai.studio/#/wheel) User-Centric** (principle): People affected by its outcomes get a human, a reason and a route to contest and redress.
- **[A](https://governing-agentic-ai.ai.studio/#/wheel) Accountable & Auditable** (condition): A named owner answers for it; internal audit tests the controls on a risk-based plan.
- **[L](https://governing-agentic-ai.ai.studio/#/wheel) Longitudinal Runtime Oversight** (condition): Watch trajectories, KRIs and authority creep continuously; re-tier on material change.

## Top failures and risks

- **[F3](https://governing-agentic-ai.ai.studio/#/taxonomy) Data & Knowledge**: What information is the agent working with? _e.g. Stale or poisoned data; Biased data; Data provenance failure_  
  Incident: [Asana MCP server bug exposed data across organisations](https://www.bleepingcomputer.com/news/security/asana-warns-mcp-ai-feature-exposed-customer-data-to-other-orgs/) (Jun 2025; evidence: Vendor-confirmed)
- **[F13](https://governing-agentic-ai.ai.studio/#/taxonomy) Outcome & Impact**: What happens as a result? _e.g. Harmful action; Unintended external effect; Financial loss_  
  Incident: [postmark-mcp: malicious MCP server secretly BCCs every email](https://snyk.io/blog/malicious-mcp-server-on-npm-postmark-mcp-harvests-emails/) (Sep 2025; evidence: Corroborated)
- **[F18](https://governing-agentic-ai.ai.studio/#/taxonomy) Consent, revocation & conduct toward third parties**: Whose permission, and does withdrawal work? _e.g. Action after revocation; Consent not obtained; Third-party notification failure_  
  Incident: [DisMech AI Curation Agent Reportedly Completed GitHub Issue Intended as New Contributor's Learning Task](https://incidentdatabase.ai/cite/1470/) (2026-04-27; evidence: Reported (hedged))
- **[F12](https://governing-agentic-ai.ai.studio/#/taxonomy) Human Oversight**: Can humans effectively supervise the system? _e.g. Automation bias; Over-reliance; Approval fatigue_  
  Incident: [GitHub MCP server: malicious public issue leaks private repository data](https://invariantlabs.ai/blog/mcp-github-vulnerability) (May 2025; evidence: Corroborated)
- **[F4](https://governing-agentic-ai.ai.studio/#/taxonomy) Model Behaviour**: What happens inside the model/AI reasoning component? _e.g. Hallucination; False confidence; Reasoning error_  
  Incident: [Anthropic Claude agent lost money running vending machine at WSJ headquarters](https://incidentdatabase.ai/cite/1313/) (Dec 2025; evidence: Vendor-confirmed; type or sector tag uncertain)
- **[F8](https://governing-agentic-ai.ai.studio/#/taxonomy) Communication & Interface**: Can the agent correctly communicate with other agents, tools, systems and humans? _e.g. Message loss/duplication; Protocol mismatch; API contract mismatch_  
  _No recorded incident matches this agent type and sector._

## Who approves, owns and reports

- **Approves (accepts residual risk):** AI Governance Committee (with HR, legal and DPO)
- **Owns:** Head of Talent Acquisition
- **Reporting:** Quarterly: selection rates by group, override rates, contests and outcomes, complaints.
- **Audit:** Annual internal audit; quarterly fairness testing.
- **Who does what:** AI Governance Committee: GC-1.4, GC-2.1, GC-2.3, GC-4.1; Agent Owner: GC-2.1, GC-3.1, GC-4.1, GC-8.1; Board: GC-2.3; Executive (CRO/CISO/DPO): GC-3.1, GC-8.1; Regulator-facing: GC-5.2; Internal Audit: GC-6.1

## Governance controls (GC)

1. **[GC-1.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Ethics and impact review**: Run an ethics and impact review covering bias, explainability and candidate rights before go-live. _Evidence: Signed review with conditions; conditions tracked to closure._
2. **[GC-7.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) AI impact assessment (ISO/IEC 42005)**: Complete an impact assessment on affected groups; repeat after model or criteria change. _Evidence: Impact assessment on file per relevant agent._
3. **[GC-9.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) AI and principal disclosure**: Tell candidates an AI agent is used in screening and on whose behalf. _Evidence: Disclosure present in every channel._
4. **[GC-9.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Human access, contest and grievance redress**: Let candidates request human review and contest outcomes. _Evidence: Grievances logged; response times met._
5. **[GC-1.5](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) AI literacy and overseer competence**: Train recruiters to challenge rankings, not rubber-stamp them. _Evidence: Training completion by role; drill records with time-to-intervene._
6. **[GC-4.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Material-change register and re-approval**: Re-approve on changes to criteria, model or data sources. _Evidence: Changes logged; re-approvals match the tier._
7. **[GC-6.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Agent control testing**: Test for disparate outcomes and approval bypass quarterly. _Evidence: Test results with remediation tracked._

Also applies (ranked by the top risks): [GC-5.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Regulatory clock matrix, [GC-4.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Staged rollout and earned autonomy, [GC-9.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Consent and data-principal rights, [GC-5.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Post-incident review and disclosure, [GC-9.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Remediation and compensation, [GC-2.5](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Board reporting and KRIs, [GC-3.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Contract clauses and liability allocation, [GC-7.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Security and privacy management alignment. 21 more in the JSON export.

## Technical controls (CF) (7 of 14 apply, 4 elevated)

1. **[CF-8](https://governing-agentic-ai.ai.studio/#/control-families-visual) Policy-as-Code at Gateway** (Elevated for this use case: decides about people or delivers public services): Every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. _At Tier 3: Tool-return inspection; injection detection on all untrusted content._ Owner: Platform & Deployer.
   - Granular controls (6): ▲ [CF-8.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Policy-as-code enforcement outside the model; ▲ [CF-8.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Prompt-injection detection on all untrusted content (probabilistic); ▲ [CF-8.6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Input/output and exchange safety classifiers (probabilistic); ▲ [CF-8.7](https://governing-agentic-ai.ai.studio/#/control-families-visual) Live inspection of tool returns (probabilistic); [CF-8.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Policy-as-code governance baselines; [CF-8.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Budgets and limits (time, tokens, spend, rate, delegation)
2. **[CF-9](https://governing-agentic-ai.ai.studio/#/control-families-visual) Approval Gates & Human Oversight** (Elevated for this use case: decides about people or delivers public services): Human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. _At Tier 3: Risk-targeted HITL with measured oversight indicators; watch mode._ Owner: Deployer.
   - Granular controls (5): ▲ [CF-9.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Risk-based confirmation gates for consequential actions; ▲ [CF-9.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Model-based auto-reviewers (to counter approval fatigue); ▲ [CF-9.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Watch mode / attended operation; ▲ [CF-9.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Graduated, earned autonomy and admin-constrained modes; ▲ [CF-9.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Measured oversight indicators
3. **[CF-10](https://governing-agentic-ai.ai.studio/#/control-families-visual) Correlated Logging & Traceability** (Elevated for this use case: handles sensitive personal data): Every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. _At Tier 3: SOC/SIEM integration; tool-I/O and policy-decision logs._ Owner: Platform & Deployer.
   - Granular controls (4): ▲ [CF-10.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent-native tracing on shared semantic conventions; [CF-10.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Compliance and audit logs, retention, export APIs; [CF-10.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) SOC integration (SIEM, EDR, AI-assisted triage); [CF-10.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Minimum agent log schema and independent action record
4. **[CF-12](https://governing-agentic-ai.ai.studio/#/control-families-visual) Evaluation & Adversarial Red-Teaming** (Elevated for this use case: decides about people or delivers public services): The deployed scaffold, tools and permissions are tested before release and on every material change. _At Tier 3: Adaptive, multi-attempt (k-attempt) testing; red teaming; quarterly audits._ Owner: Deployer & Auditor.
   - Granular controls (8): ▲ [CF-12.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Enterprise acceptance and failure-rate testing; ▲ [CF-12.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Trajectory and agentic-security benchmarks; ▲ [CF-12.7](https://governing-agentic-ai.ai.studio/#/control-families-visual) Production-derived evaluations; [CF-12.12](https://governing-agentic-ai.ai.studio/#/control-families-visual) Management-system certification; [CF-12.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Adaptive and multi-attempt testing; [CF-12.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Red teaming (internal, external, government, bounty); [CF-12.10](https://governing-agentic-ai.ai.studio/#/control-families-visual) Open evaluation tooling; [CF-12.11](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agentic threat modelling
5. **[CF-2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Cryptographic Agent Identity** (Baseline at this tier): Each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. _At Tier 3: Delegation binding on every action; signed A2A cards where agents interact._ Owner: Platform & Deployer.
   - Granular controls (3): [CF-2.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent identity (first-class principal); [CF-2.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) A2A / inter-agent security; [CF-2.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Delegation binding on every action
6. **[CF-3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Least Privilege & JIT Credentials** (Baseline at this tier): Agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. _At Tier 3: Rule of Two; label-aware retrieval; JIT elevation with approval._ Owner: Platform & Deployer.
   - Granular controls (6): [CF-3.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Least privilege, delegated authorisation, short-lived credentials; [CF-3.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) MCP security; [CF-3.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Capability-combination rule (Agents Rule of Two); [CF-3.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Data minimisation through mounts and file modes; [CF-3.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Sensitivity-label-aware retrieval and DLP; [CF-3.6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Memory scoping and admin controls
7. **[CF-11](https://governing-agentic-ai.ai.studio/#/control-families-visual) Runtime Trajectory Monitoring** (Baseline at this tier): Monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. _At Tier 3: Near-real-time trajectory monitoring; memory-poisoning defences; online evaluation._ Owner: Lab & Platform.
   - Granular controls (3): [CF-11.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) CoT and action monitoring (synchronous and asynchronous); [CF-11.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Online quality evaluation in production; [CF-11.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Memory and context poisoning defences

_▲ = granular control elevated for this use case (its family is elevated and it addresses a top risk). 35 of 66 granular controls apply._

## Role obligations

As deployer you answer for how the agent is used, overseen and explained to the people it affects. Under the EU AI Act a deployer uses an AI system under its authority (Art. 3(4)); Art. 26 lists deployer duties for high-risk systems.

- **Deployer:** Use-case risk and impact assessment before go-live; record the tier ([GC-2.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-7.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Assign competent human oversight with authority to stop the agent ([GC-1.5](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-2.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Tell affected people they are dealing with an AI agent and on whose behalf ([GC-9.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Human access, contest and grievance redress for affected people ([GC-9.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Vendor due diligence and contract terms with the provider ([GC-3.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-3.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Keep logs and records you control for the required retention period ([GC-8.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-8.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Report incidents to regulators on the clock and inform the provider ([GC-5.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))

## RACI excerpt

| Activity | Foundation Model Provider | Tool / Skill Publisher | Integrator | Deployer | Auditor | Regulator | Affected Person |
|---|---|---|---|---|---|---|---|
| Authority & Entitlement Granting | I | I | C | A/R | I | I | — |
| Runtime Trajectory Monitoring | C | I | C | A/R | C | I | — |
| Incident Notification & Disclosure | R | C | C | A | I | C | I |
| User Disclosure & Notice | I | I | C | A/R | I | I | I |
| System Change & Model Updates | R | C | C | A | I | I | — |
| Independent Audit Access & Verification | C | C | C | A | R | C | — |

_R responsible · A accountable · C consulted · I informed. Actors relevant to this agent type; the full 9-actor RACI is on the site._

## Regulatory hooks

**India**

- DPDP Act and Rules: notice, consent, purpose limits for candidate data. ([source](https://egazette.gov.in/WriteReadData/2025/267647.pdf))
- India AI Governance Guidelines: fairness, accountability, grievance redress. ([source](https://psa.gov.in/CMS/web/sites/default/files/publication/India%20Al%20Governance%20Guidelines%205%C2%A0Nov%C2%A02025.pdf))
- Employment and anti-discrimination law applicable to hiring.

**Global**

- EU AI Act: employment is high-risk; deployer duties (Art. 26), inform workers and candidates. ([source](https://artificialintelligenceact.eu/article/26/))
- EU AI Act Art. 27 fundamental-rights impact assessment where applicable. ([source](https://artificialintelligenceact.eu/article/27/))
- ISO/IEC 42005 impact assessment. ([source](https://www.iso.org/standard/42005))

## Red flags and stop condition

**Red flags**

- Shortlists skewed against a group
- Recruiters accept nearly all rankings unchanged
- Use of proxies such as postcode, gaps or names
- Candidates cannot find out why they were rejected

**Stop condition:** Suspend automated ranking if fairness testing shows material disparity or if decisions are taken without human review.

_Closest reference guide: [HR recruitment screening agent](https://governing-agentic-ai.ai.studio/#/use-case-examples) (`hr-screening`, similarity 1.00, same domain)._

## How this is scored

The tier uses the 10 contextual risk dimensions (D1-D10) of the NASSCOM tiering and the site's tier calculator. The engine is deterministic: the same intake always gives the same result, and an LLM (if used) never changes the tier or the controls.

| Dimension | Derived score (0-3) from the intake | Max |
|---|---|---|
| D1 Autonomy | suggests 0, approve each 1, within limits 2, broad discretion 3 | 3 |
| D2 Impact (override) | highest action impact (read 0; write, message, code, credits/refunds 1; production, spend, moving money, people, public services 2), +1 when irreversible decisions about people are taken without per-action approval, citizens at scale are affected, or it operates a critical function without per-action approval | 3 |
| D3 Reversibility (override) | reversible 0, partly 1, irreversible 2 (3 without per-action approval); 3 when it commits spend in negotiation with other agents without per-action approval | 3 |
| D4 Scale | small team 0, many internal or few external 1, public / customers 2, citizens 3 | 3 |
| D5 Users (override) | internal 0, few external 1, public / customers 2, citizens 3; money actions at least the money band (under USD 1k 0, under 25k 1, 25k or more 2; no limit stated 1) | 3 |
| D6 Data (override) | public 0, internal 1, confidential or personal 2, sensitive personal 3 | 3 |
| D7 Tools (override) | highest tool (read 0; write, message, decisions, credits/refunds 1; code, public services, spend 2; production, moving money 3) | 3 |
| D8 Environment | production 1, +1 for web, APIs, external agents or DPI, +1 for external agents or DPI without per-action approval | 3 |
| D9 Sector (override) | general, technology 0; manufacturing, retail 1; HR, education 2; BFSI, insurance, health, public sector, telecom, energy and utilities, pharma and life sciences, other critical infrastructure 3 | 3 |
| D10 Consequences (override) | as D2's action level, +1 for irreversible decisions about people without per-action approval or decisions about citizens at scale; money actions at least the money band + 1 | 3 |

**This report:** sum 18/30, Tier 3. Steps, owners and hooks from the reference use case 'HR recruitment screening agent'; the tier is the engine's.

**Score** = sum of D1-D10, 0-30. **Tier cut-offs:** 0-7 Tier 1, 8-15 Tier 2, 16-23 Tier 3, 24-30 Tier 4. Any override dimension (D2, D3, D5, D6, D7, D9, D10) at exactly 3 sets at least Tier 3. D2, D3 and D10 all at 3 (severe, irreversible and lasting harm) sets Tier 4.

Anchors: each dimension's score-0 and score-3 descriptions are the site's text; the score-1 and score-2 descriptions are interpolated (owner to confirm).

**Minimum tiers** (applied after the score; the higher tier wins):

- Explicit D-scores in the intake (confirmed by the user, with an evidence quote for scores of 2 or 3) replace the derived ones.
- Decisions about people, or any DPI connection: at least Tier 3.
- Irreversible actions without per-action approval: at least Tier 3.
- Operating a critical function (an essential service) without per-action approval, moving money or committing spend with broad discretion, or acting for citizens at scale through DPI: Tier 4.
- Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or when they move money, commit spend or change production.
- Coding agents that change production with broad discretion: at least Tier 3.
- Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.

- **Binding rule and levers.** The rule that sets the tier is named on page 1. Levers change one dimension by one level and re-run the same rules (lowering a dimension also lifts the minimum tier that rests on it); only changes that move the tier are shown.
- **Top risks.** Each of the 18 failure categories starts at 0, with Governance & Oversight and Instruction & Goal at +1. Points are added by triggers (autonomy, each tool or action, personal data, external agents, DPI, web or APIs, third-party model), by the agent type (e.g. open / ambient adds weaponisation, containment, deception) and by the role (provider adds capability, honest reporting and governance; deployer adds human oversight and outcome). The six highest are shown.
- **Governance controls (GC).** A control is eligible when your tier reaches its minimum tier; some depend instead on a condition (vendor use, personal data, DPI, EU high-risk use); people-facing ones (GC-9.x) only when people outside the team are affected. Agent-type and role controls are added. The must-have list (5 / 7 / 8 / 9 steps for Tiers 1-4) starts with GC-2.1, GC-2.3 and GC-5.2 (plus GC-6.3 at Tier 4), then two agent-type and two role controls, then controls for each tool, action or connection, then the eligible controls that overlap most with the top risks. Of the rest, the 8 closest to the top risks are shown as also applying (all in JSON).
- **Technical controls (CF).** The CF families linked to the selected GC steps, plus CF-1 and CF-10 always, CF-9 and CF-11 when the agent acts on its own or at Tier 3+, CF-3 and CF-8 for write, production, money or people actions, CF-4 to CF-7 for code, CF-6 for web or DPI, CF-2 for external agents or DPI, CF-12 and CF-13 at Tier 3+, and the agent-type and role sets. Families a use-case trait triggers are marked elevated and listed first; the rest are baseline. Under each family, the granular controls (66 in all) for this agent type that every agent needs or whose minimum tier is reached are listed.
- **TRUSTABLE highlights.** Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order.
- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes from the engine and the report warns if they differ. Otherwise the closest guide is named only when its similarity is 0.65 or more and it is in the same business domain (domain 0.35; then the riskiest action, distinctive actions, agent type and sector; generic read / write actions are ignored). A guide from a different domain is never offered; below 0.65 the report says there is no close reference guide and links to the site's agent-type chapter.
- **EU AI Act Annex III.** With the EU in scope, an intake that places the use in employment (4(a)/(b)), credit scoring (5(b)) or public benefits (5(a)) is stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and health pricing only) stays conditional.
- **Contextual text (optional LLM).** With an LLM, each selected control gets text written for this use case within the fixed controls. A validator drops unknown or unselected ids, puts accepted additions under 'suggested by analysis' (never must-haves), refuses drops of mandatory controls, keeps other drop proposals listed as 'flagged for reviewer', enforces length budgets and falls back to the canonical statement on any failure.


---
**Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence, certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not stored or retained by this utility; users remain responsible for their own compliance decisions.

_Generated by agentic_governance 0.6.0 (deterministic rules engine; data sha256 78c76d2c09ca)._

