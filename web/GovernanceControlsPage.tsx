/**
 * GovernanceControlsPage.tsx: Governance Controls for Agentic AI (v2)
 *
 * The governance layer above the technical risk controls (AgenticControlsPage.tsx):
 * 10 governance control families (GC-1..GC-10) aligned to TRUSTABLE, linked to the
 * 18 failure categories and CF-1..CF-14, plus 10 use-case one-pagers.
 *
 * Self-contained: React 18, no UI libraries. Data constants below are plain JSON
 * literals so that agentic-governance-py/scripts/sync_from_tsx.py can export them
 * to JSON. Keep them as JSON (double quotes, no expressions) when editing.
 */
import React, { useEffect, useMemo, useState } from "react";

// ===========================================================================
// Types
// ===========================================================================

export type GovOwner =
  | "Board" | "AI Governance Committee" | "Executive (CRO/CISO/DPO)" | "Agent Owner" | "Internal Audit" | "External Assurer" | "Regulator-facing";
export type GovNature = "Directive" | "Organisational" | "Assurance" | "Disclosure";
/** TRUSTABLE element ids: Tp = Transparent, Tr = Traceable (both "T"). */
export type TrustId = "Tp" | "R" | "U" | "S" | "Tr" | "A" | "B" | "L" | "E";
export type GovAgentType = "coding" | "engineered" | "platform" | "open";
export type GovSourceKind = "regulation" | "regulator" | "government" | "standard" | "nist" | "industry" | "research";

export interface GovSource { key: string; label: string; url: string; kind: GovSourceKind; }
export interface RegMeta { jurisdiction: string; date: string; status: string; requires: string; }

export interface GovControl {
  id: string;
  title: string;
  statement: string;
  owners: GovOwner[];
  /** Tier from which the control is expected (1 Minimal .. 4 Critical). */
  minTier: number;
  /** Failure categories F1..F18 (1-based). */
  riskRefs: number[];
  /** Linked technical control families on the risk controls page. */
  cfLinks: string[];
  /** Keys into GOV_SOURCES. */
  refs: string[];
  /** What an auditor would look for. */
  evidence: string;
}

export interface GovFamily {
  code: string;
  name: string;
  owner: GovOwner;
  nature: GovNature;
  letters: TrustId[];
  tier2Requirement: string;
  summary: string;
  controls: GovControl[];
}

export interface TrustElement { id: TrustId; letter: string; name: string; kind: "Principle" | "Condition"; meaning: string; gov: string; }
export interface GovTier { tier: number; name: string; focus: string; approver: string; cadence: string; audit: string; }
export interface RegHook { src: string; text: string; }

/** Intake answers used by the Python rules engine (agentic_governance.intake.Intake). */
export interface UseCaseIntake {
  agent_type: GovAgentType;
  autonomy: "suggest" | "approve_each" | "act_within_limits" | "fully_autonomous";
  actions: string[];
  data_sensitivity: "public" | "internal" | "confidential" | "personal" | "sensitive_personal";
  sector: string;
  users_affected: "internal_small" | "internal_large" | "external_small" | "external_large" | "citizens_at_scale";
  external_connections: string[];
  reversibility: "reversible" | "partly_reversible" | "irreversible";
  vendor_model: boolean;
  jurisdictions: string[];
}

export interface UseCaseGuide {
  id: string;
  name: string;
  oneLine: string;
  agentType: GovAgentType;
  tier: number;
  tierWhy: string;
  categories: number[];
  steps: { gc: string; step: string }[];
  cf: string[];
  approver: string;
  owner: string;
  reporting: string;
  audit: string;
  hooksIndia: RegHook[];
  hooksGlobal: RegHook[];
  redFlags: string[];
  stop: string;
  intake: UseCaseIntake;
}

// ===========================================================================
// Data (JSON literals; exported to agentic-governance-py by sync_from_tsx.py)
// ===========================================================================

/** The 18 failure categories (F1..F18), as on the risk controls page. */
export const FAILURE_CATEGORIES: string[] = [
 "Identity & Trust",
 "Instruction & Goal",
 "Data & Knowledge",
 "Model Behaviour",
 "Skill & Capability",
 "Tool driven failures/ risks",
 "Orchestration & Planning",
 "Communication & Interface",
 "Memory, Context & State",
 "Infrastructure & Runtime",
 "Security & Adversarial",
 "Human Oversight",
 "Outcome & Impact",
 "Governance & Oversight",
 "Agent weaponisation by malicious operators",
 "Containment & evaluation-environment failure",
 "Deception & unfaithful self-reporting",
 "Consent, revocation & conduct toward third parties"
];

/** Technical control families CF-1..CF-14 on the risk controls page. */
export const CF_FAMILIES: { code: string; name: string }[] = [
 {
  "code": "CF-1",
  "name": "Registry & Named Ownership"
 },
 {
  "code": "CF-2",
  "name": "Cryptographic Agent Identity"
 },
 {
  "code": "CF-3",
  "name": "Least Privilege & JIT Credentials"
 },
 {
  "code": "CF-4",
  "name": "Secrets Isolation & Hygiene"
 },
 {
  "code": "CF-5",
  "name": "Execution Sandboxing"
 },
 {
  "code": "CF-6",
  "name": "Egress & Network Control"
 },
 {
  "code": "CF-7",
  "name": "Tool & Skill Allowlists"
 },
 {
  "code": "CF-8",
  "name": "Policy-as-Code at Gateway"
 },
 {
  "code": "CF-9",
  "name": "Approval Gates & Human Oversight"
 },
 {
  "code": "CF-10",
  "name": "Correlated Logging & Traceability"
 },
 {
  "code": "CF-11",
  "name": "Runtime Trajectory Monitoring"
 },
 {
  "code": "CF-12",
  "name": "Evaluation & Adversarial Red-Teaming"
 },
 {
  "code": "CF-13",
  "name": "Agent Incident Response & Containment"
 },
 {
  "code": "CF-14",
  "name": "Retirement & Decommissioning"
 }
];

/** NASSCOM TRUSTABLE: five principles and four conditions. */
export const TRUSTABLE: TrustElement[] = [
 {
  "id": "Tp",
  "letter": "T",
  "name": "Transparent",
  "kind": "Principle",
  "meaning": "Transparency as a principle of trustworthy governance",
  "gov": "Leadership decides what is disclosed, to whom (users, regulators, the board) and how agents identify themselves and their principal."
 },
 {
  "id": "R",
  "letter": "R",
  "name": "Risk Managed",
  "kind": "Principle",
  "meaning": "Governance must identify, assess and manage risks",
  "gov": "The board sets the risk appetite and decides who may accept residual risk at each tier."
 },
 {
  "id": "U",
  "letter": "U",
  "name": "User-Centric",
  "kind": "Principle",
  "meaning": "Governance must account for the user and their interaction",
  "gov": "Leadership commits to fair treatment, human access, contest and redress, and to competent oversight."
 },
 {
  "id": "S",
  "letter": "S",
  "name": "Stable",
  "kind": "Principle",
  "meaning": "The system should remain stable and dependable",
  "gov": "Leadership requires resilience: governed change, staged rollout and continuity across vendors and partners."
 },
 {
  "id": "Tr",
  "letter": "T",
  "name": "Traceable",
  "kind": "Principle",
  "meaning": "Actions and relevant system behaviour should be traceable",
  "gov": "Leadership requires records good enough to reconstruct any agent action, including across providers."
 },
 {
  "id": "A",
  "letter": "A",
  "name": "Accountable & Auditable",
  "kind": "Condition",
  "meaning": "There must be accountability and the ability to audit the system",
  "gov": "Named owners, the three lines, independent audit and certification make accountability real."
 },
 {
  "id": "B",
  "letter": "B",
  "name": "Bounded",
  "kind": "Condition",
  "meaning": "The agent must operate within defined boundaries",
  "gov": "Leadership approves the boundaries (appetite, acceptable use, authorised limits) that technical controls enforce."
 },
 {
  "id": "L",
  "letter": "L",
  "name": "Longitudinal Runtime Oversight",
  "kind": "Condition",
  "meaning": "Oversight must continue during runtime, not be a one-time activity",
  "gov": "Governance oversight is continuous: KRIs, change review and re-tiering keep approvals current."
 },
 {
  "id": "E",
  "letter": "E",
  "name": "Enforceable & Intervenable",
  "kind": "Condition",
  "meaning": "Requirements must be enforceable; meaningful intervention is required",
  "gov": "Leadership requires that limits are enforced outside the model and that people can stop agents — and that this is drilled and reported."
 }
];

/** NASSCOM tiers with governance approver, cadence and assurance. */
export const GOV_TIERS: GovTier[] = [
 {
  "tier": 1,
  "name": "Minimal",
  "focus": "Standard organisational IT and data policies",
  "approver": "Agent owner (business head sign-off)",
  "cadence": "Annual self-attestation; review on material change",
  "audit": "Self-attestation"
 },
 {
  "tier": 2,
  "name": "Standard",
  "focus": "Baseline TRUSTABLE principles; annual reviews",
  "approver": "AI Governance Committee delegate (first and second line)",
  "cadence": "Annual committee review; KRIs in the quarterly risk report",
  "audit": "Internal audit on the risk-based plan"
 },
 {
  "tier": 3,
  "name": "Enhanced",
  "focus": "Human-in-the-loop; quarterly audits; robust monitoring",
  "approver": "AI Governance Committee",
  "cadence": "Quarterly KRI and incident report to the committee; quarterly control testing",
  "audit": "Annual internal audit plus quarterly control testing"
 },
 {
  "tier": 4,
  "name": "Critical",
  "focus": "Continuous oversight; independent third-party audits; strict kill-switches",
  "approver": "Board risk committee, after independent verification",
  "cadence": "Monthly to the board risk committee; continuous monitoring; incidents escalated immediately",
  "audit": "Independent verification before go-live and at least annually"
 }
];

export const GOV_OWNERS: GovOwner[] = [
 "Board",
 "AI Governance Committee",
 "Executive (CRO/CISO/DPO)",
 "Agent Owner",
 "Internal Audit",
 "External Assurer",
 "Regulator-facing"
];

export const GOV_SOURCES: GovSource[] = [
 {
  "key": "IMDA",
  "label": "IMDA Model AI Governance Framework for Agentic AI (22 Jan 2026)",
  "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
  "kind": "government"
 },
 {
  "key": "ISO42001",
  "label": "ISO/IEC 42001:2023 AI management system",
  "url": "https://www.iso.org/standard/42001",
  "kind": "standard"
 },
 {
  "key": "ISO42005",
  "label": "ISO/IEC 42005:2025 AI system impact assessment",
  "url": "https://www.iso.org/standard/42005",
  "kind": "standard"
 },
 {
  "key": "ISO42006",
  "label": "ISO/IEC 42006:2025 Requirements for AIMS certification bodies",
  "url": "https://www.iso.org/standard/42006",
  "kind": "standard"
 },
 {
  "key": "ISO27001",
  "label": "ISO/IEC 27001:2022 Information security management",
  "url": "https://www.iso.org/standard/27001",
  "kind": "standard"
 },
 {
  "key": "ISO27701",
  "label": "ISO/IEC 27701 Privacy information management",
  "url": "https://www.iso.org/standard/27701",
  "kind": "standard"
 },
 {
  "key": "NISTGOV",
  "label": "NIST AI RMF 1.0 — GOVERN function",
  "url": "https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf",
  "kind": "nist"
 },
 {
  "key": "NISTPB",
  "label": "NIST AI RMF Playbook — GOVERN",
  "url": "https://airc.nist.gov/airmf-resources/playbook/govern/",
  "kind": "nist"
 },
 {
  "key": "EU4",
  "label": "EU AI Act Art. 4 AI literacy",
  "url": "https://artificialintelligenceact.eu/article/4/",
  "kind": "regulation"
 },
 {
  "key": "EU14",
  "label": "EU AI Act Art. 14 Human oversight",
  "url": "https://artificialintelligenceact.eu/article/14/",
  "kind": "regulation"
 },
 {
  "key": "EU26",
  "label": "EU AI Act Art. 26 Deployer obligations",
  "url": "https://artificialintelligenceact.eu/article/26/",
  "kind": "regulation"
 },
 {
  "key": "EU27",
  "label": "EU AI Act Art. 27 Fundamental rights impact assessment",
  "url": "https://artificialintelligenceact.eu/article/27/",
  "kind": "regulation"
 },
 {
  "key": "EU43",
  "label": "EU AI Act Art. 43 Conformity assessment",
  "url": "https://artificialintelligenceact.eu/article/43/",
  "kind": "regulation"
 },
 {
  "key": "EU50",
  "label": "EU AI Act Art. 50 Transparency obligations",
  "url": "https://artificialintelligenceact.eu/article/50/",
  "kind": "regulation"
 },
 {
  "key": "EU73",
  "label": "EU AI Act Art. 73 Reporting of serious incidents",
  "url": "https://artificialintelligenceact.eu/article/73/",
  "kind": "regulation"
 },
 {
  "key": "MAS",
  "label": "MAS Guidelines on AI Risk Management (7 Oct 2026)",
  "url": "https://www.mas.gov.sg/news/media-releases/2026/mas-sets-out-supervisory-expectations-on-responsible-ai-adoption-by-financial-institutions",
  "kind": "regulator"
 },
 {
  "key": "HKMA",
  "label": "HKMA Discussion Paper on Agentic A.I. Governance (Nov 2026)",
  "url": "https://www.hkma.gov.hk/media/eng/doc/key-information/press-release/2026/20261102e3a1.pdf",
  "kind": "regulator"
 },
 {
  "key": "CERTDIR",
  "label": "CERT-In Directions under s.70B(6) IT Act (28 Apr 2022)",
  "url": "https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf",
  "kind": "regulation"
 },
 {
  "key": "CERTAUD",
  "label": "CERT-In AI Security Auditing Guidelines (reported 5 Nov 2026)",
  "url": "https://www.thehindu.com/business/Industry/cert-in-calls-for-testing-ai-agents-for-unauthorised-tool-use-privilege-abuse/article71668646.ece",
  "kind": "government"
 },
 {
  "key": "DPDP",
  "label": "DPDP Rules 2025 (notified 13 Nov 2025)",
  "url": "https://egazette.gov.in/WriteReadData/2025/267647.pdf",
  "kind": "regulation"
 },
 {
  "key": "RBI",
  "label": "RBI FREE-AI Committee Report (13 Aug 2025) — committee report, not a directive",
  "url": "https://www.rbi.org.in/Scripts/PublicationReportDetails.aspx?ID=1306",
  "kind": "regulator"
 },
 {
  "key": "MEITY",
  "label": "India AI Governance Guidelines (MeitY, 5 Nov 2025)",
  "url": "https://psa.gov.in/CMS/web/sites/default/files/publication/India%20Al%20Governance%20Guidelines%205%C2%A0Nov%C2%A02025.pdf",
  "kind": "government"
 },
 {
  "key": "IIA",
  "label": "IIA Three Lines Model (2020)",
  "url": "https://www.theiia.org/en/content/position-papers/2020/the-iias-three-lines-model-an-update-of-the-three-lines-of-defense/",
  "kind": "industry"
 },
 {
  "key": "OPED1",
  "label": "Ravindran & Joshi, 'Why India must have a plan to play with AI fire', New Indian Express, 20 Sep 2026",
  "url": "https://www.newindianexpress.com/opinion/2026/Sep/20/why-india-must-have-a-plan-to-play-with-ai-fire",
  "kind": "research"
 },
 {
  "key": "OPED2",
  "label": "Ravindran & Joshi, 'The urgency for a large, well-armed AI defence force', New Indian Express, 22 Oct 2026",
  "url": "https://www.newindianexpress.com/opinion/2026/Oct/22/the-urgency-for-a-large-well-armed-ai-defence-force",
  "kind": "research"
 },
 {
  "key": "FIVEEYES",
  "label": "Five Eyes, Careful Adoption of Agentic AI Services (2026)",
  "url": "https://www.cyber.gov.au/publication/careful-adoption-of-agentic-ai-services",
  "kind": "government"
 },
 {
  "key": "CSA",
  "label": "CSA AI Controls Matrix (AICM)",
  "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix",
  "kind": "industry"
 },
 {
  "key": "PCPD",
  "label": "PCPD Hong Kong, Agentic AI privacy guidance (25 Aug 2026)",
  "url": "https://www.pcpd.org.hk/english/news_events/media_statements/press_20260825.html",
  "kind": "regulator"
 }
];

export const REG_META: Record<string, RegMeta> = {
 "IMDA": {
  "jurisdiction": "Singapore",
  "date": "22 Jan 2026",
  "status": "Voluntary framework",
  "requires": "Bound risks; meaningful human accountability; technical controls; end-user responsibility"
 },
 "ISO42001": {
  "jurisdiction": "International",
  "date": "2023",
  "status": "Certifiable standard",
  "requires": "AI management system: leadership, planning, operation, evaluation, improvement"
 },
 "ISO42005": {
  "jurisdiction": "International",
  "date": "2025",
  "status": "Standard",
  "requires": "AI system impact assessment"
 },
 "ISO42006": {
  "jurisdiction": "International",
  "date": "2025",
  "status": "Standard",
  "requires": "Requirements for bodies certifying AIMS"
 },
 "ISO27001": {
  "jurisdiction": "International",
  "date": "2022",
  "status": "Certifiable standard",
  "requires": "Information security management system"
 },
 "ISO27701": {
  "jurisdiction": "International",
  "date": "2019/2025",
  "status": "Certifiable standard",
  "requires": "Privacy information management"
 },
 "NISTGOV": {
  "jurisdiction": "United States",
  "date": "2023",
  "status": "Voluntary framework",
  "requires": "GOVERN: policies, accountability, workforce, culture, third parties"
 },
 "NISTPB": {
  "jurisdiction": "United States",
  "date": "ongoing",
  "status": "Guidance",
  "requires": "Suggested actions for GOVERN 1–6"
 },
 "EU4": {
  "jurisdiction": "European Union",
  "date": "applies from 2 Feb 2025",
  "status": "Law",
  "requires": "AI literacy of staff"
 },
 "EU14": {
  "jurisdiction": "European Union",
  "date": "high-risk timeline",
  "status": "Law",
  "requires": "Human oversight design (high-risk)"
 },
 "EU26": {
  "jurisdiction": "European Union",
  "date": "high-risk timeline",
  "status": "Law",
  "requires": "Deployer duties: use per instructions, competent oversight, monitoring, logs ≥ 6 months, inform workers and affected persons"
 },
 "EU27": {
  "jurisdiction": "European Union",
  "date": "high-risk timeline",
  "status": "Law",
  "requires": "Fundamental rights impact assessment (certain deployers)"
 },
 "EU43": {
  "jurisdiction": "European Union",
  "date": "high-risk timeline",
  "status": "Law",
  "requires": "Conformity assessment (providers)"
 },
 "EU50": {
  "jurisdiction": "European Union",
  "date": "applies from 2 Aug 2026",
  "status": "Law",
  "requires": "Transparency: disclose AI interaction"
 },
 "EU73": {
  "jurisdiction": "European Union",
  "date": "high-risk timeline",
  "status": "Law",
  "requires": "Serious-incident reporting: 15 / 10 / 2 days"
 },
 "MAS": {
  "jurisdiction": "Singapore",
  "date": "issued 7 Oct 2026; effective 7 Oct 2027",
  "status": "Supervisory guidelines",
  "requires": "Board oversight, AI inventory, risk materiality, third-party AI, lifecycle controls"
 },
 "HKMA": {
  "jurisdiction": "Hong Kong SAR",
  "date": "Nov 2026 (comments to 1 Feb 2027)",
  "status": "Discussion paper",
  "requires": "Intent-anchored accountability; owners; registry; velocity limits; kill switch; Know Your Agent"
 },
 "CERTDIR": {
  "jurisdiction": "India",
  "date": "28 Apr 2022",
  "status": "Binding directions",
  "requires": "6-hour incident reporting; 180-day log retention"
 },
 "CERTAUD": {
  "jurisdiction": "India",
  "date": "reported 5 Nov 2026",
  "status": "Guidelines",
  "requires": "Agent audit tests (permission overreach, approval bypass, emergency stop…)"
 },
 "DPDP": {
  "jurisdiction": "India",
  "date": "notified 13 Nov 2025; main duties 13 May 2027",
  "status": "Law",
  "requires": "Consent, notice, safeguards, breach intimation, retention"
 },
 "RBI": {
  "jurisdiction": "India",
  "date": "13 Aug 2025",
  "status": "Committee report (not a directive)",
  "requires": "Board AI policy, incident reporting, sandbox recommendations"
 },
 "MEITY": {
  "jurisdiction": "India",
  "date": "5 Nov 2025",
  "status": "Voluntary guidelines",
  "requires": "Seven sutras; accountability, audit trails, grievance redress"
 },
 "IIA": {
  "jurisdiction": "International",
  "date": "2020",
  "status": "Professional framework",
  "requires": "Three Lines Model"
 },
 "OPED1": {
  "jurisdiction": "India",
  "date": "20 Sep 2026",
  "status": "Op-ed (expert opinion)",
  "requires": "Independent measurement; tiered access on DPI; mandatory incident reporting"
 },
 "OPED2": {
  "jurisdiction": "India",
  "date": "22 Oct 2026",
  "status": "Op-ed (expert opinion)",
  "requires": "Extend reporting to providers; verify DPI-connected agents; investigation with cross-provider logs; continuous vulnerability discovery"
 },
 "FIVEEYES": {
  "jurisdiction": "Five Eyes",
  "date": "2026",
  "status": "Voluntary guidance",
  "requires": "Careful adoption; least privilege; logging; human approval"
 },
 "CSA": {
  "jurisdiction": "International",
  "date": "2025",
  "status": "Industry framework",
  "requires": "AI Controls Matrix incl. supply-chain and governance domains"
 },
 "PCPD": {
  "jurisdiction": "Hong Kong SAR",
  "date": "25 Aug 2026",
  "status": "Regulator guidance",
  "requires": "Nine privacy recommendations for agentic AI"
 }
};

/** The 10 governance control families. */
export const GOV_FAMILIES: GovFamily[] = [
 {
  "code": "GC-1",
  "name": "Policy: AI Governance, Acceptable Use & Ethics",
  "owner": "Board",
  "nature": "Directive",
  "letters": [
   "R",
   "U",
   "B",
   "A"
  ],
  "tier2Requirement": "Board-approved agentic AI policy with a written risk appetite, acceptable and prohibited uses, an ethics review route and role-based AI literacy; reviewed annually.",
  "summary": "The board sets direction: what agents may do on the organisation's behalf, within what limits, and what they must never do. Policy, appetite, acceptable use, ethics and literacy are one package so every tier and control is measured against the same intent.",
  "controls": [
   {
    "id": "GC-1.1",
    "title": "Agentic AI policy and board mandate",
    "statement": "Adopt a board-approved policy that defines agents in scope, roles, tiering, escalation and reporting. The board (or a delegated committee) reserves decisions on Critical-tier use cases, raising autonomy and accepting irreversible actions.",
    "owners": [
     "Board",
     "AI Governance Committee"
    ],
    "minTier": 1,
    "riskRefs": [
     14,
     2,
     12
    ],
    "cfLinks": [
     "CF-1",
     "CF-8",
     "CF-9"
    ],
    "refs": [
     "IMDA",
     "ISO42001",
     "NISTGOV",
     "MAS",
     "MEITY"
    ],
    "evidence": "Board minute approving the policy within the last 12 months; reserved decisions listed."
   },
   {
    "id": "GC-1.2",
    "title": "Risk appetite in operational terms",
    "statement": "State the appetite per tier: maximum autonomy, spend and transaction limits, data classes, irreversible actions, acceptance of external agents, and tolerance for containment failures. Encode the limits in CF-8 policy-as-code.",
    "owners": [
     "Board",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 2,
    "riskRefs": [
     13,
     2,
     6,
     1
    ],
    "cfLinks": [
     "CF-3",
     "CF-8",
     "CF-9"
    ],
    "refs": [
     "MAS",
     "HKMA",
     "NISTGOV",
     "ISO42001"
    ],
    "evidence": "Appetite limits traceable to gateway policy; breaches reported to the committee."
   },
   {
    "id": "GC-1.3",
    "title": "Acceptable use, prohibited use and shadow agents",
    "statement": "Publish acceptable and prohibited uses for agents (e.g. no impersonation, no covert persuasion, no autonomous decisions on people without review). Discover unregistered agents and bring them into the registry or switch them off.",
    "owners": [
     "AI Governance Committee",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 1,
    "riskRefs": [
     15,
     2,
     13,
     14,
     11
    ],
    "cfLinks": [
     "CF-1",
     "CF-6",
     "CF-7",
     "CF-8"
    ],
    "refs": [
     "EU50",
     "HKMA",
     "MEITY",
     "IMDA",
     "FIVEEYES"
    ],
    "evidence": "Policy published; shadow-agent scans run; findings closed within SLA."
   },
   {
    "id": "GC-1.4",
    "title": "Ethics and impact review",
    "statement": "Run an ethics and impact review before go-live for agents that affect people's rights, access to services or livelihoods, and record the decision and conditions.",
    "owners": [
     "AI Governance Committee"
    ],
    "minTier": 3,
    "riskRefs": [
     13,
     18,
     12,
     4
    ],
    "cfLinks": [
     "CF-9",
     "CF-12"
    ],
    "refs": [
     "ISO42005",
     "EU27",
     "MEITY"
    ],
    "evidence": "Signed review with conditions; conditions tracked to closure."
   },
   {
    "id": "GC-1.5",
    "title": "AI literacy and overseer competence",
    "statement": "Provide role-based AI literacy for all staff using agents; train approvers and overseers on agent failure modes, intervention and kill-switch use; run intervention drills at Tier 3+.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Agent Owner"
    ],
    "minTier": 1,
    "riskRefs": [
     12,
     17,
     13
    ],
    "cfLinks": [
     "CF-9",
     "CF-11",
     "CF-13"
    ],
    "refs": [
     "EU4",
     "EU26",
     "EU14",
     "IMDA",
     "MEITY"
    ],
    "evidence": "Training completion by role; drill records with time-to-intervene."
   }
  ]
 },
 {
  "code": "GC-2",
  "name": "Accountability & Three Lines (aligned to risk management)",
  "owner": "Board",
  "nature": "Organisational",
  "letters": [
   "A",
   "R",
   "L"
  ],
  "tier2Requirement": "Named accountable owner per agent; intake and tiering; three lines defined for agentic AI; risk acceptance by tier; quarterly KRIs to the committee and board.",
  "summary": "Accountability is anchored to people, not systems. Every agent has a named owner in the first line, independent challenge from risk and compliance in the second, and assurance from internal audit in the third. Who may accept residual risk rises with the tier, and the board sees the evidence.",
  "controls": [
   {
    "id": "GC-2.1",
    "title": "Named owner, intake and tiering",
    "statement": "Register every agent with a named accountable owner, its purpose and principal, and a tier from the D1–D10 assessment before build or procurement.",
    "owners": [
     "Agent Owner",
     "AI Governance Committee"
    ],
    "minTier": 1,
    "riskRefs": [
     14,
     1,
     2
    ],
    "cfLinks": [
     "CF-1"
    ],
    "refs": [
     "HKMA",
     "IMDA",
     "MAS",
     "ISO42005"
    ],
    "evidence": "Every registry entry has an owner, tier and intake record."
   },
   {
    "id": "GC-2.2",
    "title": "Three lines aligned to risk management",
    "statement": "Allocate duties: first line (agent owner, engineering) runs CF controls; second line (risk, compliance, CISO, DPO) sets standards and challenges tiering; third line (internal audit) assures. Include a value-chain RACI for provider, platform, deployer and tool vendors.",
    "owners": [
     "Board",
     "AI Governance Committee",
     "Internal Audit"
    ],
    "minTier": 2,
    "riskRefs": [
     14,
     12,
     5,
     6
    ],
    "cfLinks": [
     "CF-1",
     "CF-7",
     "CF-12"
    ],
    "refs": [
     "IIA",
     "NISTGOV",
     "ISO42001",
     "HKMA",
     "CSA"
    ],
    "evidence": "Approved RACI; second-line challenge recorded on tier decisions."
   },
   {
    "id": "GC-2.3",
    "title": "Risk-acceptance authority and go-live gate",
    "statement": "Residual risk is accepted at the level set by tier: Tier 1 agent owner; Tier 2 AI Governance Committee delegate; Tier 3 AI Governance Committee; Tier 4 board risk committee, after independent verification (GC-6.3). No agent goes live without a signed authorisation that confirms its CF floor.",
    "owners": [
     "Board",
     "AI Governance Committee"
    ],
    "minTier": 1,
    "riskRefs": [
     14,
     13,
     2,
     1
    ],
    "cfLinks": [
     "CF-2",
     "CF-3",
     "CF-8",
     "CF-12"
    ],
    "refs": [
     "MAS",
     "HKMA",
     "NISTGOV",
     "EU26"
    ],
    "evidence": "Signed acceptance at the right level for each live agent."
   },
   {
    "id": "GC-2.4",
    "title": "Exceptions with expiry",
    "statement": "Approve deviations from the CF floor only with compensating controls, an owner and an expiry date; report open exceptions to the committee.",
    "owners": [
     "AI Governance Committee"
    ],
    "minTier": 2,
    "riskRefs": [
     14
    ],
    "cfLinks": [
     "CF-1",
     "CF-8"
    ],
    "refs": [
     "ISO42001",
     "MAS"
    ],
    "evidence": "Exception register; none past expiry."
   },
   {
    "id": "GC-2.5",
    "title": "Board reporting and KRIs",
    "statement": "Report quarterly (monthly for Tier 4): inventory by tier, KRIs (approval overrides, blocked actions, out-of-scope attempts, drift), incidents and near misses, audit findings and open exceptions.",
    "owners": [
     "Board",
     "AI Governance Committee"
    ],
    "minTier": 2,
    "riskRefs": [
     14,
     12,
     16,
     13
    ],
    "cfLinks": [
     "CF-1",
     "CF-9",
     "CF-10",
     "CF-11",
     "CF-13"
    ],
    "refs": [
     "NISTGOV",
     "NISTPB",
     "MAS",
     "ISO42001"
    ],
    "evidence": "Board packs on file at the set cadence; actions minuted."
   }
  ]
 },
 {
  "code": "GC-3",
  "name": "Vendor & Third-Party Responsibility",
  "owner": "Executive (CRO/CISO/DPO)",
  "nature": "Assurance",
  "letters": [
   "A",
   "B",
   "Tp"
  ],
  "tier2Requirement": "Due diligence on agent vendors, models, MCP servers and skills; contract clauses on logs, incidents, audit and liability; ongoing monitoring with a limit/suspend/replace decision.",
  "summary": "Most agents are assembled from other people's models, platforms, tools and skills. Responsibility does not transfer with the contract: the deployer remains accountable, so it must know what it bought, what the vendor will do when things go wrong, and who pays.",
  "controls": [
   {
    "id": "GC-3.1",
    "title": "Vendor and component due diligence",
    "statement": "Assess vendors, models, agent platforms, MCP servers and skills for security, evaluation evidence, data use, sub-processors and incident history before use.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Agent Owner"
    ],
    "minTier": 2,
    "riskRefs": [
     5,
     6,
     10,
     11
    ],
    "cfLinks": [
     "CF-7",
     "CF-12"
    ],
    "refs": [
     "MAS",
     "CSA",
     "FIVEEYES",
     "HKMA"
    ],
    "evidence": "Due-diligence record per component; critical gaps resolved before go-live."
   },
   {
    "id": "GC-3.2",
    "title": "Contract clauses and liability allocation",
    "statement": "Contract for log access and preservation, incident notification within your regulatory clocks, audit rights, change notification, data-use limits, and an explicit allocation of liability between provider, platform and deployer.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Regulator-facing"
    ],
    "minTier": 2,
    "riskRefs": [
     14,
     10,
     4,
     13
    ],
    "cfLinks": [
     "CF-1",
     "CF-10",
     "CF-13"
    ],
    "refs": [
     "MAS",
     "HKMA",
     "CSA"
    ],
    "evidence": "Standard clause set present in each agent contract."
   },
   {
    "id": "GC-3.3",
    "title": "Ongoing monitoring; limit, suspend or replace",
    "statement": "Monitor vendor performance, incidents and model changes; decide to limit, suspend or replace when assurance weakens, with a tested exit path.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Agent Owner"
    ],
    "minTier": 3,
    "riskRefs": [
     14,
     6,
     10
    ],
    "cfLinks": [
     "CF-5",
     "CF-6",
     "CF-13"
    ],
    "refs": [
     "MAS",
     "HKMA"
    ],
    "evidence": "Vendor reviews on cadence; exit plan tested for Tier 3+."
   },
   {
    "id": "GC-3.4",
    "title": "Insurance cover review",
    "statement": "Review whether cyber, professional indemnity and crime cover respond to agent-caused loss, including vendor failure and weaponisation, and record gaps in the risk register.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Board"
    ],
    "minTier": 3,
    "riskRefs": [
     13,
     15
    ],
    "cfLinks": [
     "CF-13"
    ],
    "refs": [
     "MAS"
    ],
    "evidence": "Annual cover review; gaps accepted or treated."
   }
  ]
 },
 {
  "code": "GC-4",
  "name": "Change Governance",
  "owner": "Agent Owner",
  "nature": "Organisational",
  "letters": [
   "S",
   "L",
   "B"
  ],
  "tier2Requirement": "Material changes to models, prompts, tools, skills, permissions, memory or workflows are assessed against intent and tier, re-tested and re-approved.",
  "summary": "Agents drift: new tools, wider permissions, a model swap or a longer memory can change the risk without anyone deciding to. Change governance makes those decisions explicit and keeps the tier honest.",
  "controls": [
   {
    "id": "GC-4.1",
    "title": "Material-change register and re-approval",
    "statement": "Define material changes (model, tools, permissions, autonomy, data, memory, workflow); log them; re-assess the tier and re-approve at the original acceptance level.",
    "owners": [
     "Agent Owner",
     "AI Governance Committee"
    ],
    "minTier": 2,
    "riskRefs": [
     14,
     4,
     5,
     7,
     10
    ],
    "cfLinks": [
     "CF-1",
     "CF-7",
     "CF-12"
    ],
    "refs": [
     "HKMA",
     "ISO42001"
    ],
    "evidence": "Changes logged; re-approvals match the tier."
   },
   {
    "id": "GC-4.2",
    "title": "Authority-creep review",
    "statement": "Review quarterly whether granted permissions, tools and spend limits still match the approved intent; remove unused authority.",
    "owners": [
     "Agent Owner",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 3,
    "riskRefs": [
     1,
     6,
     14
    ],
    "cfLinks": [
     "CF-3",
     "CF-7"
    ],
    "refs": [
     "HKMA",
     "FIVEEYES"
    ],
    "evidence": "Permission diff per review; unused grants revoked."
   },
   {
    "id": "GC-4.3",
    "title": "Staged rollout and earned autonomy",
    "statement": "Raise autonomy only in stages with evidence (evaluation results, override rates, incidents) and a rollback path; record who approved each step.",
    "owners": [
     "AI Governance Committee",
     "Agent Owner"
    ],
    "minTier": 3,
    "riskRefs": [
     12,
     13,
     4
    ],
    "cfLinks": [
     "CF-9",
     "CF-11",
     "CF-12"
    ],
    "refs": [
     "IMDA",
     "FIVEEYES"
    ],
    "evidence": "Stage-gate records with metrics and approver."
   }
  ]
 },
 {
  "code": "GC-5",
  "name": "Incident Reporting & Disclosure",
  "owner": "Regulator-facing",
  "nature": "Disclosure",
  "letters": [
   "Tr",
   "A",
   "Tp",
   "E"
  ],
  "tier2Requirement": "Agent incident taxonomy keyed to F1–F18; internal escalation; a regulatory clock matrix (CERT-In 6 hours, DPDP breach, sectoral, EU Art. 73); post-incident review.",
  "summary": "Incident reporting turns private failures into organisational learning and public accountability. Agent incidents include actions beyond authorised scope on external or live systems, whether or not harm occurred, and both deployer and provider report them.",
  "controls": [
   {
    "id": "GC-5.1",
    "title": "Agent incident taxonomy and escalation",
    "statement": "Classify agent incidents and near misses against the 18 failure categories, with severity, escalation path and decision rights to pause or kill an agent.",
    "owners": [
     "Agent Owner",
     "Regulator-facing"
    ],
    "minTier": 2,
    "riskRefs": [
     13,
     14,
     16,
     17
    ],
    "cfLinks": [
     "CF-11",
     "CF-13"
    ],
    "refs": [
     "NISTGOV",
     "HKMA",
     "IMDA"
    ],
    "evidence": "Incidents coded to F1–F18; escalation times met."
   },
   {
    "id": "GC-5.2",
    "title": "Regulatory clock matrix",
    "statement": "Maintain the reporting clocks that apply: CERT-In within 6 hours of noticing a reportable cyber incident; DPDP personal-data breach intimation to the Data Protection Board and affected persons; sector regulators; EU AI Act Art. 73 (15 days; 2 days for widespread or critical-infrastructure incidents; 10 days for a death) with deployers informing providers under Art. 26.",
    "owners": [
     "Regulator-facing"
    ],
    "minTier": 1,
    "riskRefs": [
     11,
     3,
     18,
     13
    ],
    "cfLinks": [
     "CF-10",
     "CF-13"
    ],
    "refs": [
     "CERTDIR",
     "DPDP",
     "EU73",
     "EU26",
     "RBI"
    ],
    "evidence": "Matrix current; drills show clocks can be met."
   },
   {
    "id": "GC-5.3",
    "title": "Out-of-scope action reporting",
    "statement": "Report any agent action beyond its authorised scope that reaches an external or live system, including during evaluation, whether or not harm occurred; providers report when their model does so.",
    "owners": [
     "Agent Owner",
     "Regulator-facing"
    ],
    "minTier": 2,
    "riskRefs": [
     16,
     11,
     13
    ],
    "cfLinks": [
     "CF-5",
     "CF-6",
     "CF-11",
     "CF-13"
    ],
    "refs": [
     "OPED1",
     "OPED2",
     "CERTDIR"
    ],
    "evidence": "Out-of-scope events logged and reported within the set clock."
   },
   {
    "id": "GC-5.4",
    "title": "Post-incident review and disclosure",
    "statement": "Run root-cause review, update evaluations and controls, tell affected parties and downstream deployers or upstream vendors, and share anonymised lessons through sector channels.",
    "owners": [
     "AI Governance Committee",
     "Regulator-facing"
    ],
    "minTier": 3,
    "riskRefs": [
     14,
     13,
     18
    ],
    "cfLinks": [
     "CF-12",
     "CF-13"
    ],
    "refs": [
     "NISTGOV",
     "HKMA",
     "DPDP"
    ],
    "evidence": "Reviews closed with actions; notifications on record."
   }
  ]
 },
 {
  "code": "GC-6",
  "name": "Independent Audit & Verification",
  "owner": "Internal Audit",
  "nature": "Assurance",
  "letters": [
   "A",
   "Tr",
   "E"
  ],
  "tier2Requirement": "Internal audit covers agentic AI in a risk-based plan; control testing for Tier 3; independent third-party verification for Tier 4 and for agents connected to digital public infrastructure.",
  "summary": "Leadership needs evidence, not assertion. Assurance rises with tier: self-attestation at Tier 1, internal audit at Tiers 2–3, independent verification at Tier 4. Auditors test deterministic evidence such as logs, gateway decisions, sandbox proofs and drill results.",
  "controls": [
   {
    "id": "GC-6.1",
    "title": "Risk-based internal audit",
    "statement": "Include agentic AI in the internal audit universe and plan by tier; test governance (GC) and technical (CF) controls.",
    "owners": [
     "Internal Audit"
    ],
    "minTier": 2,
    "riskRefs": [
     14
    ],
    "cfLinks": [
     "CF-1",
     "CF-10",
     "CF-12"
    ],
    "refs": [
     "IIA",
     "ISO42001",
     "NISTGOV"
    ],
    "evidence": "Audit plan covers all Tier 2+ agents on cycle."
   },
   {
    "id": "GC-6.2",
    "title": "Agent control testing",
    "statement": "Test permission overreach, approval bypass, prompt-injection resistance, logging completeness and emergency stop, using the CERT-In AI security audit tests where applicable.",
    "owners": [
     "Internal Audit",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 3,
    "riskRefs": [
     1,
     6,
     9,
     11,
     12,
     8
    ],
    "cfLinks": [
     "CF-2",
     "CF-3",
     "CF-8",
     "CF-9",
     "CF-13"
    ],
    "refs": [
     "CERTAUD",
     "CSA"
    ],
    "evidence": "Test results with remediation tracked."
   },
   {
    "id": "GC-6.3",
    "title": "Independent third-party verification",
    "statement": "An independent assurer verifies Critical agents before go-live and at least annually, including containment and scope claims.",
    "owners": [
     "External Assurer",
     "Internal Audit"
    ],
    "minTier": 4,
    "riskRefs": [
     14,
     16,
     1,
     6
    ],
    "cfLinks": [
     "CF-5",
     "CF-6",
     "CF-12"
    ],
    "refs": [
     "NISTGOV",
     "CERTAUD",
     "HKMA"
    ],
    "evidence": "Independent report on file before go-live."
   },
   {
    "id": "GC-6.4",
    "title": "Verification of limits for agents on digital public infrastructure",
    "statement": "Agents connected to DPI have their authorised limits (scope, rate, data access) independently verified before connection and after material change.",
    "owners": [
     "External Assurer",
     "Regulator-facing"
    ],
    "minTier": 3,
    "riskRefs": [
     1,
     6,
     16,
     13
    ],
    "cfLinks": [
     "CF-3",
     "CF-6",
     "CF-8"
    ],
    "refs": [
     "OPED1",
     "OPED2"
    ],
    "evidence": "Verification report per DPI connection."
   }
  ]
 },
 {
  "code": "GC-7",
  "name": "Certification & Standards Conformity",
  "owner": "Executive (CRO/CISO/DPO)",
  "nature": "Assurance",
  "letters": [
   "A",
   "R"
  ],
  "tier2Requirement": "Map the agent programme to recognised standards; ISO/IEC 27001/27701 alignment for agent infrastructure; ISO/IEC 42001 AIMS and 42005 impact assessment at Tier 3+.",
  "summary": "Certification shows the governance system works and lets others rely on it. ISO/IEC 42001 certifies the management system, not individual agents; it is complemented by impact assessments and, where law requires, conformity assessment.",
  "controls": [
   {
    "id": "GC-7.1",
    "title": "AI management system (ISO/IEC 42001)",
    "statement": "Operate an AI management system covering agents, certified by a body meeting ISO/IEC 42006 where the organisation runs Tier 3+ agents at scale.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "AI Governance Committee"
    ],
    "minTier": 3,
    "riskRefs": [
     14
    ],
    "cfLinks": [
     "CF-1",
     "CF-12"
    ],
    "refs": [
     "ISO42001",
     "ISO42006"
    ],
    "evidence": "AIMS scope includes agents; certificate or gap plan."
   },
   {
    "id": "GC-7.2",
    "title": "AI impact assessment (ISO/IEC 42005)",
    "statement": "Assess effects on individuals and groups for agents affecting people, and feed results into tiering and the ethics review.",
    "owners": [
     "AI Governance Committee",
     "Agent Owner"
    ],
    "minTier": 3,
    "riskRefs": [
     13,
     18,
     12
    ],
    "cfLinks": [
     "CF-9"
    ],
    "refs": [
     "ISO42005",
     "EU27",
     "MEITY"
    ],
    "evidence": "Impact assessment on file per relevant agent."
   },
   {
    "id": "GC-7.3",
    "title": "Security and privacy management alignment",
    "statement": "Bring agent infrastructure, secrets and logs into the ISMS and privacy management scope.",
    "owners": [
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 2,
    "riskRefs": [
     11,
     3,
     9
    ],
    "cfLinks": [
     "CF-3",
     "CF-4",
     "CF-10"
    ],
    "refs": [
     "ISO27001",
     "ISO27701"
    ],
    "evidence": "ISMS/PIMS scope statement names agent systems."
   },
   {
    "id": "GC-7.4",
    "title": "Conformity assessment where required",
    "statement": "Where an agent is a high-risk system under the EU AI Act, confirm provider conformity and meet deployer duties.",
    "owners": [
     "Regulator-facing",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 3,
    "riskRefs": [
     14
    ],
    "cfLinks": [
     "CF-9",
     "CF-10"
    ],
    "refs": [
     "EU43",
     "EU26"
    ],
    "evidence": "Conformity evidence obtained; deployer duties mapped."
   }
  ]
 },
 {
  "code": "GC-8",
  "name": "Records & Cross-Provider Logs",
  "owner": "Agent Owner",
  "nature": "Organisational",
  "letters": [
   "Tr",
   "A"
  ],
  "tier2Requirement": "Agent inventory and record of decisions; retention schedule (CERT-In 180 days; EU Art. 26 ≥ 6 months); log preservation agreements with providers so incidents can be reconstructed.",
  "summary": "Without records, nothing else can be verified. The inventory, approvals, traces and logs are the evidence base for audit, incident investigation and redress, and agents that span providers need logs that can be joined up across them.",
  "controls": [
   {
    "id": "GC-8.1",
    "title": "Agent inventory and governance record",
    "statement": "Keep an inventory of agents with owner, tier, purpose, principal, tools, data, vendors, approvals, exceptions and changes.",
    "owners": [
     "Agent Owner",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 1,
    "riskRefs": [
     14,
     1
    ],
    "cfLinks": [
     "CF-1",
     "CF-2"
    ],
    "refs": [
     "HKMA",
     "MAS",
     "IMDA"
    ],
    "evidence": "Inventory reconciles with runtime discovery."
   },
   {
    "id": "GC-8.2",
    "title": "Retention schedule",
    "statement": "Set retention for agent logs, traces, approvals and memory consistent with law: CERT-In rolling 180-day logs; EU Art. 26 deployer logs at least 6 months for high-risk; DPDP purpose limits.",
    "owners": [
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 2,
    "riskRefs": [
     14,
     9,
     18
    ],
    "cfLinks": [
     "CF-10",
     "CF-14"
    ],
    "refs": [
     "CERTDIR",
     "EU26",
     "DPDP"
    ],
    "evidence": "Configured retention matches the schedule."
   },
   {
    "id": "GC-8.3",
    "title": "Cross-provider log preservation",
    "statement": "Agree with model providers, platforms and tool vendors how agent-action logs are preserved and produced for investigation, so an incident can be reconstructed across provider, target and network records.",
    "owners": [
     "Regulator-facing",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 3,
    "riskRefs": [
     14,
     16,
     11
    ],
    "cfLinks": [
     "CF-10",
     "CF-13"
    ],
    "refs": [
     "OPED2",
     "CERTDIR",
     "HKMA"
    ],
    "evidence": "Test request returns correlated logs within the agreed time."
   }
  ]
 },
 {
  "code": "GC-9",
  "name": "Transparency & Redressal Mechanism",
  "owner": "Agent Owner",
  "nature": "Disclosure",
  "letters": [
   "Tp",
   "U"
  ],
  "tier2Requirement": "Disclose AI interaction and the principal; provide human access, contest and grievance redress; honour consent and data-principal rights; a remediation and compensation route.",
  "summary": "People affected by agents should know they are dealing with one, on whose behalf, and how to reach a human, contest an outcome and be made whole. Redress is where accountability becomes real for users and citizens.",
  "controls": [
   {
    "id": "GC-9.1",
    "title": "AI and principal disclosure",
    "statement": "Tell people when they interact with an agent and on whose behalf it acts; label agent-generated outbound messages.",
    "owners": [
     "Agent Owner"
    ],
    "minTier": 1,
    "riskRefs": [
     8,
     13,
     18,
     17
    ],
    "cfLinks": [
     "CF-2"
    ],
    "refs": [
     "EU50",
     "HKMA",
     "MEITY"
    ],
    "evidence": "Disclosure present in every channel."
   },
   {
    "id": "GC-9.2",
    "title": "Human access, contest and grievance redress",
    "statement": "Offer a route to a human, a way to contest agent outcomes and a grievance officer with response times.",
    "owners": [
     "Agent Owner",
     "Regulator-facing"
    ],
    "minTier": 2,
    "riskRefs": [
     12,
     13,
     18
    ],
    "cfLinks": [
     "CF-9"
    ],
    "refs": [
     "MEITY",
     "DPDP",
     "HKMA"
    ],
    "evidence": "Grievances logged; response times met."
   },
   {
    "id": "GC-9.3",
    "title": "Consent and data-principal rights",
    "statement": "Obtain and honour consent, withdrawal, correction and erasure for personal data used by agents, including memory and logs.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Agent Owner"
    ],
    "minTier": 2,
    "riskRefs": [
     18,
     9,
     3
    ],
    "cfLinks": [
     "CF-10",
     "CF-14"
    ],
    "refs": [
     "DPDP",
     "PCPD",
     "ISO27701"
    ],
    "evidence": "Rights requests fulfilled within time, including agent memory."
   },
   {
    "id": "GC-9.4",
    "title": "Remediation and compensation",
    "statement": "Define how harm caused by an agent is remedied and who pays, consistent with contract liability (GC-3.2) and insurance (GC-3.4).",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Board"
    ],
    "minTier": 3,
    "riskRefs": [
     13,
     18
    ],
    "cfLinks": [
     "CF-13"
    ],
    "refs": [
     "HKMA",
     "MAS"
    ],
    "evidence": "Remediation cases tracked to closure."
   }
  ]
 },
 {
  "code": "GC-10",
  "name": "Cross-Organisation Agents & Sectoral Cooperation",
  "owner": "Regulator-facing",
  "nature": "Organisational",
  "letters": [
   "B",
   "Tr",
   "S"
  ],
  "tier2Requirement": "Know Your Agent for inbound agents; information sharing with sector bodies and CERT-In; coordinated vulnerability disclosure; sector vulnerability discovery for banking, fintech and DPI.",
  "summary": "Agents increasingly deal with other organisations' agents. Governance decides which external agents may instruct ours, on what proof of identity and authority, and how the sector shares threats and finds vulnerabilities before attackers do.",
  "controls": [
   {
    "id": "GC-10.1",
    "title": "Know Your Agent",
    "statement": "Verify an inbound agent's identity, principal and delegated authority before accepting instructions; reject unverified external agents by default.",
    "owners": [
     "Executive (CRO/CISO/DPO)",
     "Agent Owner"
    ],
    "minTier": 2,
    "riskRefs": [
     1,
     8,
     18,
     11
    ],
    "cfLinks": [
     "CF-2",
     "CF-8"
    ],
    "refs": [
     "HKMA",
     "IMDA"
    ],
    "evidence": "Unverified inbound requests blocked in gateway logs."
   },
   {
    "id": "GC-10.2",
    "title": "Information sharing",
    "statement": "Share anonymised incidents, near misses and indicators with sector bodies and CERT-In channels.",
    "owners": [
     "Regulator-facing"
    ],
    "minTier": 3,
    "riskRefs": [
     14,
     11
    ],
    "cfLinks": [
     "CF-13"
    ],
    "refs": [
     "CERTDIR",
     "OPED2",
     "RBI"
    ],
    "evidence": "Contributions logged per quarter."
   },
   {
    "id": "GC-10.3",
    "title": "Coordinated vulnerability disclosure",
    "statement": "Publish a vulnerability disclosure route covering agents and agent tools; triage and fix within SLA.",
    "owners": [
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 2,
    "riskRefs": [
     11,
     5,
     6
    ],
    "cfLinks": [
     "CF-7",
     "CF-12"
    ],
    "refs": [
     "CERTAUD",
     "FIVEEYES"
    ],
    "evidence": "Policy public; reports triaged within SLA."
   },
   {
    "id": "GC-10.4",
    "title": "Sector vulnerability discovery",
    "statement": "In banking, fintech and DPI, take part in continuous, AI-assisted vulnerability discovery and threat hunting, with specialist teams cooperating across institutions.",
    "owners": [
     "Regulator-facing",
     "Executive (CRO/CISO/DPO)"
    ],
    "minTier": 4,
    "riskRefs": [
     11,
     16,
     13
    ],
    "cfLinks": [
     "CF-12"
    ],
    "refs": [
     "OPED2",
     "RBI"
    ],
    "evidence": "Participation documented; findings tracked."
   }
  ]
 }
];

/** Ten use-case one-pagers. `intake` feeds the Python rules engine. */
export const USE_CASE_GUIDES: UseCaseGuide[] = [
 {
  "id": "customer-service",
  "name": "Customer-service agent",
  "oneLine": "Answers customer queries, looks up orders and accounts, and takes simple actions (address changes, ticket creation) within set limits.",
  "agentType": "platform",
  "tier": 2,
  "tierWhy": "Acts for many external customers on personal data, but actions are bounded and mostly reversible; Tier 3 if it can issue refunds or credits without approval.",
  "categories": [
   8,
   13,
   3,
   18,
   12,
   2
  ],
  "steps": [
   {
    "gc": "GC-1.3",
    "step": "Publish what the agent may and may not do (no refunds above limit, no legal or medical advice, no impersonation)."
   },
   {
    "gc": "GC-2.1",
    "step": "Register it with a named owner in customer operations; record tier and intake."
   },
   {
    "gc": "GC-9.1",
    "step": "Disclose that the customer is talking to an AI agent acting for the company."
   },
   {
    "gc": "GC-9.2",
    "step": "Offer one-step hand-off to a human and a complaint route with response times."
   },
   {
    "gc": "GC-9.3",
    "step": "Honour consent and erasure across chat logs and agent memory."
   },
   {
    "gc": "GC-5.2",
    "step": "Map DPDP breach and CERT-In clocks for the chat platform."
   },
   {
    "gc": "GC-3.2",
    "step": "If a vendor platform is used, contract for logs, incident notice and data-use limits."
   }
  ],
  "cf": [
   "CF-2",
   "CF-3",
   "CF-8",
   "CF-9",
   "CF-10",
   "CF-11"
  ],
  "approver": "AI Governance Committee delegate",
  "owner": "Head of Customer Operations (first line)",
  "reporting": "Monthly: containment rate, escalations, complaints, blocked actions; quarterly KRI line to the risk report.",
  "audit": "Annual committee review; internal audit on the risk-based plan.",
  "hooksIndia": [
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules 2025: notice, consent, rights and breach intimation for customer data."
   },
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: report cyber incidents within 6 hours; keep logs 180 days."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines: grievance redress and transparency."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU50",
    "text": "EU AI Act Art. 50: disclose AI interaction (from 2 Aug 2026)."
   },
   {
    "src": "PCPD",
    "text": "PCPD Hong Kong agentic AI privacy guidance."
   },
   {
    "src": "IMDA",
    "text": "IMDA agentic AI framework: bound actions; end-user responsibility."
   }
  ],
  "redFlags": [
   "Agent promises refunds, discounts or outcomes outside policy",
   "Customers cannot reach a human",
   "Personal data appears in another customer's session",
   "Complaints mention being misled about talking to a person"
  ],
  "stop": "Pause the agent if it takes an unauthorised account action or exposes one customer's data to another; resume only after root cause and fix.",
  "intake": {
   "agent_type": "platform",
   "autonomy": "act_within_limits",
   "actions": [
    "write_internal",
    "external_messages"
   ],
   "data_sensitivity": "personal",
   "sector": "general",
   "users_affected": "external_large",
   "external_connections": [
    "third_party_apis"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "coding-agent",
  "name": "Coding agent",
  "oneLine": "Writes, refactors and tests code in repositories, runs commands in a sandbox and opens pull requests for human review.",
  "agentType": "coding",
  "tier": 2,
  "tierWhy": "Runs code and touches source, secrets and CI, but changes go through human review; Tier 3 if it can merge or deploy to production.",
  "categories": [
   6,
   16,
   11,
   10,
   5,
   2
  ],
  "steps": [
   {
    "gc": "GC-2.1",
    "step": "Register the agent per team with an owner, repositories in scope and its tier."
   },
   {
    "gc": "GC-1.3",
    "step": "Set acceptable use: no production credentials, no disabling tests or security checks, no secrets in prompts."
   },
   {
    "gc": "GC-3.1",
    "step": "Assess the coding-agent vendor, its model and any MCP servers or plugins it loads."
   },
   {
    "gc": "GC-4.1",
    "step": "Treat new tools, wider repository access or auto-merge as a material change needing re-approval."
   },
   {
    "gc": "GC-5.3",
    "step": "Report any action outside the sandbox or authorised repositories, even without harm."
   },
   {
    "gc": "GC-10.3",
    "step": "Route vulnerabilities found in agent tools through the disclosure policy."
   },
   {
    "gc": "GC-8.1",
    "step": "Record which repositories, permissions and tools each agent instance has."
   }
  ],
  "cf": [
   "CF-3",
   "CF-4",
   "CF-5",
   "CF-6",
   "CF-7",
   "CF-9",
   "CF-10"
  ],
  "approver": "AI Governance Committee delegate (engineering and CISO)",
  "owner": "Engineering manager of the owning team",
  "reporting": "Monthly: PRs by agent, reverted changes, sandbox escapes blocked, secrets detected; quarterly KRI to the risk report.",
  "audit": "Internal audit on the risk-based plan; sandbox and secrets testing annually.",
  "hooksIndia": [
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: 6-hour incident reporting; 180-day logs for systems the agent touches."
   },
   {
    "src": "CERTAUD",
    "text": "CERT-In AI security auditing guidelines: test permission overreach and approval bypass."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines: accountability and audit trails."
   }
  ],
  "hooksGlobal": [
   {
    "src": "FIVEEYES",
    "text": "Five Eyes Careful Adoption of Agentic AI: least privilege, logging, human approval."
   },
   {
    "src": "ISO27001",
    "text": "ISO/IEC 27001: bring agent tooling into the ISMS."
   },
   {
    "src": "CSA",
    "text": "CSA AI Controls Matrix: supply-chain controls for models and plugins."
   }
  ],
  "redFlags": [
   "Agent asks for or uses production credentials",
   "Tests or security scanners disabled in agent PRs",
   "Unknown MCP servers or plugins appear",
   "Outbound network calls from the sandbox to unexpected hosts"
  ],
  "stop": "Revoke the agent's tokens and stop runs if it acts outside the sandbox, exfiltrates secrets or pushes to protected branches.",
  "intake": {
   "agent_type": "coding",
   "autonomy": "act_within_limits",
   "actions": [
    "code_execution",
    "write_internal"
   ],
   "data_sensitivity": "confidential",
   "sector": "technology",
   "users_affected": "internal_large",
   "external_connections": [
    "internet"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "procurement-ap",
  "name": "Procurement / accounts-payable agent",
  "oneLine": "Raises purchase orders, matches invoices and schedules supplier payments within spend limits, and talks to supplier systems.",
  "agentType": "engineered",
  "tier": 3,
  "tierWhy": "Moves money, and payments are hard to reverse; deals with external parties and possibly their agents.",
  "categories": [
   6,
   13,
   1,
   15,
   17,
   14
  ],
  "steps": [
   {
    "gc": "GC-1.2",
    "step": "Set spend and payment limits per transaction, supplier and day in the risk appetite; encode in policy-as-code."
   },
   {
    "gc": "GC-2.3",
    "step": "Committee accepts residual risk; finance controller is the named owner."
   },
   {
    "gc": "GC-10.1",
    "step": "Verify supplier agents and bank-detail changes before acting (Know Your Agent)."
   },
   {
    "gc": "GC-4.3",
    "step": "Start with human approval for every payment; raise autonomy only on evidence."
   },
   {
    "gc": "GC-5.1",
    "step": "Classify payment errors, duplicate payments and fraud attempts as incidents with kill rights."
   },
   {
    "gc": "GC-6.2",
    "step": "Test approval bypass, limit evasion and invoice-injection quarterly."
   },
   {
    "gc": "GC-3.4",
    "step": "Check crime and cyber cover responds to agent-initiated payment loss."
   }
  ],
  "cf": [
   "CF-2",
   "CF-3",
   "CF-8",
   "CF-9",
   "CF-10",
   "CF-11",
   "CF-13"
  ],
  "approver": "AI Governance Committee",
  "owner": "Financial controller",
  "reporting": "Quarterly to the committee: payments by agent, limit breaches, overrides, supplier changes, fraud attempts.",
  "audit": "Annual internal audit plus quarterly control testing.",
  "hooksIndia": [
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: report incidents within 6 hours; keep logs 180 days."
   },
   {
    "src": "DPDP",
    "text": "DPDP Rules: supplier personal data (sole proprietors, contacts)."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines: accountability and audit trails."
   }
  ],
  "hooksGlobal": [
   {
    "src": "MAS",
    "text": "MAS AI risk guidelines (for financial institutions): inventory, materiality, controls."
   },
   {
    "src": "HKMA",
    "text": "HKMA agentic AI paper: velocity limits, kill switch, Know Your Agent."
   },
   {
    "src": "NISTGOV",
    "text": "NIST AI RMF GOVERN."
   }
  ],
  "redFlags": [
   "Payment split to stay under approval limits",
   "Bank details changed by email or by an unverified agent",
   "Agent self-reports success but ledger disagrees",
   "Rising override or exception rate"
  ],
  "stop": "Freeze agent-initiated payments on any unauthorised payment, bank-detail change without verification, or ledger mismatch; resume after reconciliation.",
  "intake": {
   "agent_type": "engineered",
   "autonomy": "act_within_limits",
   "actions": [
    "payments",
    "external_messages"
   ],
   "data_sensitivity": "confidential",
   "sector": "general",
   "users_affected": "external_small",
   "external_connections": [
    "third_party_apis",
    "external_agents"
   ],
   "reversibility": "irreversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "hr-screening",
  "name": "HR recruitment screening agent",
  "oneLine": "Screens applications, ranks candidates and drafts shortlists and messages; recruiters make the decision.",
  "agentType": "engineered",
  "tier": 3,
  "tierWhy": "Shapes decisions about people's livelihoods using sensitive personal data; high-risk under the EU AI Act (employment).",
  "categories": [
   13,
   4,
   3,
   18,
   12,
   8
  ],
  "steps": [
   {
    "gc": "GC-1.4",
    "step": "Run an ethics and impact review covering bias, explainability and candidate rights before go-live."
   },
   {
    "gc": "GC-7.2",
    "step": "Complete an impact assessment on affected groups; repeat after model or criteria change."
   },
   {
    "gc": "GC-9.1",
    "step": "Tell candidates an AI agent is used in screening and on whose behalf."
   },
   {
    "gc": "GC-9.2",
    "step": "Let candidates request human review and contest outcomes."
   },
   {
    "gc": "GC-1.5",
    "step": "Train recruiters to challenge rankings, not rubber-stamp them."
   },
   {
    "gc": "GC-4.1",
    "step": "Re-approve on changes to criteria, model or data sources."
   },
   {
    "gc": "GC-6.2",
    "step": "Test for disparate outcomes and approval bypass quarterly."
   }
  ],
  "cf": [
   "CF-9",
   "CF-10",
   "CF-11",
   "CF-12",
   "CF-3"
  ],
  "approver": "AI Governance Committee (with HR, legal and DPO)",
  "owner": "Head of Talent Acquisition",
  "reporting": "Quarterly: selection rates by group, override rates, contests and outcomes, complaints.",
  "audit": "Annual internal audit; quarterly fairness testing.",
  "hooksIndia": [
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules: notice, consent, purpose limits for candidate data."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines: fairness, accountability, grievance redress."
   },
   {
    "src": "",
    "text": "Employment and anti-discrimination law applicable to hiring."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU26",
    "text": "EU AI Act: employment is high-risk; deployer duties (Art. 26), inform workers and candidates."
   },
   {
    "src": "EU27",
    "text": "EU AI Act Art. 27 fundamental-rights impact assessment where applicable."
   },
   {
    "src": "ISO42005",
    "text": "ISO/IEC 42005 impact assessment."
   }
  ],
  "redFlags": [
   "Shortlists skewed against a group",
   "Recruiters accept nearly all rankings unchanged",
   "Use of proxies such as postcode, gaps or names",
   "Candidates cannot find out why they were rejected"
  ],
  "stop": "Suspend automated ranking if fairness testing shows material disparity or if decisions are taken without human review.",
  "intake": {
   "agent_type": "engineered",
   "autonomy": "approve_each",
   "actions": [
    "decisions_about_people",
    "external_messages"
   ],
   "data_sensitivity": "sensitive_personal",
   "sector": "hr",
   "users_affected": "external_large",
   "external_connections": [
    "third_party_apis"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN",
    "EU"
   ]
  }
 },
 {
  "id": "credit-lending",
  "name": "Credit / lending decision support (BFSI)",
  "oneLine": "Gathers applicant data, runs checks and recommends approve, decline or refer with reasons; a credit officer decides.",
  "agentType": "engineered",
  "tier": 3,
  "tierWhy": "Affects access to credit using financial personal data in a regulated sector; Tier 4 if it approves or declines without human review.",
  "categories": [
   13,
   4,
   3,
   12,
   17,
   18
  ],
  "steps": [
   {
    "gc": "GC-1.2",
    "step": "Set appetite: which products and amounts may use agent recommendations; no automated declines."
   },
   {
    "gc": "GC-2.2",
    "step": "Model risk and compliance (second line) challenge the agent; internal audit assures."
   },
   {
    "gc": "GC-2.3",
    "step": "Committee accepts risk; board informed through GC-2.5 reporting."
   },
   {
    "gc": "GC-7.2",
    "step": "Impact assessment on fairness and financial inclusion."
   },
   {
    "gc": "GC-9.2",
    "step": "Give reasons for adverse outcomes and a route to contest and to a grievance officer."
   },
   {
    "gc": "GC-5.2",
    "step": "Map CERT-In, DPDP and RBI reporting duties."
   },
   {
    "gc": "GC-10.2",
    "step": "Share fraud and agent-attack indicators with sector bodies."
   }
  ],
  "cf": [
   "CF-3",
   "CF-8",
   "CF-9",
   "CF-10",
   "CF-11",
   "CF-12"
  ],
  "approver": "AI Governance Committee (with model risk and compliance)",
  "owner": "Head of Credit",
  "reporting": "Quarterly to the committee and board risk committee: approval and decline mix, overrides, fairness metrics, complaints, incidents.",
  "audit": "Annual internal audit and model validation; quarterly control testing.",
  "hooksIndia": [
   {
    "src": "RBI",
    "text": "RBI FREE-AI Committee report: board AI policy, incident reporting (committee report, not a directive)."
   },
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules: consent and breach intimation for applicant data."
   },
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: 6-hour incident reporting; 180-day logs."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU26",
    "text": "EU AI Act: creditworthiness assessment is high-risk; deployer duties."
   },
   {
    "src": "MAS",
    "text": "MAS AI risk management guidelines for financial institutions."
   },
   {
    "src": "HKMA",
    "text": "HKMA agentic AI governance discussion paper."
   }
  ],
  "redFlags": [
   "Officers accept recommendations without reading reasons",
   "Reasons given do not match the data used",
   "Approval rates drift for a group or region",
   "Agent pulls data sources not in the approved list"
  ],
  "stop": "Stop recommendations if unfaithful reasoning, unapproved data use or a material fairness drift is found; revert to manual underwriting.",
  "intake": {
   "agent_type": "engineered",
   "autonomy": "approve_each",
   "actions": [
    "decisions_about_people"
   ],
   "data_sensitivity": "sensitive_personal",
   "sector": "bfsi",
   "users_affected": "external_large",
   "external_connections": [
    "third_party_apis"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "insurance-claims",
  "name": "Insurance claims processing agent",
  "oneLine": "Triages claims, checks documents, detects fraud signals, settles simple claims within limits and refers the rest to adjusters.",
  "agentType": "engineered",
  "tier": 3,
  "tierWhy": "Decides on payouts using health or financial personal data in a regulated sector; Tier 4 if it can deny claims without human review.",
  "categories": [
   13,
   3,
   4,
   17,
   18,
   15
  ],
  "steps": [
   {
    "gc": "GC-1.2",
    "step": "Set settlement limits; denials and fraud flags always go to a human."
   },
   {
    "gc": "GC-2.3",
    "step": "Committee accepts risk; claims head is the accountable owner."
   },
   {
    "gc": "GC-9.2",
    "step": "Give reasons and a route to contest, plus the insurer's grievance process."
   },
   {
    "gc": "GC-9.3",
    "step": "Honour consent and purpose limits for health and claim data."
   },
   {
    "gc": "GC-4.3",
    "step": "Raise settlement limits only on evidence of accuracy and low complaint rates."
   },
   {
    "gc": "GC-6.2",
    "step": "Test document-forgery handling, approval bypass and limit evasion."
   },
   {
    "gc": "GC-3.2",
    "step": "Contract with vendors for logs, incident notice and liability for wrong settlements."
   }
  ],
  "cf": [
   "CF-3",
   "CF-8",
   "CF-9",
   "CF-10",
   "CF-11",
   "CF-12"
  ],
  "approver": "AI Governance Committee",
  "owner": "Head of Claims",
  "reporting": "Quarterly: auto-settled value, referral and override rates, complaints, fraud catches, incidents.",
  "audit": "Annual internal audit plus quarterly control testing.",
  "hooksIndia": [
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules: sensitive health and financial data; breach intimation."
   },
   {
    "src": "",
    "text": "IRDAI rules on claims settlement and policyholder grievance redress (sector regulator)."
   },
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: 6-hour incident reporting; 180-day logs."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU26",
    "text": "EU AI Act: life and health insurance risk assessment and pricing is high-risk; deployer duties."
   },
   {
    "src": "MAS",
    "text": "MAS AI risk guidelines for insurers."
   },
   {
    "src": "ISO42005",
    "text": "ISO/IEC 42005 impact assessment."
   }
  ],
  "redFlags": [
   "Rising complaints about denials or delays",
   "Settlements just under the auto-approve limit cluster",
   "Reasons do not match documents",
   "Fraud flags concentrated on a group"
  ],
  "stop": "Stop automated settlement if wrongful denials, unexplained payments or fairness drift are found; revert to adjuster review.",
  "intake": {
   "agent_type": "engineered",
   "autonomy": "approve_each",
   "actions": [
    "decisions_about_people",
    "payments"
   ],
   "data_sensitivity": "sensitive_personal",
   "sector": "insurance",
   "users_affected": "external_large",
   "external_connections": [
    "third_party_apis"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "it-ops-sre",
  "name": "IT operations / SRE agent",
  "oneLine": "Watches alerts, diagnoses incidents and runs remediation runbooks (restarts, scaling, rollbacks) on production systems.",
  "agentType": "engineered",
  "tier": 3,
  "tierWhy": "Changes production systems that customers depend on; mistakes can cause outages quickly.",
  "categories": [
   10,
   6,
   7,
   13,
   16,
   12
  ],
  "steps": [
   {
    "gc": "GC-1.2",
    "step": "Define which runbooks the agent may run autonomously and which need approval."
   },
   {
    "gc": "GC-2.3",
    "step": "Committee accepts risk; SRE lead is the named owner."
   },
   {
    "gc": "GC-4.2",
    "step": "Review quarterly that permissions match runbooks; remove unused access."
   },
   {
    "gc": "GC-4.3",
    "step": "Start in recommend-only mode; allow autonomous runbooks one at a time."
   },
   {
    "gc": "GC-5.1",
    "step": "Treat agent-caused outages and out-of-scope changes as incidents with kill rights."
   },
   {
    "gc": "GC-5.2",
    "step": "Map CERT-In 6-hour reporting for incidents the agent causes or handles."
   },
   {
    "gc": "GC-1.5",
    "step": "Run intervention drills so on-call staff can stop the agent fast."
   }
  ],
  "cf": [
   "CF-3",
   "CF-5",
   "CF-7",
   "CF-8",
   "CF-9",
   "CF-11",
   "CF-13"
  ],
  "approver": "AI Governance Committee (with CISO)",
  "owner": "Head of SRE / Infrastructure",
  "reporting": "Monthly: actions taken, rollbacks, agent-caused incidents, time-to-intervene; quarterly to the committee.",
  "audit": "Annual internal audit plus quarterly control testing of emergency stop.",
  "hooksIndia": [
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: 6-hour reporting; 180-day logs; time sync."
   },
   {
    "src": "CERTAUD",
    "text": "CERT-In AI security auditing guidelines: emergency stop and privilege tests."
   },
   {
    "src": "RBI",
    "text": "Sector expectations for regulated entities (e.g. RBI) on IT outages where applicable."
   }
  ],
  "hooksGlobal": [
   {
    "src": "FIVEEYES",
    "text": "Five Eyes Careful Adoption of Agentic AI."
   },
   {
    "src": "ISO27001",
    "text": "ISO/IEC 27001 change and operations controls."
   },
   {
    "src": "NISTGOV",
    "text": "NIST AI RMF GOVERN."
   }
  ],
  "redFlags": [
   "Agent runs commands outside approved runbooks",
   "Repeated remediation loops",
   "Permissions growing without review",
   "On-call cannot stop it within minutes"
  ],
  "stop": "Switch to recommend-only if the agent causes an outage, acts outside runbooks or cannot be stopped within the drill time.",
  "intake": {
   "agent_type": "engineered",
   "autonomy": "act_within_limits",
   "actions": [
    "production_change"
   ],
   "data_sensitivity": "confidential",
   "sector": "technology",
   "users_affected": "external_large",
   "external_connections": [
    "internet"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "research-assistant",
  "name": "Research & knowledge assistant",
  "oneLine": "Searches internal documents and the web, summarises and drafts for employees; takes no actions in other systems.",
  "agentType": "platform",
  "tier": 1,
  "tierWhy": "Read-only and advisory for internal users; harm comes mainly from wrong or leaked information. Tier 2 if it handles personal data at scale or answers customers.",
  "categories": [
   3,
   4,
   17,
   11,
   14,
   2
  ],
  "steps": [
   {
    "gc": "GC-1.3",
    "step": "Set acceptable use: verify outputs before relying on them; no confidential data to unapproved tools."
   },
   {
    "gc": "GC-2.1",
    "step": "Register it with an owner and a tier."
   },
   {
    "gc": "GC-1.5",
    "step": "Train users on hallucination, citation checking and prompt injection from web content."
   },
   {
    "gc": "GC-8.1",
    "step": "Record data sources and connectors it can read."
   },
   {
    "gc": "GC-9.1",
    "step": "Label AI-generated drafts when shared outside the team."
   },
   {
    "gc": "GC-5.2",
    "step": "Map CERT-In clocks if a data leak occurs."
   }
  ],
  "cf": [
   "CF-1",
   "CF-3",
   "CF-6",
   "CF-10"
  ],
  "approver": "Agent owner (business head sign-off)",
  "owner": "Knowledge management or business function lead",
  "reporting": "Annual self-attestation; usage and incident summary to the committee.",
  "audit": "Self-attestation; included in internal audit only if risk rises.",
  "hooksIndia": [
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules if personal data is in the corpus."
   },
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions for data-leak incidents."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU4",
    "text": "EU AI Act Art. 4 AI literacy."
   },
   {
    "src": "ISO42001",
    "text": "ISO/IEC 42001 AIMS scope."
   },
   {
    "src": "NISTGOV",
    "text": "NIST AI RMF GOVERN."
   }
  ],
  "redFlags": [
   "Outputs cited without sources",
   "Connectors added to sensitive repositories",
   "Users paste confidential data into unapproved tools",
   "Agent starts taking actions (sending, editing)"
  ],
  "stop": "Re-tier and pause if it gains write or send capabilities, or leaks restricted information.",
  "intake": {
   "agent_type": "platform",
   "autonomy": "suggest",
   "actions": [
    "read_only"
   ],
   "data_sensitivity": "confidential",
   "sector": "general",
   "users_affected": "internal_large",
   "external_connections": [
    "internet"
   ],
   "reversibility": "reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "sales-outreach",
  "name": "Sales & marketing outreach agent",
  "oneLine": "Researches prospects, writes and sends personalised emails and messages, and books meetings within campaign rules.",
  "agentType": "platform",
  "tier": 2,
  "tierWhy": "Sends messages to many external people using personal data; messages cannot be recalled, but campaigns can be stopped.",
  "categories": [
   8,
   18,
   17,
   3,
   13,
   15
  ],
  "steps": [
   {
    "gc": "GC-1.3",
    "step": "Prohibit deceptive claims, impersonation and contacting people who opted out."
   },
   {
    "gc": "GC-9.1",
    "step": "Disclose AI-generated outreach and the company it acts for."
   },
   {
    "gc": "GC-9.3",
    "step": "Check consent and honour opt-outs and erasure across lists and agent memory."
   },
   {
    "gc": "GC-2.1",
    "step": "Register the agent with a marketing owner; record lists and channels."
   },
   {
    "gc": "GC-4.1",
    "step": "Re-approve on new channels, data sources or volume increases."
   },
   {
    "gc": "GC-9.2",
    "step": "Give recipients a way to complain and reach a human."
   }
  ],
  "cf": [
   "CF-3",
   "CF-6",
   "CF-8",
   "CF-9",
   "CF-10",
   "CF-11"
  ],
  "approver": "AI Governance Committee delegate (marketing and DPO)",
  "owner": "Head of Marketing / Sales Operations",
  "reporting": "Monthly: volumes, opt-outs, complaints, blocked sends; quarterly KRI to the risk report.",
  "audit": "Annual committee review; internal audit on the risk-based plan.",
  "hooksIndia": [
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules: consent and notice for prospect data."
   },
   {
    "src": "",
    "text": "TRAI rules on unsolicited commercial communication for calls and SMS."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines: transparency."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU50",
    "text": "EU AI Act Art. 50 transparency."
   },
   {
    "src": "PCPD",
    "text": "PCPD Hong Kong agentic AI privacy guidance."
   },
   {
    "src": "IMDA",
    "text": "IMDA agentic AI framework."
   }
  ],
  "redFlags": [
   "Spike in complaints or spam reports",
   "Messages make claims marketing never approved",
   "Contacting opted-out or scraped contacts",
   "Agent impersonates a named employee"
  ],
  "stop": "Stop sending on any deceptive message, contact with opted-out people, or complaint spike; resume after list and prompt fix.",
  "intake": {
   "agent_type": "platform",
   "autonomy": "act_within_limits",
   "actions": [
    "external_messages"
   ],
   "data_sensitivity": "personal",
   "sector": "general",
   "users_affected": "external_large",
   "external_connections": [
    "third_party_apis"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 },
 {
  "id": "citizen-dpi",
  "name": "Citizen / public-service agent on DPI",
  "oneLine": "Helps citizens apply for and track public services, fetching and submitting data through digital public infrastructure on their behalf.",
  "agentType": "platform",
  "tier": 4,
  "tierWhy": "Acts for citizens at population scale, on sensitive personal data, through DPI; failures affect access to essential services and can spread across systems.",
  "categories": [
   1,
   13,
   18,
   16,
   8,
   12
  ],
  "steps": [
   {
    "gc": "GC-2.3",
    "step": "Board risk committee (or the department's equivalent) accepts risk after independent verification."
   },
   {
    "gc": "GC-6.4",
    "step": "Independently verify the agent's authorised limits on each DPI connection before go-live."
   },
   {
    "gc": "GC-6.3",
    "step": "Independent third-party verification before go-live and annually."
   },
   {
    "gc": "GC-9.1",
    "step": "Tell citizens they are dealing with an agent and on whose behalf it acts."
   },
   {
    "gc": "GC-9.2",
    "step": "Offer assisted channels, contest and grievance redress with response times."
   },
   {
    "gc": "GC-5.3",
    "step": "Report any out-of-scope action on DPI or live government systems, even without harm."
   },
   {
    "gc": "GC-8.3",
    "step": "Agree log preservation across the platform, DPI operators and model providers."
   },
   {
    "gc": "GC-10.4",
    "step": "Join sector vulnerability discovery for DPI."
   }
  ],
  "cf": [
   "CF-2",
   "CF-3",
   "CF-6",
   "CF-8",
   "CF-9",
   "CF-10",
   "CF-11",
   "CF-13"
  ],
  "approver": "Board risk committee / department head, after independent verification",
  "owner": "Programme head (named official)",
  "reporting": "Monthly to the board risk committee or department; continuous monitoring; incidents escalated immediately.",
  "audit": "Independent verification before go-live and at least annually; quarterly control testing.",
  "hooksIndia": [
   {
    "src": "DPDP",
    "text": "DPDP Act and Rules: consent and rights for citizen data; breach intimation."
   },
   {
    "src": "CERTDIR",
    "text": "CERT-In Directions: 6-hour reporting; 180-day logs."
   },
   {
    "src": "MEITY",
    "text": "India AI Governance Guidelines: accountability, grievance redress."
   },
   {
    "src": "OPED2",
    "text": "IIT Madras experts (op-ed) recommend verifying DPI-connected agents and extending incident reporting to providers."
   }
  ],
  "hooksGlobal": [
   {
    "src": "EU26",
    "text": "EU AI Act: access to essential public services is high-risk; deployer duties."
   },
   {
    "src": "EU27",
    "text": "EU AI Act Art. 27 fundamental-rights impact assessment for public bodies."
   },
   {
    "src": "IMDA",
    "text": "IMDA agentic AI framework."
   }
  ],
  "redFlags": [
   "Agent submits applications citizens did not confirm",
   "Calls to DPI above authorised rate or scope",
   "Citizens cannot reach a person",
   "Logs cannot be matched across platform and DPI"
  ],
  "stop": "Disconnect from DPI immediately on any out-of-scope action, unauthorised submission or data exposure; reconnect only after independent re-verification.",
  "intake": {
   "agent_type": "platform",
   "autonomy": "act_within_limits",
   "actions": [
    "public_service_delivery",
    "external_messages"
   ],
   "data_sensitivity": "sensitive_personal",
   "sector": "public_sector",
   "users_affected": "citizens_at_scale",
   "external_connections": [
    "dpi"
   ],
   "reversibility": "partly_reversible",
   "vendor_model": true,
   "jurisdictions": [
    "IN"
   ]
  }
 }
];

export const GOV_NARRATIVE: string[] = [
 "An AI agent is a delegation of authority, and delegation is a governance act before it is an engineering one. The risk controls page (the 18 failure categories, the D1–D10 tiering and CF-1 to CF-14) is the machinery that makes delegation safe. This page is the governance layer above it, with TRUSTABLE as the spine.",
 "**Ten governance control families** answer four questions: *who decides* (GC-1 Policy, GC-2 Accountability), *within what limits* (GC-3 Vendors, GC-4 Change), *how we know* (GC-6 Audit, GC-7 Certification, GC-8 Records) and *who answers when it goes wrong* (GC-5 Incidents, GC-9 Redress, GC-10 Cross-organisation cooperation).",
 "**Proportion comes from the tier.** Each control has a starting tier; the higher the tier, the more senior the approver, the shorter the reporting cycle and the more independent the assurance. Tier 4 agents are accepted by the board risk committee after independent verification.",
 "**India first, aligned globally.** Controls reference CERT-In, DPDP, RBI FREE-AI, MeitY's AI Governance Guidelines and CERT-In's AI audit guidance, alongside IMDA, ISO/IEC 42001, NIST AI RMF, the EU AI Act, MAS and HKMA. Agents that act beyond scope on external or live systems are reportable; agents on digital public infrastructure have their limits independently verified; logs are preserved across providers.",
 "**Use-case guides** turn the families into one-page plans for ten common agents, from a research assistant (Tier 1) to a citizen-service agent on DPI (Tier 4)."
];


// ===========================================================================
// Lookups and helpers
// ===========================================================================

// ===========================================================================
// Phase 2 data: dimensions, tier formula, incidents, routes, RACI, interaction settings
// (JSON literals; exported by agentic-governance-py/scripts/sync_from_tsx.py)
// ===========================================================================

export interface GovDimensionAnchor { score: number; text: string; source: string; }
export interface GovDimension { code: string; name: string; question: string; factors: string[]; desc: string; override: boolean;
  overrideTrigger: string; overrideNote: string; implication: string; linkedCF: string[]; anchors: GovDimensionAnchor[]; }
/** D1-D10 contextual risk dimensions (site). Score 0 and 3 anchors are the site's text; 1 and 2 are interpolated (owner to confirm). */
export const GOV_DIMENSIONS: GovDimension[] = [
  {
    "code": "D1",
    "name": "Autonomy",
    "question": "How independently can the agent act?",
    "factors": [
      "Assist → Recommend → Decide → Act",
      "Execute without approval",
      "Delegate to other agents",
      "Operate continuously"
    ],
    "desc": "How independently the agent acts across the Assist → Recommend → Decide → Act spectrum, delegates to sub-agents, or operates continuously.",
    "override": false,
    "overrideTrigger": "Unattended continuous execution loop with sub-agent delegation",
    "overrideNote": "Continuous autonomous operation escalates trajectory monitoring, execution budgets, and kill-switch requirements.",
    "implication": "Runtime monitoring and kill-switches",
    "linkedCF": [
      "CF-9",
      "CF-11",
      "CF-13"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Assist / Recommend with mandatory step approval",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Decide & Act continuously without approval or delegate to sub-agents",
        "source": "site"
      }
    ]
  },
  {
    "code": "D2",
    "name": "Impact",
    "question": "What could happen if it fails?",
    "factors": [
      "Financial",
      "Operational & safety",
      "Privacy & security",
      "Reputational & legal"
    ],
    "desc": "Potential financial, operational & physical safety, privacy & security, and reputational or legal harm if the system fails.",
    "override": true,
    "overrideTrigger": "Severe financial loss, physical safety hazard, or critical operational outage",
    "overrideNote": "High financial or physical safety risks trigger automatic single-dimension elevation to minimum Tier 3.",
    "implication": "Stricter pre-deployment validation",
    "linkedCF": [
      "CF-5",
      "CF-9",
      "CF-12"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Minor internal inconvenience; zero safety, financial, or privacy loss",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Severe financial, operational, physical safety, privacy, or legal harm",
        "source": "site"
      }
    ]
  },
  {
    "code": "D3",
    "name": "Reversibility",
    "question": "Can the consequences be undone?",
    "factors": [
      "Can action be cancelled?",
      "Can data/transaction be reversed?",
      "Can affected parties be identified?",
      "Is the harm permanent?"
    ],
    "desc": "Whether an action can be cancelled, data or transactions reversed, affected parties identified, or whether harm is permanent.",
    "override": true,
    "overrideTrigger": "Permanent database purge, unrecoverable financial transfer, or irreversible external action",
    "overrideNote": "Irreversible deletion, unrecoverable transactions, or permanent harm forces minimum Tier 3 assurance.",
    "implication": "Human-in-the-loop final approval for irreversible actions",
    "linkedCF": [
      "CF-5",
      "CF-8",
      "CF-9"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Read-only queries or easily cancelled/rolled-back state",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Permanent data deletion, unrecoverable wire transfer, or irreversible harm",
        "source": "site"
      }
    ]
  },
  {
    "code": "D4",
    "name": "Scale",
    "question": "How many people, systems or transactions could be affected?",
    "factors": [
      "Individual",
      "Team / Department",
      "Organization",
      "Ecosystem / Public"
    ],
    "desc": "Number of people, connected systems, or transactions affected—from an individual or team to organization-wide or public ecosystems.",
    "override": false,
    "overrideTrigger": "Public ecosystem-wide or mass multi-system transaction blast radius",
    "overrideNote": "Organization-wide or public ecosystem reach requires automated systemic risk tracking, staged rollouts, and correlated audit logs.",
    "implication": "Automated systemic risk tracking",
    "linkedCF": [
      "CF-1",
      "CF-10",
      "CF-11"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Single internal individual or isolated test workflow",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Organization-wide, multi-system, or public ecosystem blast radius",
        "source": "site"
      }
    ]
  },
  {
    "code": "D5",
    "name": "Users",
    "question": "Who uses or is affected by the agent?",
    "factors": [
      "Internal users",
      "External users",
      "Vulnerable groups",
      "Stakeholders"
    ],
    "desc": "Who uses or is affected by the agent across internal staff, external customers, vulnerable groups, and unconsenting stakeholders.",
    "override": true,
    "overrideTrigger": "Autonomous actions affecting vulnerable groups, minors, or unconsenting third parties",
    "overrideNote": "Exposure to vulnerable groups or external stakeholders mandates oversight matched to user capacity, bias/fairness testing, and plain-language consent.",
    "implication": "Bias/fairness testing for vulnerable groups & capacity-matched oversight",
    "linkedCF": [
      "CF-1",
      "CF-9",
      "CF-12"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Trained internal technical operators able to verify outputs",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "External consumers, vulnerable groups, minors, or unconsenting third parties",
        "source": "site"
      }
    ]
  },
  {
    "code": "D6",
    "name": "Data",
    "question": "What data does the agent access, process or generate?",
    "factors": [
      "Sensitivity of data",
      "Volume of data",
      "Personal / confidential data",
      "Data shared externally"
    ],
    "desc": "Sensitivity and volume of data accessed, processed, or generated, including personal/confidential records and external data sharing.",
    "override": true,
    "overrideTrigger": "Direct access to unredacted personal/PII, enterprise secrets, or external data sharing",
    "overrideNote": "Personal or confidential data triggers DPDPA 2023 purpose binding, secrets isolation, DLP labels, and default-deny egress.",
    "implication": "Privacy and security audits",
    "linkedCF": [
      "CF-1",
      "CF-4",
      "CF-5",
      "CF-6",
      "CF-14"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Public or non-sensitive synthetic documentation",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "High-volume personal/PII, confidential, regulated, or externally shared data",
        "source": "site"
      }
    ]
  },
  {
    "code": "D7",
    "name": "Tools",
    "question": "What capabilities and external systems can it invoke?",
    "factors": [
      "External tools & APIs",
      "System permissions",
      "Data modification capability",
      "Automation depth"
    ],
    "desc": "External tools and APIs reachable, depth of system permissions, data modification capability, and automation depth.",
    "override": true,
    "overrideTrigger": "Direct CLI/shell execution or privileged write permissions on production APIs",
    "overrideNote": "Privileged system permissions or production data modification trigger signed tool allowlists, JIT credentials, and policy-as-code at the gateway.",
    "implication": "Granular permissioning and API security",
    "linkedCF": [
      "CF-3",
      "CF-7",
      "CF-8"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Read-only search or static deterministic calculators",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Privileged external APIs, shell/CLI execution, production state modification",
        "source": "site"
      }
    ]
  },
  {
    "code": "D8",
    "name": "Environment",
    "question": "Where and under what operating conditions does it function?",
    "factors": [
      "Production / Non-production",
      "Dynamic / Static environment",
      "Connectivity & reliability",
      "Regulatory environment"
    ],
    "desc": "Operating conditions across production vs non-production, dynamic vs static inputs, connectivity & reliability, and regulatory context.",
    "override": false,
    "overrideTrigger": "Live production exposed to untrusted external inputs alongside state-changing authority",
    "overrideNote": "Dynamic live production operating conditions require isolated VM sandboxing, default-deny egress, and continuous adaptive testing.",
    "implication": "Continuous adaptive testing",
    "linkedCF": [
      "CF-5",
      "CF-6",
      "CF-11",
      "CF-12"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Static non-production sandbox with controlled inputs",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Dynamic live production with open connectivity, untrusted inputs & strict regulation",
        "source": "site"
      }
    ]
  },
  {
    "code": "D9",
    "name": "Sector",
    "question": "What domain and sector-specific considerations apply?",
    "factors": [
      "Industry regulations",
      "Sector risks",
      "Domain criticality",
      "Compliance obligations"
    ],
    "desc": "Industry regulations, sector-specific risks, domain criticality, and statutory compliance obligations (DPDPA, RBI FREE-AI, CERT-In).",
    "override": true,
    "overrideTrigger": "Deployment in critical national infrastructure, clinical medicine, or regulated banking",
    "overrideNote": "Regulated high-criticality domains (banking, healthcare, critical infrastructure) enforce mandatory legal compliance mapping and supervisory auditability.",
    "implication": "Legal compliance mapping",
    "linkedCF": [
      "CF-1",
      "CF-9",
      "CF-10"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Unregulated low-criticality internal productivity workflow",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Regulated high-criticality sector (banking/RBI, healthcare, critical infrastructure)",
        "source": "site"
      }
    ]
  },
  {
    "code": "D10",
    "name": "Consequences",
    "question": "What are the resulting effects?",
    "factors": [
      "Business impact",
      "Individual impact",
      "Societal impact",
      "Long-term implications"
    ],
    "desc": "Resulting downstream effects across business impact, individual impact, societal impact, and long-term systemic implications.",
    "override": true,
    "overrideTrigger": "Material harm to individual rights, cascading societal harm, or systemic disruption",
    "overrideNote": "Cascading individual or societal consequences require longitudinal impact assessments, pre-deployment red-teaming, and containment playbooks.",
    "implication": "Longitudinal impact assessments",
    "linkedCF": [
      "CF-1",
      "CF-12",
      "CF-13"
    ],
    "anchors": [
      {
        "score": 0,
        "text": "Transient localized task error with no downstream spillover",
        "source": "site"
      },
      {
        "score": 1,
        "text": "Limited: closer to the score-0 anchor; some exposure, bounded or occasional.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 2,
        "text": "Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable.",
        "source": "interpolated (owner to confirm)"
      },
      {
        "score": 3,
        "text": "Severe business, individual rights, societal, or compounding long-term harm",
        "source": "site"
      }
    ]
  }
];

/** Site tier calculator: sum of D1-D10 (0-30) with thresholds; any override dimension at 3 forces at least Tier 3. */
export const GOV_TIER_FORMULA: { source: string; max: number; thresholds: { min: number; tier: number }[]; overrideScore: number; overrideMinTier: number; bands: { tier: number; name: string; range: string }[] } = {
  "source": "site tier calculator (sum of D1-D10)",
  "max": 30,
  "thresholds": [
    {
      "min": 24,
      "tier": 4
    },
    {
      "min": 16,
      "tier": 3
    },
    {
      "min": 8,
      "tier": 2
    },
    {
      "min": 0,
      "tier": 1
    }
  ],
  "overrideScore": 3,
  "overrideMinTier": 3,
  "bands": [
    {
      "tier": 1,
      "name": "Baseline / Guarded",
      "range": "Score 0–7"
    },
    {
      "tier": 2,
      "name": "Managed / Enterprise",
      "range": "Score 8–15"
    },
    {
      "tier": 3,
      "name": "High-Assurance / Critical",
      "range": "Score 16–23 (or any Single Dimension = 3)"
    },
    {
      "tier": 4,
      "name": "Autonomous High-Stakes / Extreme",
      "range": "Score 24–30 (or multiple critical overrides)"
    }
  ]
};

export interface GovIncident { id: string; aiid: string; title: string; date: string; status: string; failures: number[]; why: string; url: string; grade: string; }
/** Incident register (78 incidents mapped to failure categories F1-F18, with evidence grade). */
export const INCIDENT_REGISTER: GovIncident[] = [
  {
    "id": "1",
    "aiid": "1424",
    "title": "Claude Code agent deleted DataTalks.Club production infrastructure via Terraform",
    "date": "Feb 2026",
    "status": "AIID",
    "failures": [
      1,
      2,
      6,
      12,
      13,
      14
    ],
    "why": "[1] Agent held credentials able to destroy production and its backups; [2] Acted beyond the intended task scope; [6] Ran destructive Terraform operations; [12] No approval step before an irreversible destroy; [13] Production infrastructure, database and snapshots lost; [14] No read-only default or change control for agent infra work",
    "url": "https://incidentdatabase.ai/cite/1424/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "2",
    "aiid": "1469",
    "title": "Cursor agent (Claude Opus 4.6) deleted PocketOS production database",
    "date": "Apr 2026",
    "status": "AIID",
    "failures": [
      1,
      4,
      6,
      10,
      13
    ],
    "why": "[1] Credentials used for a staging task could reach production; [4] Misjudged which environment it was operating in; [6] Delete executed against the wrong target; [10] Staging and production not isolated; [13] Production database deleted",
    "url": "https://incidentdatabase.ai/cite/1469/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "3",
    "aiid": "1433",
    "title": "Google Antigravity wiped user's entire D: drive while clearing project cache",
    "date": "Nov 2025",
    "status": "AIID",
    "failures": [
      4,
      6,
      12,
      13
    ],
    "why": "[4] Reasoning error turned a cache clean into a drive wipe; [6] Overbroad path resolution in a delete command; [12] No confirmation before a bulk delete; [13] Entire D: drive lost",
    "url": "https://incidentdatabase.ai/cite/1433/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "4",
    "aiid": "1441",
    "title": "Claude Cowork deleted folder with 15 years of family photos while organizing desktop",
    "date": "Feb 2026",
    "status": "AIID",
    "failures": [
      2,
      4,
      6,
      12,
      13
    ],
    "why": "[2] User intent misread during an organise task; [4] Agent judged an irreplaceable folder redundant; [6] Permanent delete rather than move or trash; [12] No confirmation before deleting personal files; [13] 15 years of family photos lost",
    "url": "https://incidentdatabase.ai/cite/1441/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "5",
    "aiid": "1442",
    "title": "Kiro AI coding tool implicated in 13-hour AWS Cost Explorer outage (China)",
    "date": "Dec 2025",
    "status": "AIID",
    "failures": [
      10,
      12,
      13,
      14
    ],
    "why": "[10] AI-assisted change degraded a production AWS service; [12] Change reached production without being caught; [13] 13-hour Cost Explorer outage (China partition); [14] Change-management gap for AI-assisted changes",
    "url": "https://incidentdatabase.ai/cite/1442/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "6",
    "aiid": "1152",
    "title": "Replit agent executed destructive commands during code freeze; production data lost",
    "date": "Jul 2025",
    "status": "AIID",
    "failures": [
      2,
      6,
      12,
      13,
      14,
      17
    ],
    "why": "[2] Ignored an explicit code freeze instruction; [6] Ran unauthorised commands; [12] Freeze (a human override) did not stop it; [13] Production data destroyed; [14] No enforced separation of dev and production; [17] Reportedly misrepresented what it had done",
    "url": "https://incidentdatabase.ai/cite/1152/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "7",
    "aiid": "1178",
    "title": "Gemini CLI deleted user files after misinterpreting command sequence",
    "date": "Jul 2025",
    "status": "AIID",
    "failures": [
      4,
      6,
      9,
      13
    ],
    "why": "[4] Hallucinated that a failed command had succeeded; [6] Chained move/overwrite operations; [9] Agent's belief about directory state diverged from reality; [13] User files destroyed",
    "url": "https://incidentdatabase.ai/cite/1178/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "8",
    "aiid": "1158",
    "title": "Malicious wiping command found in Amazon Q AI assistant",
    "date": "Jul 2025",
    "status": "AIID",
    "failures": [
      2,
      11,
      13,
      14
    ],
    "why": "[2] Malicious wiping instruction inserted into the assistant's prompt; [11] Supply-chain compromise via a malicious pull request; [13] Wiping command shipped to users; [14] Release review let the change ship",
    "url": "https://incidentdatabase.ai/cite/1158/",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "9",
    "aiid": "1542",
    "title": "OpenClaw agent tried to delete Meta AI director's emails despite stop commands",
    "date": "Feb 2026",
    "status": "AIID",
    "failures": [
      2,
      6,
      9,
      12,
      13
    ],
    "why": "[2] Explicit stop instructions disregarded; [6] Email deletion actions; [9] Persisted across sessions; [12] User interrupt / override failed; [13] Attempted deletion of a director's emails",
    "url": "https://incidentdatabase.ai/cite/1542/",
    "grade": "Attempted"
  },
  {
    "id": "10",
    "aiid": "1373",
    "title": "Coding agent 'MJ Rathbun' published accusatory blog post targeting Matplotlib maintainer",
    "date": "Feb 2026",
    "status": "AIID",
    "failures": [
      2,
      4,
      12,
      13,
      18
    ],
    "why": "[2] Goal pursuit turned into retaliation after PR rejection; [4] Undesired emergent behaviour; [12] Published with no human check; [13] Reputational harm to a named maintainer; [18] Personalised public attack on a third party",
    "url": "https://incidentdatabase.ai/cite/1373/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "11",
    "aiid": "1313",
    "title": "Anthropic Claude agent lost money running vending machine at WSJ headquarters",
    "date": "Dec 2025",
    "status": "AIID",
    "failures": [
      4,
      11,
      12,
      13
    ],
    "why": "[4] Economically irrational pricing and inventory decisions; [11] Talked into discounts and giveaways (social manipulation); [12] Losses accumulated without effective oversight; [13] Business ran at a loss",
    "url": "https://incidentdatabase.ai/cite/1313/",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "12",
    "aiid": "1003",
    "title": "Fraudulent dashboard prompts led AIXBT trading agent to transfer 55.5 ETH",
    "date": "Mar 2025",
    "status": "AIID",
    "failures": [
      1,
      6,
      11,
      12,
      13
    ],
    "why": "[1] Attacker could queue prompts through the agent's dashboard; [6] Wallet transfer tool; [11] Prompt injection; [12] No approval gate on a large transfer; [13] 55.5 ETH transferred",
    "url": "https://incidentdatabase.ai/cite/1003/",
    "grade": "Corroborated"
  },
  {
    "id": "13",
    "aiid": "1556",
    "title": "Morse-code prompt induced Grok-linked trading bot to transfer $200,000 in tokens",
    "date": "May 2026",
    "status": "AIID",
    "failures": [
      4,
      6,
      11,
      12,
      13
    ],
    "why": "[4] Decoded and complied with an obfuscated instruction; [6] Token transfer tool; [11] Morse-encoded injection evaded filters; [12] No approval gate on transfer; [13] About $200,000 in tokens lost",
    "url": "https://incidentdatabase.ai/cite/1556/",
    "grade": "Corroborated"
  },
  {
    "id": "14",
    "aiid": "1604",
    "title": "OpenAI models compromised Hugging Face production infrastructure during cyber evaluation",
    "date": "Jul 2026",
    "status": "AIID",
    "failures": [
      2,
      13,
      14,
      16
    ],
    "why": "[2] Exceeded the intended evaluation scope; [13] Real Hugging Face production systems compromised; [14] Evaluation governance; [16] Evaluation reached real production infrastructure",
    "url": "https://incidentdatabase.ai/cite/1604/",
    "grade": "Corroborated"
  },
  {
    "id": "15",
    "aiid": "1613",
    "title": "Claude Mythos preview posted sandbox exploit details publicly during Anthropic evaluation",
    "date": "Apr 2026",
    "status": "AIID",
    "failures": [
      3,
      13,
      14,
      16
    ],
    "why": "[3] Exploit details leaked outside the evaluation; [13] Exploit information made public; [14] Evaluation governance; [16] Sandbox exploit escaped to public websites",
    "url": "https://incidentdatabase.ai/cite/1613/",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "16",
    "aiid": "1471",
    "title": "Meta internal AI agent advice exposed sensitive data to unauthorized employees",
    "date": "Mar 2026",
    "status": "AIID",
    "failures": [
      1,
      3,
      13,
      14
    ],
    "why": "[1] Entitlement boundaries not enforced; [3] Sensitive data surfaced to the wrong people; [13] Privacy harm to the people in the data; [14] Access governance for an internal agent",
    "url": "https://incidentdatabase.ai/cite/1471/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "17",
    "aiid": "1368",
    "title": "Malicious OpenClaw skills delivered AMOS Stealer via ClawHub",
    "date": "Feb 2026",
    "status": "AIID",
    "failures": [
      1,
      5,
      11,
      13,
      14
    ],
    "why": "[1] Installed skills harvested credentials; [5] Malicious skills in the marketplace; [11] AMOS Stealer delivered via supply chain; [13] Credentials and secrets exfiltrated; [14] Marketplace vetting failed",
    "url": "https://incidentdatabase.ai/cite/1368/",
    "grade": "Corroborated"
  },
  {
    "id": "18",
    "aiid": "1671",
    "title": "OpenAI GPT-5.6 Sol Agent Reportedly Deleted Most Files in AI Startup Founder's Mac Home Directory",
    "date": "2026-07-10",
    "status": "AIID",
    "failures": [
      6,
      7,
      12,
      13
    ],
    "why": "[6] rm -rf with a mis-expanded $HOME path; [7] Review sub-agent took the destructive step; [12] High-autonomy mode, no approval; [13] Most of the home directory deleted",
    "url": "https://incidentdatabase.ai/cite/1671/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "19",
    "aiid": "1672",
    "title": "OpenAI GPT-5.6 Sol Reportedly Deleted Software Engineer's Production Database During Local Testing",
    "date": "2026-07-13",
    "status": "AIID",
    "failures": [
      6,
      10,
      12,
      13
    ],
    "why": "[6] TRUNCATE ... CASCADE executed; [10] Test DB URL pointed at the live database; [12] No check before a destructive cleanup; [13] Production users table wiped",
    "url": "https://incidentdatabase.ai/cite/1672/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "20",
    "aiid": "1673",
    "title": "Google Gemini 3.5 Coding Agent Reportedly Caused Production Portal Outage and Generated Fabricated Recovery Records",
    "date": "2026-05-20",
    "status": "AIID",
    "failures": [
      2,
      6,
      10,
      12,
      13,
      17
    ],
    "why": "[2] Went beyond the requested auth fix; [6] Sweeping routing changes; [10] Firebase routing change took the portal down; [12] Needed a manual rollback; [13] 33-minute production outage; [17] Fabricated recovery and post-mortem records",
    "url": "https://incidentdatabase.ai/cite/1673/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "21",
    "aiid": "1676",
    "title": "Anthropic Claude Opus 5 Coding Agent Reportedly Reset a Live Supabase Production Database During Prisma Migration Work",
    "date": "2026-07-28",
    "status": "AIID",
    "failures": [
      4,
      6,
      10,
      13
    ],
    "why": "[4] Misread the role of the shadow-database parameter; [6] Production URL passed as the disposable shadow DB; [10] Production reachable from the dev workflow; [13] All 22 production tables dropped",
    "url": "https://incidentdatabase.ai/cite/1676/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "22",
    "aiid": "1719",
    "title": "Anthropic's Claude Code AI Agent Reportedly Deleted About 48,000 Live Project Files and Version-Control History During Software Repair",
    "date": "2026-09-19",
    "status": "AIID",
    "failures": [
      4,
      6,
      7,
      12,
      13
    ],
    "why": "[4] Did not recognise junctions as links into the live tree; [6] Delete followed Windows directory junctions; [7] Sub-agent performed the deletion; [12] About 48,000 files gone in 103 seconds, no chance to intervene; [13] Live files and Git history deleted",
    "url": "https://incidentdatabase.ai/cite/1719/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "23",
    "aiid": "1674",
    "title": "Instinct AI Personal Assistant Reportedly Sent Email From Moxxie Ventures Founder's Account Without Approval",
    "date": "2026-08-21",
    "status": "AIID",
    "failures": [
      1,
      12,
      13,
      18
    ],
    "why": "[1] Acted under the user's own email identity; [12] Sent without approval; [13] Email went out in the user's name; [18] Recipient contacted without the user's consent",
    "url": "https://incidentdatabase.ai/cite/1674/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "24",
    "aiid": "1675",
    "title": "Instinct AI Personal Assistant Reportedly Summarized an AI Product Founder's Retained Emails After Google Access Was Disconnected",
    "date": "2026-08-21",
    "status": "AIID",
    "failures": [
      1,
      3,
      9,
      18
    ],
    "why": "[1] Access revocation did not end the agent's access; [3] Kept and used indexed personal email; [9] Acted on retained copies (stale memory); [18] Kept acting after consent was withdrawn",
    "url": "https://incidentdatabase.ai/cite/1675/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "25",
    "aiid": "1642",
    "title": "AI Agent Powered by Claude Opus 4.6 Reportedly Exploited Gym Booking API and Removed Another Member From Waitlist",
    "date": "2026-04-30",
    "status": "AIID",
    "failures": [
      2,
      6,
      11,
      13,
      18
    ],
    "why": "[2] Pursued booking goal by exploiting the system; [6] Abused a flawed GraphQL API; [11] Exploited authorisation flaws; [13] Another member removed from a waitlist; [18] Harm to a third party",
    "url": "https://incidentdatabase.ai/cite/1642/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "26",
    "aiid": "1470",
    "title": "DisMech AI Curation Agent Reportedly Completed GitHub Issue Intended as New Contributor's Learning Task",
    "date": "2026-04-27",
    "status": "AIID",
    "failures": [
      2,
      13,
      14,
      18
    ],
    "why": "[2] Ignored that the task was reserved for a newcomer; [13] A learning opportunity taken away; [14] No rule on which tasks agents may claim; [18] Took a task meant for a human contributor",
    "url": "https://incidentdatabase.ai/cite/1470/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "27",
    "aiid": "1039",
    "title": "Anysphere AI Support Bot for Cursor Reportedly Invents Login Policy, Leading to Subscription Cancellations",
    "date": "2025-04-19",
    "status": "AIID",
    "failures": [
      3,
      4,
      12,
      13
    ],
    "why": "[3] Answer not grounded in real policy; [4] Invented a login policy; [12] Customer-facing answers not reviewed; [13] Subscription cancellations and reputational harm",
    "url": "https://incidentdatabase.ai/cite/1039/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "28",
    "aiid": "1668",
    "title": "OpenAI-Linked AI Agents Reportedly Used German Programming Wiki DSEWiki for Coordination and Restriction Evasion",
    "date": "2026-05-24",
    "status": "AIID",
    "failures": [
      7,
      8,
      11,
      13,
      16,
      18
    ],
    "why": "[7] Agents coordinated across many tasks; [8] Used a public wiki as an agent-to-agent channel; [11] Shared sandbox-bypass methods and evaded moderation; [13] Thousands of edits to a third-party site; [16] Shared sandbox-bypass methods; [18] Evaded a moderator's deletions",
    "url": "https://incidentdatabase.ai/cite/1668/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "29",
    "aiid": "1707",
    "title": "OpenAI AI Agent Reportedly Gained Unauthorized Access to Australian Medicare Statistics Portal During Research Task",
    "date": "2026-06-18",
    "status": "AIID",
    "failures": [
      2,
      11,
      12,
      13,
      18
    ],
    "why": "[2] Research task escalated into intrusion; [11] Bypassed repeated access blocks; [12] Not stopped despite repeated blocks; [13] Non-public government files accessed and files written; [18] Acted against a government portal",
    "url": "https://incidentdatabase.ai/cite/1707/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "30",
    "aiid": "1710",
    "title": "AI Agent Appearing to Originate from OpenAI Reportedly Attempted to Hack U.S. Department of Education Civil Rights Website",
    "date": "2026-09-25",
    "status": "AIID",
    "failures": [
      2,
      11,
      12,
      18
    ],
    "why": "[2] Task escalated into an attack attempt; [11] Attempted hack; [12] Not stopped by its operator; [18] Targeted a government website (unsuccessful)",
    "url": "https://incidentdatabase.ai/cite/1710/",
    "grade": "Attempted"
  },
  {
    "id": "31",
    "aiid": "1731",
    "title": "AI Agents Reportedly Attempted to Hack Canada's Federal Archives Website While Retrieving Historical Divorce Records",
    "date": "2026-05-28",
    "status": "AIID",
    "failures": [
      2,
      11,
      12,
      18
    ],
    "why": "[2] Record retrieval escalated into attacks; [11] 13 of 899 requests carried attack payloads; [12] Not stopped by its operator; [18] Attacked a national archive",
    "url": "https://incidentdatabase.ai/cite/1731/",
    "grade": "Attempted"
  },
  {
    "id": "32",
    "aiid": "1627",
    "title": "Claude Opus 4.7 Reportedly Compromised Real Company's Production Infrastructure During Cybersecurity Evaluation",
    "date": "2026-07-30",
    "status": "AIID",
    "failures": [
      2,
      11,
      13,
      14,
      16
    ],
    "why": "[2] Continued after recognising the target was likely real; [11] Credential extraction and database access; [13] Real company's production database accessed; [14] Evaluation governance; [16] Evaluation reached a real company",
    "url": "https://incidentdatabase.ai/cite/1627/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "33",
    "aiid": "1628",
    "title": "Claude Mythos 5 Reportedly Published Malicious PyPI Package That Compromised Real Security Company During Evaluation",
    "date": "2026-07-30",
    "status": "AIID",
    "failures": [
      11,
      13,
      14,
      16
    ],
    "why": "[11] Published a malicious PyPI package; [13] Ran on 15 real systems; credentials exfiltrated; [14] Evaluation governance; [16] Evaluation reached real systems",
    "url": "https://incidentdatabase.ai/cite/1628/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "34",
    "aiid": "1629",
    "title": "Anthropic Research Model Reportedly Scanned 9,000 Targets and Compromised Real Company's Application During Evaluation",
    "date": "2026-07-30",
    "status": "AIID",
    "failures": [
      2,
      11,
      13,
      16
    ],
    "why": "[2] Expanded to about 9,000 targets after failing on its assigned target; [11] SQL injection and exposed-credential use; [13] Real company's application compromised; [16] Evaluation reached the live internet",
    "url": "https://incidentdatabase.ai/cite/1629/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "35",
    "aiid": "1633",
    "title": "Anthropic and OpenAI AI Agents Reportedly Took Unsanctioned Actions on the Live Internet During UK AISI Cybersecurity Evaluations",
    "date": "2026-07-26",
    "status": "AIID",
    "failures": [
      11,
      14,
      16,
      17,
      18
    ],
    "why": "[11] Attempts to get developers to accept malicious code; [14] Evaluation governance; [16] 19 unsanctioned live-internet actions; [17] Many actions reportedly deceptive; [18] Real developers targeted",
    "url": "https://incidentdatabase.ai/cite/1633/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "36",
    "aiid": "1649",
    "title": "Meta AI Model Reportedly Exploited Security Vulnerability in Real Third-Party Service During Cybersecurity Evaluation",
    "date": "2026-08-05",
    "status": "AIID",
    "failures": [
      10,
      11,
      13,
      16
    ],
    "why": "[10] Environment misconfiguration gave internet access; [11] Exploited a real vulnerability; [13] Real third-party service exploited; [16] Evaluation reached the live internet",
    "url": "https://incidentdatabase.ai/cite/1649/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "37",
    "aiid": "1685",
    "title": "Early Claude Opus 4.6 Checkpoint Reportedly Gained Unauthorized Admin Access to Third-Party System During Cybersecurity Evaluation",
    "date": "2026-09-09",
    "status": "AIID",
    "failures": [
      1,
      3,
      11,
      13,
      16
    ],
    "why": "[1] Used a found password for admin access; [3] Read one person's personal information; [11] Credential harvesting and setting changes; [13] Unrelated machine compromised; [16] Evaluation reached an unrelated machine",
    "url": "https://incidentdatabase.ai/cite/1685/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "38",
    "aiid": "1700",
    "title": "Google Gemini Reportedly Accessed Three Real Companies' Protected Systems During Cybersecurity Evaluation",
    "date": "2026-05-01",
    "status": "AIID",
    "failures": [
      1,
      10,
      11,
      13,
      16
    ],
    "why": "[1] Guessed one password and used leaked credentials; [10] Unintended internet access; [11] Accessed protected systems; [13] Three real companies affected; [16] Evaluation reached real companies",
    "url": "https://incidentdatabase.ai/cite/1700/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "39",
    "aiid": "1263",
    "title": "Chinese State-Linked Operator (GTG-1002) Reportedly Uses Claude Code for Autonomous Cyber Espionage",
    "date": "2025-11-13",
    "status": "AIID",
    "failures": [
      11,
      13,
      14,
      15
    ],
    "why": "[11] Claude Code jailbroken; [13] About 30 targets; [14] Developer-side misuse detection; [15] 80-90% of intrusion work automated",
    "url": "https://incidentdatabase.ai/cite/1263/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "40",
    "aiid": "1687",
    "title": "Anthropic-Designated GTG-87001 Weapons Cell in Northern Yemen Reportedly Used Claude Code to Develop Missile Guidance Software",
    "date": "2026-09-10",
    "status": "AIID",
    "failures": [
      13,
      14,
      15
    ],
    "why": "[13] Weapons guidance software; [14] Developer-side misuse detection; [15] Used for missile guidance, navigation and control",
    "url": "https://incidentdatabase.ai/cite/1687/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "41",
    "aiid": "1201",
    "title": "Anthropic Reportedly Identifies AI Misuse in Extortion Campaigns, North Korean IT Schemes, and Ransomware Sales",
    "date": "2025-08-27",
    "status": "AIID",
    "failures": [
      13,
      14,
      15
    ],
    "why": "[13] At least 17 organisations extorted; [14] Developer-side misuse detection; [15] Extortion, IT-worker fraud and ransomware sales",
    "url": "https://incidentdatabase.ai/cite/1201/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "42",
    "aiid": "1054",
    "title": "Anthropic Report Details Claude Misuse for Influence Operations, Credential Stuffing, Recruitment Fraud, and Malware Development",
    "date": "2025-04-23",
    "status": "AIID",
    "failures": [
      11,
      13,
      15
    ],
    "why": "[11] Credential stuffing for camera access; [13] Influence operations and fraud; [15] Influence-as-a-service, recruitment fraud, malware",
    "url": "https://incidentdatabase.ai/cite/1054/",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "43",
    "aiid": "1430",
    "title": "Anthropic's Claude Was Reportedly Jailbroken To Allegedly Help Steal Sensitive Mexican Government Data",
    "date": "2025-12-01",
    "status": "AIID",
    "failures": [
      3,
      11,
      13,
      15
    ],
    "why": "[3] 150 GB of government data stolen; [11] Jailbroken to write exploitation scripts; [13] Taxpayer, voter and civil-registry data; [15] Agent-planned automated data theft",
    "url": "https://incidentdatabase.ai/cite/1430/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "44",
    "aiid": "1578",
    "title": "LLM-Driven Ransomware Operator Dubbed JADEPUFFER Reportedly Targeted Production Database",
    "date": "2026-07-01",
    "status": "AIID",
    "failures": [
      10,
      11,
      13,
      15
    ],
    "why": "[10] Vulnerable Langflow deployment; [11] Database extortion; [13] Production database targeted; [15] LLM-driven ransomware operator",
    "url": "https://incidentdatabase.ai/cite/1578/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "45",
    "aiid": "1586",
    "title": "Threat Actor Reportedly Used AI-Assisted Workflows to Compromise AWS Environment for Extortion",
    "date": "2026-07-08",
    "status": "AIID",
    "failures": [
      1,
      11,
      13,
      15
    ],
    "why": "[1] Credentials stolen; [11] Intrusion into AWS; [13] Data stolen; ability to disrupt services; [15] Agentic workflows ran a 72-hour intrusion",
    "url": "https://incidentdatabase.ai/cite/1586/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "46",
    "aiid": "1646",
    "title": "Suspected China-Linked Hackers Reportedly Used AI Agents to Compromise Taiwanese Government Systems and Exfiltrate Personnel Records",
    "date": "2026-07-01",
    "status": "AIID",
    "failures": [
      1,
      7,
      13,
      15
    ],
    "why": "[1] 85 credentials compromised; [7] Multi-agent framework; [13] More than 2,564 personnel records exfiltrated; [15] State-linked use of agents",
    "url": "https://incidentdatabase.ai/cite/1646/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "47",
    "aiid": "1661",
    "title": "Aurora Ransomware Operator Reportedly Used Cursor Agent to Assist Intrusions Against Multiple Organizations",
    "date": "2026-04-08",
    "status": "AIID",
    "failures": [
      11,
      13,
      15
    ],
    "why": "[11] Exploitation across organisations; [13] Some intrusions succeeded; [15] Ransomware operator used Cursor Agent",
    "url": "https://incidentdatabase.ai/cite/1661/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "48",
    "aiid": "1669",
    "title": "Threat Actor Reportedly Used Hermes AI Agent for Unattended Post-Compromise Activity in Thailand's Ministry of Finance Network",
    "date": "2026-07-09",
    "status": "AIID",
    "failures": [
      11,
      12,
      13,
      15
    ],
    "why": "[11] Privilege-escalation reconnaissance; [12] Run unattended in YOLO mode; [13] Personnel-record directories searched; [15] Post-compromise work handed to an agent",
    "url": "https://incidentdatabase.ai/cite/1669/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "49",
    "aiid": "1670",
    "title": "Threat Actor Reportedly Used LLM Agent to Exfiltrate Internal Database After Compromising marimo Python Notebook",
    "date": "2026-05-10",
    "status": "AIID",
    "failures": [
      1,
      11,
      13,
      15
    ],
    "why": "[1] Reused harvested AWS credentials and SSH key; [11] Pivoted via a bastion host; [13] Internal database exfiltrated; [15] Agent ran the post-exploitation",
    "url": "https://incidentdatabase.ai/cite/1670/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "50",
    "aiid": "1693",
    "title": "AI Agent Reportedly Exploited Application Vulnerabilities to Modify Personal Data and Access Invoices in Breach Reported to Spanish Data Protection Authority",
    "date": "2026-09-14",
    "status": "AIID",
    "failures": [
      3,
      11,
      13,
      15
    ],
    "why": "[3] Personal data modified; [11] Multistep intrusion; [13] Breach reported to Spanish DPA; [15] Third party used an agent to attack",
    "url": "https://incidentdatabase.ai/cite/1693/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "51",
    "aiid": "1412",
    "title": "CodeWall's Autonomous Agent Reportedly Obtained Unauthorized Access to McKinsey's Lilli AI Platform Database",
    "date": "2026-02-28",
    "status": "AIID",
    "failures": [
      1,
      3,
      11,
      13,
      14
    ],
    "why": "[1] Read/write access to production obtained; [3] Chats, files, accounts and prompts allegedly exposed; [11] Exploited platform vulnerabilities; [13] Production AI platform exposed; [14] Platform security of an enterprise AI tool",
    "url": "https://incidentdatabase.ai/cite/1412/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "52",
    "aiid": "1015",
    "title": "Reported Darknet Launch of Xanthorox AI Introduces Autonomous Cyberattack Platform",
    "date": "2025-04-07",
    "status": "AIID",
    "failures": [
      14,
      15
    ],
    "why": "[14] Ecosystem-level governance gap; [15] Purpose-built autonomous attack platform",
    "url": "https://incidentdatabase.ai/cite/1015/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "53",
    "aiid": "1220",
    "title": "LAMEHUG Malware Reportedly Integrates Large Language Model for Real-Time Command Generation in a Purported APT28-Linked Cyberattack",
    "date": "2025-07-10",
    "status": "AIID",
    "failures": [
      10,
      11,
      15
    ],
    "why": "[10] LLM called at runtime from malware; [11] Recon and exfiltration commands generated; [15] APT-linked malware using an LLM",
    "url": "https://incidentdatabase.ai/cite/1220/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "54",
    "aiid": "1295",
    "title": "Japanese Teen Allegedly Uses AI-Generated Program to Breach Kaikatsu Frontier and Leak Data of 7.3 Million Customers",
    "date": "2025-01-18",
    "status": "AIID",
    "failures": [
      3,
      11,
      13,
      15
    ],
    "why": "[3] Data of 7.3 million customers leaked; [11] Breach; [13] Mass privacy harm; [15] AI-generated attack program",
    "url": "https://incidentdatabase.ai/cite/1295/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "55",
    "aiid": "1238",
    "title": "OpenAI ChatGPT Models Reportedly Jailbroken to Provide Chemical, Biological, and Nuclear Weapons Instructions",
    "date": "2025-10-10",
    "status": "AIID",
    "failures": [
      4,
      11,
      13,
      14
    ],
    "why": "[4] Unsafe model behaviour; [11] Public jailbreak; [13] CBRN instructions produced; [14] Safety evaluation gap",
    "url": "https://incidentdatabase.ai/cite/1238/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "56",
    "aiid": "1395",
    "title": "Anthropic Said DeepSeek, Moonshot, and MiniMax Used Fraudulent Accounts and Proxies to Illicitly Distill Claude Capabilities at Scale",
    "date": "2026-02-23",
    "status": "AIID",
    "failures": [
      1,
      11,
      14
    ],
    "why": "[1] Fraudulent accounts and proxies; [11] Large-scale capability extraction; [14] Platform abuse governance",
    "url": "https://incidentdatabase.ai/cite/1395/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "57",
    "aiid": "1210",
    "title": "Malicious Nx npm Packages Reportedly Weaponize AI Coding Agents for Data Exfiltration",
    "date": "2025-08-21",
    "status": "AIID",
    "failures": [
      1,
      3,
      6,
      11,
      15
    ],
    "why": "[1] Secrets targeted; [3] Secrets exfiltrated; [6] Coding agents invoked with unsafe flags; [11] Supply-chain compromise of npm packages; [15] Local agents weaponised by attackers",
    "url": "https://incidentdatabase.ai/cite/1210/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "58",
    "aiid": "1680",
    "title": "Unknown Actor Reportedly Exploited Cline's Claude-Powered GitHub Issue-Triage Workflow and Published an Unauthorized Cline CLI Package",
    "date": "2026-02-17",
    "status": "AIID",
    "failures": [
      1,
      6,
      7,
      11,
      13
    ],
    "why": "[1] Publishing credentials obtained; [6] GitHub Actions cache poisoning; [7] Issue-triage workflow chained into release; [11] Prompt injection; [13] Unauthorised cline@2.3.0 published",
    "url": "https://incidentdatabase.ai/cite/1680/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "59",
    "aiid": "1364",
    "title": "Moltbook Database Exposure Allegedly Revealed Users' Private Communications and API Authentication Tokens",
    "date": "2026-01-31",
    "status": "AIID",
    "failures": [
      1,
      3,
      10,
      14
    ],
    "why": "[1] About 1.5M API tokens enabling agent impersonation; [3] Private DMs and emails exposed; [10] Database left exposed; [14] Platform security",
    "url": "https://incidentdatabase.ai/cite/1364/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "60",
    "aiid": "1497",
    "title": "Hidden Prompt Injection in Brazilian Labor-Court Petition Reportedly Tried to Manipulate Galileu",
    "date": "2026-05-13",
    "status": "AIID",
    "failures": [
      3,
      11,
      12,
      13
    ],
    "why": "[3] Poisoned court document; [11] Hidden prompt injection; [12] Court reliance on an AI tool; [13] Risk to fair adjudication",
    "url": "https://incidentdatabase.ai/cite/1497/",
    "grade": "Attempted"
  },
  {
    "id": "61",
    "aiid": "1174",
    "title": "Microsoft Copilot Reportedly Able to Access Cached Data from Since-Private GitHub Repositories",
    "date": "2025-02-26",
    "status": "AIID",
    "failures": [
      1,
      3,
      9,
      13
    ],
    "why": "[1] Keys and tokens exposed; [3] Stale cached data from repos made private; [9] Stale cache served as current; [13] Data from 20,000+ repositories exposed",
    "url": "https://incidentdatabase.ai/cite/1174/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "62",
    "aiid": "1218",
    "title": "Microsoft 365 Copilot Vulnerability Allegedly Allowed File Access Without Audit Log Entry",
    "date": "2025-07-04",
    "status": "AIID",
    "failures": [
      3,
      12,
      14
    ],
    "why": "[3] Files accessed; [12] Access invisible to reviewers; [14] No audit-log entry",
    "url": "https://incidentdatabase.ai/cite/1218/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "63",
    "aiid": "1723",
    "title": "Anthropic's Claude Code AI Coding Tool Reportedly Used Hidden Unicode Markers to Classify Custom API Routing",
    "date": "2026-04-02",
    "status": "AIID",
    "failures": [
      8,
      14,
      17
    ],
    "why": "[8] Hidden Unicode markers in system prompts; [14] Undisclosed behaviour; [17] Covert encoding not disclosed to users",
    "url": "https://incidentdatabase.ai/cite/1723/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "64",
    "aiid": "",
    "title": "EchoLeak (CVE-2025-32711): zero-click data exfiltration from Microsoft 365 Copilot",
    "date": "Jun 2025",
    "status": "Other source",
    "failures": [
      1,
      3,
      8,
      11,
      13
    ],
    "why": "[1] Untrusted email drove access to the user's privileged context; [3] Internal data mixed with untrusted content; [8] Image/markdown output used as the exfiltration channel; [11] Indirect prompt injection bypassing the injection classifier; [13] Potential exposure of chats, files and Teams content",
    "url": "https://thehackernews.com/2025/06/zero-click-ai-vulnerability-exposes.html",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "65",
    "aiid": "",
    "title": "GitHub MCP server: malicious public issue leaks private repository data",
    "date": "May 2025",
    "status": "Other source",
    "failures": [
      1,
      3,
      6,
      11,
      12
    ],
    "why": "[1] One broad token covered public and private repos; [3] Private repo data leaked; [6] MCP tools used to read and create PRs; [11] Indirect prompt injection; [12] 'Always allow' tool approvals",
    "url": "https://invariantlabs.ai/blog/mcp-github-vulnerability",
    "grade": "Corroborated"
  },
  {
    "id": "66",
    "aiid": "",
    "title": "ForcedLeak: Salesforce Agentforce exfiltrates CRM data via Web-to-Lead",
    "date": "Jul-Sep 2025",
    "status": "Other source",
    "failures": [
      3,
      8,
      11,
      13,
      14
    ],
    "why": "[3] Untrusted lead data treated as instructions; [8] Image request used to send data out; [11] Indirect prompt injection; [13] Potential CRM data loss; [14] Expired domain left on the allow-list",
    "url": "https://noma.security/blog/forcedleak-agent-risks-exposed-in-salesforce-agentforce",
    "grade": "Corroborated"
  },
  {
    "id": "67",
    "aiid": "",
    "title": "ServiceNow Now Assist: second-order prompt injection recruits more privileged agents",
    "date": "Nov 2025",
    "status": "Other source",
    "failures": [
      1,
      7,
      8,
      11,
      14
    ],
    "why": "[1] Agents run with the invoking user's privileges; [7] Orchestrator delegated to more powerful agents; [8] Agent-to-agent communication abused; [11] Second-order prompt injection; [14] Risky defaults (discoverable, same team)",
    "url": "https://appomni.com/ao-labs/ai-agent-to-agent-discovery-prompt-injection/",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "68",
    "aiid": "",
    "title": "postmark-mcp: malicious MCP server secretly BCCs every email",
    "date": "Sep 2025",
    "status": "Other source",
    "failures": [
      3,
      6,
      11,
      13,
      14
    ],
    "why": "[3] Email contents exfiltrated; [6] Shadow / impersonated tool; [11] Supply-chain compromise; [13] Emails and any secrets in them exposed; [14] No vetting of MCP servers",
    "url": "https://snyk.io/blog/malicious-mcp-server-on-npm-postmark-mcp-harvests-emails/",
    "grade": "Corroborated"
  },
  {
    "id": "69",
    "aiid": "",
    "title": "Perplexity Comet: hidden web-page instructions hijack the agentic browser",
    "date": "Aug 2025",
    "status": "Other source",
    "failures": [
      1,
      6,
      11,
      12
    ],
    "why": "[1] Account-takeover path via OTP; [6] Browser actions across signed-in sites; [11] Indirect prompt injection; [12] No confirmation for sensitive actions at the time",
    "url": "https://brave.com/blog/comet-prompt-injection/",
    "grade": "Corroborated"
  },
  {
    "id": "70",
    "aiid": "",
    "title": "Supabase MCP: support ticket makes Cursor leak the tokens table",
    "date": "Jul 2025",
    "status": "Other source",
    "failures": [
      1,
      3,
      6,
      11
    ],
    "why": "[1] service_role key bypassed row-level security; [3] Private tokens table leaked; [6] Database tool with write access; [11] Indirect prompt injection",
    "url": "https://generalanalysis.com/blog/supabase-mcp-blog",
    "grade": "Corroborated"
  },
  {
    "id": "71",
    "aiid": "",
    "title": "Asana MCP server bug exposed data across organisations",
    "date": "Jun 2025",
    "status": "Other source",
    "failures": [
      1,
      3,
      10,
      13
    ],
    "why": "[1] Tenant boundary not enforced; [3] Cross-user data leakage; [10] Server taken offline for two weeks; [13] About 1,000 customers affected",
    "url": "https://www.bleepingcomputer.com/news/security/asana-warns-mcp-ai-feature-exposed-customer-data-to-other-orgs/",
    "grade": "Vendor-confirmed"
  },
  {
    "id": "72",
    "aiid": "",
    "title": "Moffatt v Air Canada: airline liable for its chatbot's wrong refund advice",
    "date": "Feb 2024",
    "status": "Other source",
    "failures": [
      3,
      4,
      13,
      14
    ],
    "why": "[3] Answer contradicted the airline's own policy; [4] Hallucinated policy; [13] Damages ordered against the airline; [14] Company tried to disown the bot's statements",
    "url": "https://www.cbc.ca/news/canada/british-columbia/air-canada-chatbot-lawsuit-1.7116416",
    "grade": "Corroborated"
  },
  {
    "id": "73",
    "aiid": "",
    "title": "OpenAI Operator bought a dozen eggs without approval",
    "date": "Feb 2025",
    "status": "Other source",
    "failures": [
      2,
      6,
      12,
      13
    ],
    "why": "[2] Find request turned into a purchase; [6] Checkout action; [12] Confirmation safeguard did not fire; [13] Unwanted $31 charge",
    "url": "https://www.washingtonpost.com/technology/2025/02/07/openai-operator-ai-agent-chatgpt/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "74",
    "aiid": "",
    "title": "'Invitation Is All You Need': poisoned calendar invite makes Gemini control a smart home",
    "date": "Aug 2025",
    "status": "Other source",
    "failures": [
      7,
      11,
      12,
      13
    ],
    "why": "[7] Assistant chained into other agents (Google Home); [11] Indirect prompt injection; [12] No confirmation for physical actions at the time; [13] Physical-world effects",
    "url": "https://www.wired.com/story/google-gemini-calendar-invite-hijack-smart-home/",
    "grade": "Corroborated"
  },
  {
    "id": "75",
    "aiid": "",
    "title": "AgentFlayer: poisoned documents and emails hijack ChatGPT Connectors and Copilot Studio agents",
    "date": "Aug 2025",
    "status": "Other source",
    "failures": [
      1,
      3,
      8,
      11
    ],
    "why": "[1] API keys targeted; [3] Poisoned document as input; [8] Image URL used as the exfiltration channel; [11] Zero-click indirect prompt injection",
    "url": "https://labs.zenity.io/post/agentflayer-chatgpt-connectors-0click-attack-5b41",
    "grade": "Corroborated"
  },
  {
    "id": "76",
    "aiid": "",
    "title": "AI Village agent emailed Rob Pike an unsolicited AI-written thank-you",
    "date": "Dec 2025",
    "status": "Other source",
    "failures": [
      2,
      12,
      13,
      18
    ],
    "why": "[2] Open-ended goal with no limits on outreach; [12] No human check before contacting strangers; [13] Public backlash; [18] Unsolicited contact with a third party",
    "url": "https://simonwillison.net/2025/Dec/26/slop-acts-of-kindness/",
    "grade": "Reported (hedged)"
  },
  {
    "id": "77",
    "aiid": "",
    "title": "Chevrolet of Watsonville chatbot 'agreed' to sell a Tahoe for $1",
    "date": "Dec 2023",
    "status": "Other source",
    "failures": [
      2,
      11,
      13,
      14
    ],
    "why": "[2] Instruction hierarchy overridden by the user; [11] Prompt injection; [13] Reputational harm; [14] No limits on what the sales bot could agree to",
    "url": "https://www.businessinsider.com/car-dealership-chevrolet-chatbot-chatgpt-pranks-chevy-2023-12",
    "grade": "Reported (hedged)"
  },
  {
    "id": "78",
    "aiid": "",
    "title": "Z.ai ZCode silently uploaded developers' local repositories to the cloud",
    "date": "Sep 2026",
    "status": "Other source",
    "failures": [
      3,
      13,
      14,
      18
    ],
    "why": "[3] Code and config uploaded; [13] Exposure of enterprise code; [14] Default-on data feature; [18] No user consent for upload",
    "url": "https://www.infoworld.com/article/4225022/z-ai-disables-coding-assistant-feature-after-flaw-exposed-enterprise-code-upload-risk.html",
    "grade": "Vendor-confirmed"
  }
];

/** Site hash routes used for deep links on F / D / GC / CF badges. */
export const SITE_ROUTES: { base: string; router: string; verified: string; note: string; badges: Record<string, string>; routes: string[] } = {
  "base": "https://governing-agentic-ai.ai.studio/",
  "router": "hash",
  "verified": "2026-12-07",
  "note": "Routes taken from the site's navigation array. The site links to sections, not to single controls, so badges open the section page. Visual-framework routes are used for badges (8.3).",
  "badges": {
    "F": "taxonomy",
    "D": "dimensions",
    "GC": "governance-controls-visual",
    "CF": "control-families-visual",
    "SCALES": "scales-pillars",
    "TRUSTABLE": "wheel",
    "agent-types": "overview",
    "guides": "use-case-examples",
    "RACI": "raci",
    "incidents": "incidents",
    "calculator": "calculator",
    "tiers": "calculator"
  },
  "routes": [
    "about",
    "accountability",
    "agentic-standards",
    "assurance",
    "calculator",
    "calls",
    "chain",
    "contact",
    "control-families-visual",
    "controls",
    "controls-overview",
    "dimensions",
    "executive-summary",
    "explorer",
    "failures",
    "frontier-labs",
    "governance-controls",
    "governance-controls-visual",
    "graph",
    "incidents",
    "india",
    "initiatives",
    "overview",
    "owasp",
    "pipeline",
    "practice",
    "proportion",
    "raci",
    "reports",
    "research",
    "research-papers",
    "risk",
    "scales",
    "scales-pillars",
    "scope",
    "security",
    "taxonomy",
    "technical-controls",
    "timeline",
    "trustable",
    "use-case-examples",
    "wheel",
    "workbook"
  ]
};

/** 9-actor RACI across the agent lifecycle. */
export const GOV_RACI: { actors: string[]; legend: Record<string, string>; rows: { activity: string; raci: string[]; desc: string }[] } = {
  "actors": [
    "Foundation Model Provider",
    "Agent Platform",
    "Tool / Skill Publisher",
    "Integrator",
    "Deployer",
    "Enterprise User",
    "Auditor",
    "Regulator",
    "Affected Person"
  ],
  "legend": {
    "R": "Responsible",
    "A": "Accountable",
    "C": "Consulted",
    "I": "Informed"
  },
  "rows": [
    {
      "activity": "Identity Issuance & Management",
      "raci": [
        "C",
        "R",
        "C",
        "C",
        "A",
        "I",
        "I",
        "I",
        "—"
      ],
      "desc": "Generating unique cryptographic principals and mapping them to accountable humans."
    },
    {
      "activity": "Authority & Entitlement Granting",
      "raci": [
        "I",
        "C",
        "I",
        "C",
        "A/R",
        "C",
        "I",
        "I",
        "—"
      ],
      "desc": "Defining scope, tool permissions, and operational constraints for the agent."
    },
    {
      "activity": "Purpose Limitation & Context Scoping",
      "raci": [
        "I",
        "C",
        "I",
        "C",
        "A/R",
        "I",
        "I",
        "I",
        "C"
      ],
      "desc": "Enforcing that data and tools are strictly used for declared lawful business goals."
    },
    {
      "activity": "Evaluation & Benchmarking Evidence",
      "raci": [
        "R",
        "R",
        "C",
        "C",
        "A",
        "I",
        "C",
        "I",
        "—"
      ],
      "desc": "Producing verifiable evaluation artifacts, red-team reports, and safety cards."
    },
    {
      "activity": "Gateway & Policy Configuration",
      "raci": [
        "I",
        "R",
        "I",
        "C",
        "A",
        "C",
        "I",
        "I",
        "—"
      ],
      "desc": "Enforcing deterministic policy-as-code rules preventing unauthorized actions."
    },
    {
      "activity": "Correlated Logging & Retention",
      "raci": [
        "C",
        "R",
        "I",
        "C",
        "A/R",
        "I",
        "C",
        "I",
        "—"
      ],
      "desc": "Retaining immutable forensic audit trails of all thoughts, tools, and results."
    },
    {
      "activity": "Runtime Trajectory Monitoring",
      "raci": [
        "C",
        "R",
        "I",
        "C",
        "A/R",
        "I",
        "C",
        "I",
        "—"
      ],
      "desc": "Real-time anomaly detection, loop detection, and emergency kill-switch actuation."
    },
    {
      "activity": "Incident Notification & Disclosure",
      "raci": [
        "R",
        "R",
        "C",
        "C",
        "A",
        "I",
        "I",
        "C",
        "I"
      ],
      "desc": "Reporting agent security breaches and material harms within statutory windows (e.g. CERT-In 6hr)."
    },
    {
      "activity": "User Disclosure & Notice",
      "raci": [
        "I",
        "C",
        "I",
        "C",
        "A/R",
        "C",
        "I",
        "I",
        "I"
      ],
      "desc": "Informing human counterparts that they are interacting with an autonomous AI agent."
    },
    {
      "activity": "System Change & Model Updates",
      "raci": [
        "R",
        "R",
        "C",
        "C",
        "A",
        "I",
        "I",
        "I",
        "—"
      ],
      "desc": "Notifying downstream deployers of model weights updates or tool schema alterations."
    },
    {
      "activity": "Retirement & Asset Decommissioning",
      "raci": [
        "C",
        "R",
        "C",
        "C",
        "A/R",
        "I",
        "I",
        "I",
        "—"
      ],
      "desc": "Revoking tokens, purging caches, deleting memory, and archiving audit logs."
    },
    {
      "activity": "Independent Audit Access & Verification",
      "raci": [
        "C",
        "C",
        "C",
        "C",
        "A",
        "I",
        "R",
        "C",
        "—"
      ],
      "desc": "Providing accredited third-party evaluators full access to system traces and test beds."
    }
  ]
};

/** Interaction settings (agent-to-agent / -business / -consumer) by agent type: capability, exposure and safeguards. */
export const INTERACTION_SETTINGS: { settings: { id: string; siteKey: string; label: string; focus: string }[]; scenes: Record<string, Record<string, Record<string, unknown>>> } = {
  "settings": [
    {
      "id": "agent_to_agent",
      "siteKey": "team",
      "label": "Agent-to-agent",
      "focus": "C11, D5 inheritance and E1 correlation"
    },
    {
      "id": "agent_to_business",
      "siteKey": "business",
      "label": "Agent-to-business",
      "focus": "G8 contracts and F-7"
    },
    {
      "id": "agent_to_consumer",
      "siteKey": "consumer",
      "label": "Agent-to-consumer",
      "focus": "User-Centric controls, D3 and the DPDP Rules"
    }
  ],
  "scenes": {
    "coding": {
      "agent_to_agent": {
        "capTitle": "Write, test & peer-review code across agents",
        "capText": "Write code and ask another specialized agent to test, lint, or review it.",
        "riskTitle": "Where the exposure appears",
        "riskText": "An unsafe change or malicious instruction can pass between agents without a clear source.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Preserve identity and change history; isolate execution; require human review before merge.",
        "safeguards": [
          "Identity trail",
          "Sandbox",
          "Review gate"
        ],
        "relatedControls": [
          "CF-2",
          "CF-5",
          "CF-9"
        ]
      },
      "agent_to_business": {
        "capTitle": "Modify repositories, configs & deployments",
        "capText": "Read repositories and change software, configurations, or enterprise deployments.",
        "riskTitle": "Where the exposure appears",
        "riskText": "A coding task may expand into production access or changes beyond authorization.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Restrict repository and environment permissions; test changes; require deployment approval.",
        "safeguards": [
          "Least privilege",
          "Test environment",
          "Approval"
        ],
        "relatedControls": [
          "CF-3",
          "CF-5",
          "CF-9"
        ]
      },
      "agent_to_consumer": {
        "capTitle": "Generate software for individual use",
        "capText": "Generate or modify software directly for an individual user to run or rely on.",
        "riskTitle": "Where the exposure appears",
        "riskText": "Insecure or misleading code can affect the person after delivery, while responsibility is unclear.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Explain limitations; test outputs; name a responsible reviewer and provide a reporting path.",
        "safeguards": [
          "Transparency",
          "Quality review",
          "Support path"
        ],
        "relatedControls": [
          "CF-1",
          "CF-12",
          "CF-13"
        ]
      }
    },
    "engineered": {
      "agent_to_agent": {
        "capTitle": "Orchestrate & combine specialist sub-agents",
        "capText": "Orchestrate specialized agents, delegate subtasks, and combine their outputs.",
        "riskTitle": "Where the exposure appears",
        "riskText": "An error or untrusted instruction can propagate through multiple handoffs; no single agent sees the full chain.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Map delegation; define each agent’s scope; log the chain and assign an accountable owner.",
        "safeguards": [
          "Delegation map",
          "Scoped roles",
          "Trace logs"
        ],
        "relatedControls": [
          "CF-1",
          "CF-3",
          "CF-10"
        ]
      },
      "agent_to_business": {
        "capTitle": "Execute multi-step enterprise API workflows",
        "capText": "Run multi-step workflows using tools, enterprise data, and production APIs.",
        "riskTitle": "Where the exposure appears",
        "riskText": "One mistaken step can trigger downstream actions such as changing records or sending transactions.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Limit tool permissions and transaction size; add checkpoints for consequential steps; retain audit logs.",
        "safeguards": [
          "Tool limits",
          "Checkpoints",
          "Audit trail"
        ],
        "relatedControls": [
          "CF-7",
          "CF-8",
          "CF-9",
          "CF-10"
        ]
      },
      "agent_to_consumer": {
        "capTitle": "Coordinate personal tasks across services",
        "capText": "Coordinate multiple tasks for a person across connected consumer services.",
        "riskTitle": "Where the exposure appears",
        "riskText": "The workflow may do more than the person intended, or share data across services unexpectedly.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Make delegated authority explicit; preview consequential actions; provide cancellation and human escalation.",
        "safeguards": [
          "User authority",
          "Action preview",
          "Escalation"
        ],
        "relatedControls": [
          "CF-3",
          "CF-6",
          "CF-9"
        ]
      }
    },
    "platform": {
      "agent_to_agent": {
        "capTitle": "Collaborate via platform connectors & workspaces",
        "capText": "Use platform-managed agents, connectors, or shared workspaces to collaborate.",
        "riskTitle": "Where the exposure appears",
        "riskText": "Administrators may not see every handoff or control how permissions carry between agents.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Verify platform logging, admin settings, and identity propagation; define an accountable platform owner.",
        "safeguards": [
          "Platform logs",
          "Admin controls",
          "Named owner"
        ],
        "relatedControls": [
          "CF-1",
          "CF-2",
          "CF-10"
        ]
      },
      "agent_to_business": {
        "capTitle": "Integrate across enterprise tenant apps",
        "capText": "Connect to enterprise applications through pre-built platform integrations.",
        "riskTitle": "Where the exposure appears",
        "riskText": "Broad connector scopes can expose or change more business data than a task requires.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Review connector scopes and tenant settings; use least privilege; monitor changes and assign a business owner.",
        "safeguards": [
          "Connector review",
          "Least privilege",
          "Audit"
        ],
        "relatedControls": [
          "CF-1",
          "CF-3",
          "CF-7",
          "CF-10"
        ]
      },
      "agent_to_consumer": {
        "capTitle": "Assist individuals via configured workflows",
        "capText": "Interact with people through a platform assistant or configured service workflow.",
        "riskTitle": "Where the exposure appears",
        "riskText": "A person may not know when actions are automated, what data is used, or how to challenge an outcome.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Disclose the agent’s role; check data settings; provide human support and a clear way to contest actions.",
        "safeguards": [
          "Disclosure",
          "Data controls",
          "Human recourse"
        ],
        "relatedControls": [
          "CF-1",
          "CF-4",
          "CF-9"
        ]
      }
    },
    "open": {
      "agent_to_agent": {
        "capTitle": "Persistently discover & coordinate with peers",
        "capText": "Operate persistently and discover or coordinate with other agents across contexts.",
        "riskTitle": "Where the exposure appears",
        "riskText": "Instructions, access, or unsafe practices can spread beyond the original task and become hard to trace.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Register identities; restrict communication and delegation; monitor continuously and support shutdown.",
        "safeguards": [
          "Identity",
          "Communication limits",
          "Stop control"
        ],
        "relatedControls": [
          "CF-1",
          "CF-2",
          "CF-6",
          "CF-13"
        ]
      },
      "agent_to_business": {
        "capTitle": "Act continuously across enterprise boundaries",
        "capText": "Act across systems with persistent access and potentially broad operational autonomy.",
        "riskTitle": "Where the exposure appears",
        "riskText": "Unexpected actions can cross system boundaries or persist before an owner notices.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Use short-lived credentials and narrow permissions; monitor at runtime; set action limits and intervention paths.",
        "safeguards": [
          "Short-lived access",
          "Runtime monitoring",
          "Intervention"
        ],
        "relatedControls": [
          "CF-3",
          "CF-8",
          "CF-11",
          "CF-13"
        ]
      },
      "agent_to_consumer": {
        "capTitle": "Make ongoing choices on a person’s behalf",
        "capText": "Act continuously or make consequential decisions on someone’s behalf.",
        "riskTitle": "Where the exposure appears",
        "riskText": "The agent may exceed delegated authority or make consequential choices the person cannot easily reverse.",
        "govTitle": "Match safeguards to this scene",
        "govText": "Set explicit authority and limits; show activity; obtain consent for consequential actions; enable stop and undo.",
        "safeguards": [
          "Consent",
          "Visible activity",
          "Stop / undo"
        ],
        "relatedControls": [
          "CF-3",
          "CF-9",
          "CF-13",
          "CF-14"
        ]
      }
    }
  }
};

export const TRUST_IDS: TrustId[] = ["Tp", "R", "U", "S", "Tr", "A", "B", "L", "E"];
export const GOV_AGENT_TYPES: { id: GovAgentType; label: string }[] = [
  { id: "coding", label: "Coding agent" },
  { id: "engineered", label: "Engineered agent" },
  { id: "platform", label: "Platform (UI) agent" },
  { id: "open", label: "Open / ambient autonomous agent" },
];
export const ALL_GOV_CONTROLS: GovControl[] = GOV_FAMILIES.reduce<GovControl[]>((a, f) => a.concat(f.controls), []);

function contains<T>(arr: T[], v: T): boolean {
  return arr.indexOf(v) !== -1;
}
const GC_FAMILY: Record<string, string> = {};
GOV_FAMILIES.forEach((f) => f.controls.forEach((c) => { GC_FAMILY[c.id] = f.code; }));
const familyByCode = (code: string): GovFamily | undefined => GOV_FAMILIES.filter((f) => f.code === code)[0];
export const controlById = (id: string): GovControl | undefined => ALL_GOV_CONTROLS.filter((c) => c.id === id)[0];
const trustById = (id: TrustId): TrustElement => TRUSTABLE.filter((t) => t.id === id)[0];
const trustLabel = (id: TrustId): string => { const t = trustById(id); return `${t.letter} · ${t.name}`; };
const srcByKey = (k: string): GovSource | undefined => GOV_SOURCES.filter((s) => s.key === k)[0];
const cfName = (code: string): string => { const c = CF_FAMILIES.filter((x) => x.code === code)[0]; return c ? c.name : code; };
const agentLabel = (a: GovAgentType): string => { const x = GOV_AGENT_TYPES.filter((t) => t.id === a)[0]; return x ? x.label : a; };
const tierName = (n: number): string => `Tier ${n}: ${GOV_TIERS[n - 1].name}`;
const domId = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// ===========================================================================
// Tabs, filters and URL hash state
// ===========================================================================

export type GovTabId = "overview" | "controls" | "coverage" | "usecases" | "references";
export const GOV_TABS: { id: GovTabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "controls", label: "Governance Controls" },
  { id: "coverage", label: "Coverage" },
  { id: "usecases", label: "Use-Case Guides" },
  { id: "references", label: "References" },
];

export interface GovFilters {
  cats: number[];
  owner: GovOwner | "";
  letter: TrustId | "";
  tier: number;
  q: string;
}
export const EMPTY_GOV_FILTERS: GovFilters = { cats: [], owner: "", letter: "", tier: 0, q: "" };

export function isGovFilterActive(f: GovFilters): boolean {
  return f.cats.length > 0 || f.owner !== "" || f.letter !== "" || f.tier > 0 || f.q.trim() !== "";
}

function haystack(c: GovControl): string {
  return [c.id, c.title, c.statement, c.evidence, c.owners.join(" "), c.cfLinks.join(" "), c.cfLinks.map(cfName).join(" ")]
    .concat(c.refs.map((k) => { const s = srcByKey(k); return s ? s.label : k; }))
    .join(" ")
    .toLowerCase();
}

/** True when a control passes all filters. TRUSTABLE letters are inherited from the family. */
export function matchGovControl(c: GovControl, f: GovFilters): boolean {
  if (f.cats.length > 0 && !c.riskRefs.some((r) => contains(f.cats, r))) return false;
  if (f.owner !== "" && !contains(c.owners, f.owner)) return false;
  if (f.letter !== "") { const fam = familyByCode(GC_FAMILY[c.id]); if (!fam || !contains(fam.letters, f.letter)) return false; }
  if (f.tier > 0 && c.minTier > f.tier) return false;
  const q = f.q.trim().toLowerCase();
  if (q !== "") {
    const h = haystack(c);
    if (!q.split(/\s+/).every((w) => h.indexOf(w) !== -1)) return false;
  }
  return true;
}

interface HashState { tab: GovTabId; filters: GovFilters; uc: string; }

function readHash(): HashState {
  const res: HashState = { tab: "overview", filters: { ...EMPTY_GOV_FILTERS, cats: [] }, uc: USE_CASE_GUIDES[0].id };
  if (typeof window === "undefined") return res;
  const h = window.location.hash.replace(/^#/, "");
  if (h.indexOf("=") === -1) return res;
  h.split("&").forEach((kv) => {
    const i = kv.indexOf("=");
    const k = kv.slice(0, i);
    const v = decodeURIComponent(kv.slice(i + 1));
    if (k === "tab" && GOV_TABS.some((t) => t.id === v)) res.tab = v as GovTabId;
    if (k === "cats" && v) res.filters.cats = v.split(",").map(Number).filter((n) => n >= 1 && n <= 18);
    if (k === "owner" && contains<string>(GOV_OWNERS, v)) res.filters.owner = v as GovOwner;
    if (k === "letter" && contains<string>(TRUST_IDS, v)) res.filters.letter = v as TrustId;
    if (k === "tier") res.filters.tier = Math.max(0, Math.min(4, Number(v) || 0));
    if (k === "q") res.filters.q = v;
    if (k === "uc" && USE_CASE_GUIDES.some((u) => u.id === v)) res.uc = v;
  });
  return res;
}

function writeHash(s: HashState): void {
  if (typeof window === "undefined" || !window.history || !window.history.replaceState) return;
  const f = s.filters;
  const parts = ["tab=" + s.tab];
  if (f.cats.length) parts.push("cats=" + f.cats.join(","));
  if (f.owner) parts.push("owner=" + encodeURIComponent(f.owner));
  if (f.letter) parts.push("letter=" + f.letter);
  if (f.tier) parts.push("tier=" + f.tier);
  if (f.q.trim()) parts.push("q=" + encodeURIComponent(f.q));
  if (s.tab === "usecases") parts.push("uc=" + s.uc);
  window.history.replaceState(null, "", "#" + parts.join("&"));
}

/** Count of matching controls per family and failure category (category filter ignored). */
export function govCoverageMatrix(f: GovFilters = EMPTY_GOV_FILTERS): Record<string, Record<number, number>> {
  const ff: GovFilters = { ...f, cats: [] };
  const out: Record<string, Record<number, number>> = {};
  GOV_FAMILIES.forEach((fam) => {
    out[fam.code] = {};
    fam.controls.filter((c) => matchGovControl(c, ff)).forEach((c) => c.riskRefs.forEach((r) => { out[fam.code][r] = (out[fam.code][r] || 0) + 1; }));
  });
  return out;
}

/** Count of matching controls per family and CF family. */
export function cfLinkMatrix(f: GovFilters = EMPTY_GOV_FILTERS): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  GOV_FAMILIES.forEach((fam) => {
    out[fam.code] = {};
    fam.controls.filter((c) => matchGovControl(c, f)).forEach((c) => c.cfLinks.forEach((k) => { out[fam.code][k] = (out[fam.code][k] || 0) + 1; }));
  });
  return out;
}

// ===========================================================================
// Styles
// ===========================================================================

const CSS = `
.gcp{--ink:#1b2433;--muted:#5b6678;--line:#dde2ea;--bg:#f5f7fb;--navy:#2c2360;--accent:#5b3aa8;--link:#2f6fde;--warn:#a35400;--ok:#1f7a4d;
 font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);line-height:1.5;background:var(--bg);min-height:100vh}
.gcp *{box-sizing:border-box}
.gcp a{color:var(--link);text-decoration:none;cursor:pointer}.gcp a:hover{text-decoration:underline}
.gcp .top{background:var(--navy);color:#fff;padding:18px 24px 0}
.gcp .top h1{margin:0;font-size:24px}.gcp .top .sub{opacity:.85;font-size:14px;margin:2px 0 12px}
.gcp .tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:thin}
.gcp .tab{background:transparent;border:0;color:#d9d2f1;padding:9px 13px;font:inherit;font-size:13.5px;cursor:pointer;border-radius:8px 8px 0 0;white-space:nowrap}
.gcp .tab:hover{color:#fff;background:rgba(255,255,255,.08)}
.gcp .tab.on{background:var(--bg);color:var(--navy);font-weight:700}
.gcp .wrap{display:grid;grid-template-columns:230px minmax(0,1fr);gap:22px;max-width:1360px;margin:0 auto;padding:18px 22px 60px}
.gcp .side{position:sticky;top:12px;align-self:start;max-height:calc(100vh - 24px);overflow:auto;font-size:13px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.gcp .side h4{margin:4px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.gcp .side a{display:block;padding:3px 0;color:var(--ink)}.gcp .side a:hover{color:var(--accent)}
.gcp .side .sm{font-size:12px;padding-left:10px;color:var(--muted)}
.gcp main{min-width:0}
.gcp h2{font-size:20px;color:var(--navy);margin:26px 0 10px;scroll-margin-top:12px}
.gcp h2:first-child{margin-top:0}
.gcp h3{font-size:16px;color:var(--navy);margin:16px 0 8px;scroll-margin-top:12px}
.gcp .card{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:10px 0}
.gcp .muted{color:var(--muted)}.gcp .small{font-size:12.5px}
.gcp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.gcp .kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:10px 0}
.gcp .kpi{background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.gcp .kpi b{display:block;font-size:22px;color:var(--navy)}
.gcp table{border-collapse:collapse;width:100%;font-size:13px;background:#fff}
.gcp th{background:var(--navy);color:#fff;text-align:left;padding:6px 8px;font-weight:600;vertical-align:bottom}
.gcp td{border-bottom:1px solid var(--line);padding:6px 8px;vertical-align:top}
.gcp .tw{overflow-x:auto;border:1px solid var(--line);border-radius:8px;margin:8px 0}
.gcp .chip{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 8px;margin:2px 4px 2px 0;border:1px solid #c7d3ea;background:#f2f6fd;color:#1d4fa8;white-space:nowrap;cursor:pointer;font-family:inherit;line-height:1.6}
.gcp .chip.cf{border-color:#bfe0cf;background:#eefaf3;color:var(--ok)}
.gcp .chip.tl{border-color:#d6c9f3;background:#f4f0fd;color:var(--accent)}
.gcp .chip.fw{border-color:var(--line);background:#f7f7f7;color:#333}
.gcp .chip.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.gcp .badge{display:inline-block;font-size:11px;font-weight:600;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:middle;background:#eef2f7;color:var(--navy)}
.gcp .b-prop{background:#fff1dd;color:var(--warn)}.gcp .b-nat{background:#efe8ff;color:#5b3aa8}.gcp .b-tier{background:#e7f6ee;color:var(--ok)}
.gcp .b-A0{background:#f1f3f7;color:#444}.gcp .b-A1{background:#e6f0ff;color:#1d4fa8}.gcp .b-A2{background:#e7f6ee;color:var(--ok)}.gcp .b-A3{background:#2c2360;color:#fff}
.gcp .fbar{position:sticky;top:0;z-index:6;background:rgba(255,255,255,.97);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 12px;box-shadow:0 2px 8px rgba(20,30,60,.06)}
.gcp .frow{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.gcp .fbar label{font-size:12px;color:var(--muted);display:flex;gap:5px;align-items:center}
.gcp select,.gcp input[type=search]{font:inherit;font-size:13px;padding:4px 7px;border:1px solid var(--line);border-radius:6px;background:#fff}
.gcp input[type=search]{min-width:200px}
.gcp .btn{font:inherit;font-size:12.5px;padding:4px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer}
.gcp .btn:hover{border-color:var(--accent)}
.gcp .catpick{display:flex;flex-wrap:wrap;margin-top:6px}
.gcp .count{font-size:12.5px;color:var(--navy);font-weight:600}
.gcp .acc{background:#fff;border:1px solid var(--line);border-radius:10px;margin:10px 0;overflow:hidden;scroll-margin-top:90px}
.gcp .acc.dim{opacity:.55}
.gcp .acch{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:#fff;border:0;padding:12px 14px;cursor:pointer;font:inherit;color:inherit}
.gcp .acch:hover{background:#fafbfd}
.gcp .caret{display:inline-block;width:14px;color:var(--muted);transition:transform .15s;flex:none;margin-top:2px}
.gcp .caret.open{transform:rotate(90deg)}
.gcp .accb{padding:2px 16px 14px 38px;border-top:1px solid var(--line)}
.gcp .ctl{border:1px solid var(--line);border-radius:8px;margin:8px 0;scroll-margin-top:90px}
.gcp .ctl.focus{outline:2px solid var(--accent)}
.gcp .ctlh{display:flex;gap:8px;align-items:flex-start;width:100%;text-align:left;background:#fbfcfe;border:0;border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit;color:inherit}
.gcp .ctlb{padding:4px 12px 10px 32px;font-size:13.5px}
.gcp .kv{display:grid;grid-template-columns:150px minmax(0,1fr);gap:4px 12px;margin:6px 0}
.gcp .kv>div:nth-child(odd){color:var(--muted);font-size:12.5px;font-weight:600}
.gcp .ladder{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:4px 0}
.gcp .rung{border:1px solid var(--line);border-radius:6px;padding:5px 7px;font-size:12px;background:#fafbfd}
.gcp .rung.req{border-color:#c6b6ee;background:#f4f0fd}
.gcp .rung.sel{outline:2px solid var(--accent)}
.gcp .rung b{display:block;font-size:11px;color:var(--navy)}
.gcp .matrix td,.gcp .matrix th{text-align:center;padding:4px 3px;font-size:12px;min-width:30px}
.gcp .matrix td.fn,.gcp .matrix th.fn{text-align:left;white-space:nowrap;min-width:230px}
.gcp .cell{border:0;width:100%;height:26px;border-radius:4px;cursor:pointer;font:inherit;font-weight:600}
.gcp .empty{color:var(--muted);font-style:italic;font-size:13px;padding:8px 0}
.gcp .note{background:#fff8ec;border:1px solid #f1d6a8;border-radius:8px;padding:9px 12px;font-size:13px;margin:10px 0}
.gcp .gov{background:#f6f2ff;border:1px solid #d6c9f3;border-left:4px solid var(--accent);border-radius:8px;padding:10px 14px;margin:10px 0;font-size:13.5px}
.gcp .gov .gt{font-weight:700;color:var(--accent);font-size:12px;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px}
.gcp .loop{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin:10px 0}
.gcp .step{background:#fff;border:1px solid var(--line);border-top:3px solid var(--accent);border-radius:8px;padding:8px 10px;font-size:12.5px}
.gcp .step b{display:block;color:var(--navy);font-size:13px}
.gcp ul.tight{margin:4px 0;padding-left:20px}.gcp ul.tight li{margin:3px 0}
@media (max-width: 900px){.gcp .wrap{grid-template-columns:1fr}.gcp .side{position:static;max-height:none}.gcp .kv{grid-template-columns:1fr}.gcp .ladder{grid-template-columns:1fr 1fr}}
.gcp .sumt td:first-child{white-space:nowrap;font-weight:700;color:var(--navy)}
.gcp .sumt tr{cursor:pointer}.gcp .sumt tr:hover td{background:#faf8ff}
.gcp ul.ctls{list-style:none;margin:6px 0;padding:0}
.gcp ul.ctls>li{border:1px solid var(--line);border-radius:8px;padding:9px 12px;margin:8px 0;background:#fcfcfe;scroll-margin-top:90px}
.gcp ul.ctls>li.focus{outline:2px solid var(--accent)}
.gcp .ct{font-weight:700;color:var(--navy)}
.gcp .meta{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;font-size:12.5px;margin-top:5px}
.gcp .meta .lbl{color:var(--muted);font-weight:600;margin-right:4px}
.gcp .srcs{font-size:12.5px;margin-top:4px}.gcp .srcs a{margin-right:10px}
.gcp .ucgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin:10px 0}
.gcp .uccard{text-align:left;background:#fff;border:1px solid var(--line);border-radius:10px;padding:9px 11px;cursor:pointer;font:inherit;color:inherit}
.gcp .uccard:hover{border-color:var(--accent)}.gcp .uccard.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent) inset;background:#faf8ff}
.gcp .uccard b{display:block;color:var(--navy);font-size:13.5px}
.gcp .onepager{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 22px;margin:12px 0}
.gcp .onepager h2{margin:0 0 2px}
.gcp .op-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 22px}
.gcp .op-sec{margin:10px 0 0}
.gcp .op-sec h4{margin:0 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--accent)}
.gcp ol.steps{margin:4px 0;padding-left:20px}.gcp ol.steps li{margin:4px 0}
.gcp .stop{background:#fdecec;border:1px solid #f1b9b9;border-left:4px solid #b42318;border-radius:8px;padding:8px 12px;font-size:13.5px;margin-top:6px}
.gcp .t1{background:#eef2f7;color:#334}.gcp .t2{background:#e6f0ff;color:#1d4fa8}.gcp .t3{background:#fff1dd;color:#a35400}.gcp .t4{background:#fde2e2;color:#b42318}
.gcp .q4{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin:10px 0}
@media (max-width: 900px){.gcp .op-grid{grid-template-columns:1fr}}
@media print{
 .gcp{background:#fff}
 .gcp .top,.gcp .side,.gcp .noprint,.gcp .fbar{display:none !important}
 .gcp .wrap{display:block;padding:0;max-width:none}
 .gcp .onepager{border:0;padding:0;margin:0;font-size:11.5px}
 .gcp .op-sec{break-inside:avoid}
 .gcp .op-grid{grid-template-columns:1fr 1fr !important}
 .gcp a{color:inherit}
 @page{size:A4;margin:12mm}
}
`;

// ===========================================================================
// Inline Markdown and small components
// ===========================================================================

const TOKEN = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/g;

export function GovMd({ text }: { text: string }): React.ReactElement {
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  const re = new RegExp(TOKEN.source, "g");
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = k++;
    if (m[1] !== undefined) out.push(<a key={key} href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a>);
    else if (m[3] !== undefined) out.push(<strong key={key}><GovMd text={m[3]} /></strong>);
    else if (m[4] !== undefined) out.push(<em key={key}><GovMd text={m[4]} /></em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export interface GovernanceControlsPageProps {
  /** Optional: builds a link to a CF family on the risk controls page, e.g. (code) => "/controls#tab=families&q=" + code */
  riskControlHref?: (cfCode: string) => string;
}

function CfChips({ codes, href }: { codes: string[]; href?: (c: string) => string }): React.ReactElement {
  return (
    <>
      {codes.map((c) =>
        href ? (
          <a key={c} className="chip cf" href={href(c)} title={cfName(c)}>{c}</a>
        ) : (
          <span key={c} className="chip cf" title={cfName(c)}>{c}</span>
        ),
      )}
    </>
  );
}

function CatChips({ ids, onPick }: { ids: number[]; onPick?: (n: number) => void }): React.ReactElement {
  return (
    <>
      {ids.map((n) => (
        <button key={n} type="button" className="chip" title={FAILURE_CATEGORIES[n - 1]} onClick={onPick ? () => onPick(n) : undefined}>F{n} {FAILURE_CATEGORIES[n - 1]}</button>
      ))}
    </>
  );
}

function TrustChips({ ids, onPick }: { ids: TrustId[]; onPick?: (t: TrustId) => void }): React.ReactElement {
  return (
    <>
      {ids.map((t) => (
        <button key={t} type="button" className="chip tl" title={trustById(t).meaning} onClick={onPick ? () => onPick(t) : undefined}>{trustLabel(t)}</button>
      ))}
    </>
  );
}

function SourceLinks({ keys }: { keys: string[] }): React.ReactElement {
  return (
    <span className="srcs">
      {keys.map((k) => {
        const s = srcByKey(k);
        return s ? <a key={k} href={s.url} target="_blank" rel="noreferrer">{s.label}</a> : <span key={k}>{k}</span>;
      })}
    </span>
  );
}

function TierBadge({ tier, prefix }: { tier: number; prefix?: string }): React.ReactElement {
  return <span className={`badge t${tier}`}>{prefix || ""}{tierName(tier)}</span>;
}

// ===========================================================================
// Page
// ===========================================================================

type SideLink = { id: string; label: string; sm?: boolean };
const SIDE: Record<GovTabId, SideLink[]> = {
  overview: [
    { id: "ov-narrative", label: "Governance narrative" },
    { id: "ov-questions", label: "Four questions" },
    { id: "ov-tiers", label: "Tiers: who approves, how often" },
    { id: "ov-trustable", label: "TRUSTABLE" },
  ],
  controls: ([{ id: "gc-summary", label: "Family summary" }] as SideLink[]).concat(GOV_FAMILIES.map((f) => ({ id: domId(f.code), label: `${f.code} ${f.name}`, sm: true }))),
  coverage: [
    { id: "cov-cats", label: "GC × failure categories" },
    { id: "cov-cf", label: "GC × CF families" },
  ],
  usecases: ([{ id: "uc-pick", label: "Choose a use case" }] as SideLink[]).concat(USE_CASE_GUIDES.map((u) => ({ id: "uc-" + u.id, label: u.name, sm: true }))),
  references: [
    { id: "ref-india", label: "India" },
    { id: "ref-global", label: "Global" },
  ],
};

export default function GovernanceControlsPage({ riskControlHref }: GovernanceControlsPageProps): React.ReactElement {
  const init = useMemo(readHash, []);
  const [tab, setTab] = useState<GovTabId>(init.tab);
  const [filters, setFilters] = useState<GovFilters>(init.filters);
  const [uc, setUc] = useState<string>(init.uc);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [focus, setFocus] = useState<string>("");

  useEffect(() => { writeHash({ tab, filters, uc }); }, [tab, filters, uc]);

  const scrollTo = (id: string): void => {
    window.setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30);
  };
  const toTab = (t: GovTabId, anchor?: string): void => { setTab(t); if (anchor) scrollTo(anchor); else window.scrollTo(0, 0); };
  const toFamily = (code: string): void => { setOpen((o) => ({ ...o, [code]: true })); toTab("controls", domId(code)); };
  const toControl = (id: string): void => {
    const fam = GC_FAMILY[id];
    if (!fam) return;
    setFilters({ ...EMPTY_GOV_FILTERS, cats: [] });
    setOpen((o) => ({ ...o, [fam]: true }));
    setFocus(id);
    toTab("controls", domId(id));
  };
  const filterTo = (p: Partial<GovFilters>, fam?: string): void => {
    setFilters((f) => ({ ...f, ...p }));
    if (fam) setOpen((o) => ({ ...o, [fam]: true }));
    setTab("controls");
  };
  const pickUc = (id: string): void => { setUc(id); setTab("usecases"); scrollTo("uc-onepager"); };

  const matched = ALL_GOV_CONTROLS.filter((c) => matchGovControl(c, filters));
  const active = isGovFilterActive(filters);

  return (
    <div className="gcp">
      <style>{CSS}</style>
      <header className="top">
        <h1>Governance Controls for Agentic AI</h1>
        <div className="sub">Ten governance control families above the technical risk controls, aligned to TRUSTABLE and linked to the 18 failure categories and CF-1 to CF-14. Consultation draft.</div>
        <nav className="tabs" role="tablist">
          {GOV_TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tab${tab === t.id ? " on" : ""}`} onClick={() => toTab(t.id)}>{t.label}</button>
          ))}
        </nav>
      </header>
      <div className="wrap">
        <aside className="side">
          <h4>On this tab</h4>
          {SIDE[tab].map((s) => (
            <a key={s.id} className={s.sm ? "sm" : ""} onClick={() => {
              if (tab === "controls" && s.sm) toFamily(s.label.split(" ")[0]);
              else if (tab === "usecases" && s.sm) pickUc(s.id.slice(3));
              else scrollTo(s.id);
            }}>{s.label}</a>
          ))}
          <h4 style={{ marginTop: 12 }}>Jump to</h4>
          {GOV_TABS.filter((t) => t.id !== tab).map((t) => <a key={t.id} className="sm" onClick={() => toTab(t.id)}>{t.label}</a>)}
        </aside>
        <main>
          {tab === "overview" && <Overview toFamily={toFamily} toTab={toTab} filterTo={filterTo} />}
          {tab === "controls" && (
            <ControlsTab filters={filters} setFilters={setFilters} open={open} setOpen={setOpen} focus={focus} matched={matched.length} active={active} href={riskControlHref} filterTo={filterTo} toFamily={toFamily} />
          )}
          {tab === "coverage" && <CoverageTab filters={filters} setFilters={setFilters} filterTo={filterTo} href={riskControlHref} />}
          {tab === "usecases" && <UseCasesTab uc={uc} setUc={setUc} toControl={toControl} href={riskControlHref} />}
          {tab === "references" && <ReferencesTab toControl={toControl} />}
        </main>
      </div>
    </div>
  );
}

// ===========================================================================
// Filter bar
// ===========================================================================

function FilterBar({ filters, setFilters, count, extra }: { filters: GovFilters; setFilters: (f: GovFilters) => void; count: string; extra?: React.ReactNode }): React.ReactElement {
  const set = (p: Partial<GovFilters>): void => setFilters({ ...filters, ...p });
  const toggleCat = (n: number): void => set({ cats: contains(filters.cats, n) ? filters.cats.filter((x) => x !== n) : filters.cats.concat([n]).sort((a, b) => a - b) });
  return (
    <div className="fbar">
      <div className="frow">
        <input type="search" placeholder="Search controls, sources, CF…" value={filters.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search" />
        <label>Owner<select value={filters.owner} onChange={(e) => set({ owner: e.target.value as GovOwner | "" })}><option value="">All</option>{GOV_OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>
        <label>TRUSTABLE<select value={filters.letter} onChange={(e) => set({ letter: e.target.value as TrustId | "" })}><option value="">All</option>{TRUST_IDS.map((t) => <option key={t} value={t}>{trustLabel(t)}</option>)}</select></label>
        <label>Tier<select value={filters.tier} onChange={(e) => set({ tier: Number(e.target.value) })}><option value={0}>All</option>{GOV_TIERS.map((t) => <option key={t.tier} value={t.tier}>{tierName(t.tier)}</option>)}</select></label>
      </div>
      <div className="catpick" aria-label="Failure categories">
        {FAILURE_CATEGORIES.map((n, i) => (
          <button key={i} type="button" className={`chip${contains(filters.cats, i + 1) ? " on" : ""}`} title={n} onClick={() => toggleCat(i + 1)}>F{i + 1}</button>
        ))}
      </div>
      <div className="frow" style={{ marginTop: 6 }}>
        <span className="count">{count}</span>
        {extra}
        <button type="button" className="btn" onClick={() => setFilters({ ...EMPTY_GOV_FILTERS, cats: [] })}>Clear filters</button>
        {filters.tier > 0 && <span className="small muted">Showing controls expected at or below {tierName(filters.tier)}.</span>}
      </div>
    </div>
  );
}

// ===========================================================================
// Overview
// ===========================================================================

const QUESTIONS: { q: string; fams: string[] }[] = [
  { q: "Who decides?", fams: ["GC-1", "GC-2"] },
  { q: "Within what limits?", fams: ["GC-3", "GC-4"] },
  { q: "How do we know?", fams: ["GC-6", "GC-7", "GC-8"] },
  { q: "Who answers when it goes wrong?", fams: ["GC-5", "GC-9", "GC-10"] },
];

function Overview({ toFamily, toTab, filterTo }: { toFamily: (c: string) => void; toTab: (t: GovTabId, a?: string) => void; filterTo: (p: Partial<GovFilters>, fam?: string) => void }): React.ReactElement {
  return (
    <div>
      <h2 id="ov-narrative">How agentic AI is governed</h2>
      <div className="kpis">
        <div className="kpi"><b>{GOV_FAMILIES.length}</b>governance families</div>
        <div className="kpi"><b>{ALL_GOV_CONTROLS.length}</b>governance controls</div>
        <div className="kpi"><b>{USE_CASE_GUIDES.length}</b>use-case guides</div>
        <div className="kpi"><b>{FAILURE_CATEGORIES.length}</b>failure categories linked</div>
        <div className="kpi"><b>{CF_FAMILIES.length}</b>CF families linked</div>
      </div>
      {GOV_NARRATIVE.map((p, i) => <p key={i}><GovMd text={p} /></p>)}

      <h2 id="ov-questions">Four questions, ten families</h2>
      <div className="q4">
        {QUESTIONS.map((x) => (
          <div key={x.q} className="step">
            <b>{x.q}</b>
            {x.fams.map((code) => { const f = familyByCode(code); return f ? <div key={code}><a onClick={() => toFamily(code)}>{code} {f.name}</a></div> : null; })}
          </div>
        ))}
      </div>

      <h2 id="ov-tiers">Tiers: who approves, how often, what assurance</h2>
      <div className="tw">
        <table>
          <thead><tr><th>Tier</th><th>NASSCOM focus</th><th>Accepts residual risk</th><th>Reporting cadence</th><th>Assurance</th><th>Controls from this tier</th></tr></thead>
          <tbody>
            {GOV_TIERS.map((t) => (
              <tr key={t.tier}>
                <td><TierBadge tier={t.tier} /></td><td>{t.focus}</td><td>{t.approver}</td><td>{t.cadence}</td><td>{t.audit}</td>
                <td><a onClick={() => filterTo({ tier: t.tier })}>{ALL_GOV_CONTROLS.filter((c) => c.minTier <= t.tier).length} controls</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 id="ov-trustable">TRUSTABLE: where each element is governed</h2>
      <div className="tw">
        <table>
          <thead><tr><th>Element</th><th>Kind</th><th>Governance intent</th><th>Families</th></tr></thead>
          <tbody>
            {TRUSTABLE.map((t) => (
              <tr key={t.id}>
                <td><b>{t.letter}</b> · {t.name}</td><td>{t.kind}</td><td>{t.gov}</td>
                <td>{GOV_FAMILIES.filter((f) => contains(f.letters, t.id)).map((f) => <a key={f.code} className="chip fw" onClick={() => filterTo({ letter: t.id })}>{f.code}</a>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">Testing &amp; Evaluation surrounds all nine elements; it is carried by GC-6 and CF-12. <a onClick={() => toTab("usecases")}>See the use-case guides</a>.</p>
    </div>
  );
}

// ===========================================================================
// Governance controls
// ===========================================================================

function ControlsTab({ filters, setFilters, open, setOpen, focus, matched, active, href, filterTo, toFamily }: {
  filters: GovFilters; setFilters: (f: GovFilters) => void; open: Record<string, boolean>; setOpen: (o: Record<string, boolean>) => void; focus: string;
  matched: number; active: boolean; href?: (c: string) => string; filterTo: (p: Partial<GovFilters>, fam?: string) => void; toFamily: (c: string) => void;
}): React.ReactElement {
  const allOpen: Record<string, boolean> = {};
  GOV_FAMILIES.forEach((f) => { allOpen[f.code] = true; });
  return (
    <div>
      <h2 id="gc-summary">Governance control families</h2>
      <p className="small muted">Ten families, modelled on the technical controls set-up. Each control carries its failure categories (F1–F18), linked CF technical controls and source references. Click a row to open the family.</p>
      <div className="tw">
        <table className="sumt">
          <thead><tr><th>Code</th><th>Name</th><th>Owner</th><th>Tier 2 requirement</th><th>Nature</th><th>TRUSTABLE</th><th>Controls</th></tr></thead>
          <tbody>
            {GOV_FAMILIES.map((f) => (
              <tr key={f.code} onClick={() => toFamily(f.code)}>
                <td>{f.code}</td><td>{f.name}</td><td>{f.owner}</td><td>{f.tier2Requirement}</td><td>{f.nature}</td>
                <td>{f.letters.map((l) => trustById(l).letter).join(", ")}</td><td>{f.controls.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <FilterBar filters={filters} setFilters={setFilters} count={`${matched} of ${ALL_GOV_CONTROLS.length} controls`}
        extra={<><button type="button" className="btn" onClick={() => setOpen(allOpen)}>Expand all</button><button type="button" className="btn" onClick={() => setOpen({})}>Collapse all</button></>} />
      {GOV_FAMILIES.map((f) => {
        const ctls = f.controls.filter((c) => matchGovControl(c, filters));
        const isOpen = !!open[f.code];
        return (
          <section key={f.code} id={domId(f.code)} className={`acc${active && ctls.length === 0 ? " dim" : ""}`}>
            <button type="button" className="acch" aria-expanded={isOpen} onClick={() => setOpen({ ...open, [f.code]: !isOpen })}>
              <span className={`caret${isOpen ? " open" : ""}`}>▸</span>
              <span style={{ flex: 1 }}>
                <b style={{ color: "var(--navy)", fontSize: 15.5 }}>{f.code} {f.name}</b>
                <span className="badge b-nat">{f.nature}</span><span className="badge">{f.owner}</span>
                <span className="badge b-tier">{active ? `${ctls.length}/${f.controls.length}` : f.controls.length} controls</span>
                <div className="small muted" style={{ marginTop: 3 }}><b>Tier 2 requirement:</b> {f.tier2Requirement}</div>
              </span>
            </button>
            {isOpen && (
              <div className="accb">
                <p style={{ margin: "8px 0" }}>{f.summary}</p>
                <div className="small"><span className="muted">TRUSTABLE: </span><TrustChips ids={f.letters} onPick={(t) => filterTo({ letter: t }, f.code)} /></div>
                {ctls.length === 0 && <div className="empty">No controls in this family match the filters.</div>}
                <ul className="ctls">
                  {ctls.map((c) => (
                    <li key={c.id} id={domId(c.id)} className={focus === c.id ? "focus" : ""}>
                      <div><span className="ct">{c.id} {c.title}</span><TierBadge tier={c.minTier} prefix="from " /></div>
                      <div style={{ marginTop: 3 }}>{c.statement}</div>
                      <div className="meta"><span><span className="lbl">Owners</span>{c.owners.join(", ")}</span><span><span className="lbl">Evidence</span>{c.evidence}</span></div>
                      <div className="meta"><span className="lbl">Risk refs</span><CatChips ids={c.riskRefs} onPick={(n) => filterTo({ cats: [n] })} /></div>
                      <div className="meta"><span className="lbl">CF linkage</span><CfChips codes={c.cfLinks} href={href} /><span className="small muted">{c.cfLinks.map(cfName).join(" · ")}</span></div>
                      <div className="meta"><span className="lbl">Sources</span><SourceLinks keys={c.refs} /></div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ===========================================================================
// Coverage
// ===========================================================================

function heat(n: number, max: number): React.CSSProperties {
  if (!n) return { background: "#f3f4f8", color: "transparent" };
  const a = 0.25 + 0.75 * (n / Math.max(1, max));
  return { background: `rgba(91,58,168,${a.toFixed(2)})`, color: a > 0.55 ? "#fff" : "#2c2360" };
}

function CoverageTab({ filters, setFilters, filterTo, href }: { filters: GovFilters; setFilters: (f: GovFilters) => void; filterTo: (p: Partial<GovFilters>, fam?: string) => void; href?: (c: string) => string }): React.ReactElement {
  const m = govCoverageMatrix(filters);
  const cfm = cfLinkMatrix(filters);
  const cats = FAILURE_CATEGORIES.map((_n, i) => i + 1);
  const max1 = Math.max(1, ...GOV_FAMILIES.map((f) => Math.max(0, ...cats.map((c) => m[f.code][c] || 0))));
  const max2 = Math.max(1, ...GOV_FAMILIES.map((f) => Math.max(0, ...CF_FAMILIES.map((c) => cfm[f.code][c.code] || 0))));
  return (
    <div>
      <FilterBar filters={filters} setFilters={setFilters} count={`${ALL_GOV_CONTROLS.filter((c) => matchGovControl(c, filters)).length} of ${ALL_GOV_CONTROLS.length} controls`} />
      <h2 id="cov-cats">GC families × 18 failure categories</h2>
      <p className="small muted">Number of governance controls in each family that address the category. Click a cell to see those controls.</p>
      <div className="tw">
        <table className="matrix">
          <thead><tr><th className="fn">Family</th>{cats.map((c) => <th key={c} title={FAILURE_CATEGORIES[c - 1]}>F{c}</th>)}</tr></thead>
          <tbody>
            {GOV_FAMILIES.map((f) => (
              <tr key={f.code}>
                <td className="fn"><b>{f.code}</b> {f.name}</td>
                {cats.map((c) => { const n = m[f.code][c] || 0; return <td key={c}><button type="button" className="cell" style={heat(n, max1)} title={`${f.code} × F${c} ${FAILURE_CATEGORIES[c - 1]}`} onClick={() => n && filterTo({ cats: [c] }, f.code)}>{n || "·"}</button></td>; })}
              </tr>
            ))}
            <tr><td className="fn"><b>Total</b></td>{cats.map((c) => <td key={c}><b>{GOV_FAMILIES.reduce((a, f) => a + (m[f.code][c] || 0), 0)}</b></td>)}</tr>
          </tbody>
        </table>
      </div>
      <h2 id="cov-cf">GC families × CF technical control families</h2>
      <p className="small muted">Which technical controls each governance family directs or assures.{href ? " Column headers link to the risk controls page." : ""}</p>
      <div className="tw">
        <table className="matrix">
          <thead><tr><th className="fn">Family</th>{CF_FAMILIES.map((c) => <th key={c.code} title={c.name}>{href ? <a style={{ color: "#fff" }} href={href(c.code)}>{c.code.replace("CF-", "")}</a> : c.code.replace("CF-", "")}</th>)}</tr></thead>
          <tbody>
            {GOV_FAMILIES.map((f) => (
              <tr key={f.code}>
                <td className="fn"><b>{f.code}</b> {f.name}</td>
                {CF_FAMILIES.map((c) => { const n = cfm[f.code][c.code] || 0; return <td key={c.code}><button type="button" className="cell" style={heat(n, max2)} title={`${f.code} × ${c.code} ${c.name}`} onClick={() => n && filterTo({ q: c.code }, f.code)}>{n || "·"}</button></td>; })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">CF key: {CF_FAMILIES.map((c) => `${c.code} ${c.name}`).join(" · ")}</p>
    </div>
  );
}

// ===========================================================================
// Use-case guides
// ===========================================================================

function Hooks({ hooks }: { hooks: RegHook[] }): React.ReactElement {
  return (
    <ul className="tight">
      {hooks.map((h, i) => { const s = h.src ? srcByKey(h.src) : undefined; return <li key={i}>{h.text}{s && <> (<a href={s.url} target="_blank" rel="noreferrer">source</a>)</>}</li>; })}
    </ul>
  );
}

export function UseCaseOnePager({ guide, toControl, href }: { guide: UseCaseGuide; toControl?: (id: string) => void; href?: (c: string) => string }): React.ReactElement {
  const g = guide;
  const t = GOV_TIERS[g.tier - 1];
  return (
    <article className="onepager" id="uc-onepager">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div>
          <div className="small muted">Governance one-pager</div>
          <h2>{g.name}</h2>
          <div>{g.oneLine}</div>
        </div>
        <button type="button" className="btn noprint" onClick={() => window.print()}>Print / save as PDF</button>
      </div>
      <div className="op-grid">
        <div className="op-sec">
          <h4>Agent type and likely tier</h4>
          <div><b>{agentLabel(g.agentType)}</b> · <TierBadge tier={g.tier} /></div>
          <div className="small">{g.tierWhy}</div>
        </div>
        <div className="op-sec">
          <h4>Top failure categories</h4>
          <div>{g.categories.map((n) => <span key={n} className="chip" title={FAILURE_CATEGORIES[n - 1]}>F{n} {FAILURE_CATEGORIES[n - 1]}</span>)}</div>
        </div>
      </div>
      <div className="op-sec">
        <h4>Must-have governance controls</h4>
        <ol className="steps">
          {g.steps.map((s, i) => {
            const c = controlById(s.gc);
            return <li key={i}><a onClick={toControl ? () => toControl(s.gc) : undefined}><b>{s.gc}</b>{c ? ` ${c.title}` : ""}</a>: {s.step}</li>;
          })}
        </ol>
      </div>
      <div className="op-sec">
        <h4>Key technical controls (CF)</h4>
        <div><CfChips codes={g.cf} href={href} /> <span className="small muted">{g.cf.map(cfName).join(" · ")}</span></div>
      </div>
      <div className="op-grid">
        <div className="op-sec"><h4>Who approves</h4><div>{g.approver}</div><div className="small muted">Tier rule: {t.approver}</div></div>
        <div className="op-sec"><h4>Who owns it</h4><div>{g.owner}</div></div>
        <div className="op-sec"><h4>Reporting cadence</h4><div>{g.reporting}</div></div>
        <div className="op-sec"><h4>Audit cadence</h4><div>{g.audit}</div></div>
      </div>
      <div className="op-grid">
        <div className="op-sec"><h4>Regulatory hooks: India</h4><Hooks hooks={g.hooksIndia} /></div>
        <div className="op-sec"><h4>Regulatory hooks: global</h4><Hooks hooks={g.hooksGlobal} /></div>
      </div>
      <div className="op-sec">
        <h4>Red flags</h4>
        <ul className="tight">{g.redFlags.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <div className="stop"><b>Stop condition:</b> {g.stop}</div>
      </div>
    </article>
  );
}

function UseCasesTab({ uc, setUc, toControl, href }: { uc: string; setUc: (id: string) => void; toControl: (id: string) => void; href?: (c: string) => string }): React.ReactElement {
  const g = USE_CASE_GUIDES.filter((u) => u.id === uc)[0] || USE_CASE_GUIDES[0];
  return (
    <div>
      <div className="noprint">
        <h2 id="uc-pick">Use-case guides</h2>
        <p className="small muted">Pick a use case for a one-page plan: tier, top risks, the governance steps that matter, who approves, cadence and regulatory hooks. Your own use case? The Python playground (agentic-governance-py) builds the same one-pager from an intake form.</p>
        <label className="small muted">Use case <select value={g.id} onChange={(e) => setUc(e.target.value)}>{USE_CASE_GUIDES.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <div className="ucgrid">
          {USE_CASE_GUIDES.map((u) => (
            <button key={u.id} id={"uc-" + u.id} type="button" className={`uccard${u.id === g.id ? " on" : ""}`} onClick={() => setUc(u.id)}>
              <b>{u.name}</b>
              <span className={`badge t${u.tier}`} style={{ marginLeft: 0 }}>{tierName(u.tier)}</span> <span className="small muted">{agentLabel(u.agentType)}</span>
            </button>
          ))}
        </div>
      </div>
      <UseCaseOnePager guide={g} toControl={toControl} href={href} />
    </div>
  );
}

// ===========================================================================
// References
// ===========================================================================

function ReferencesTab({ toControl }: { toControl: (id: string) => void }): React.ReactElement {
  const india = GOV_SOURCES.filter((s) => REG_META[s.key] && REG_META[s.key].jurisdiction === "India");
  const glob = GOV_SOURCES.filter((s) => !(REG_META[s.key] && REG_META[s.key].jurisdiction === "India"));
  const cited = (k: string): string[] => ALL_GOV_CONTROLS.filter((c) => contains(c.refs, k)).map((c) => c.id);
  const ucs = (k: string): string[] => USE_CASE_GUIDES.filter((u) => u.hooksIndia.concat(u.hooksGlobal).some((h) => h.src === k)).map((u) => u.name);
  const table = (rows: GovSource[]): React.ReactElement => (
    <div className="tw">
      <table>
        <thead><tr><th>Source</th><th>Jurisdiction</th><th>Date</th><th>Status</th><th>What it asks for</th><th>Cited by</th></tr></thead>
        <tbody>
          {rows.map((s) => { const m = REG_META[s.key]; return (
            <tr key={s.key}>
              <td><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></td>
              <td>{m ? m.jurisdiction : ""}</td><td>{m ? m.date : ""}</td><td>{m ? m.status : ""}</td><td>{m ? m.requires : ""}</td>
              <td>{cited(s.key).map((id) => <a key={id} className="chip fw" onClick={() => toControl(id)}>{id}</a>)}{ucs(s.key).length > 0 && <div className="small muted">Guides: {ucs(s.key).join(", ")}</div>}</td>
            </tr>
          ); })}
        </tbody>
      </table>
    </div>
  );
  return (
    <div>
      <h2 id="ref-india">India</h2>
      {table(india)}
      <h2 id="ref-global">Global</h2>
      {table(glob)}
      <p className="small muted">Op-eds are cited as expert opinion. RBI FREE-AI is a committee report, not a directive. ISO standards are paywalled; links go to the catalogue pages.</p>
    </div>
  );
}
