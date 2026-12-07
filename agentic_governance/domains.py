"""Business domain / function of a use case (R2-1), used to pick a reference guide.

The structural fields (agent type, actions, autonomy, ...) say how an agent is built and what it can do; the domain
says what it is for. A guide from a different known domain is never offered as the closest guide.
"""
from __future__ import annotations

import re

from .intake import DOMAINS

# Reference guide id -> domain (the site's 10 curated use-case guides).
GUIDE_DOMAIN = {
    "customer-service": "customer_service", "coding-agent": "software_delivery", "procurement-ap": "procurement_finance",
    "hr-screening": "hr_people", "credit-lending": "credit_lending", "insurance-claims": "insurance_claims",
    "it-ops-sre": "it_operations", "research-assistant": "research_knowledge", "sales-outreach": "sales_marketing",
    "citizen-dpi": "public_services",
}

# Ordered: the first match wins, so more specific functions come before broader ones.
_RULES = [
    ("drug_safety", r"\b(pharmacovigilance|adverse event|drug safety|individual case safety|icsr|meddra)"),
    ("software_delivery", r"\b(coding agent|code review|pull requests?|repositor(y|ies)|monorepo|dbt models?|ci/cd|"
                          r"dependabot|codebase|software engineers?|developers?)\b"),
    ("security_operations", r"\b(security (agent|operations|provider|analyst)|soc\b|edr\b|siem|isolates? endpoints|"
                            r"threat (hunting|detection)|investigates alerts)"),
    ("personal_assistant", r"\b(personal (\w+ )?(ai )?(agent|assistant)|executive assistant|chief of staff|on (her|his|my|their) behalf)"),
    ("insurance_claims", r"\b(insurance claims?|motor claims?|claims? (forms?|settlement|handling|processing)|surveyor|"
                         r"settle(s|ment)? claims?)"),
    ("credit_lending", r"\b(loans?|lending|underwrit\w*|credit (decisions?|scor\w*|limits?|applications?)|borrowers?)\b"),
    ("energy_operations", r"\b(energy exchange|power (market|trading|grid)|battery storage|solar|hvac|air conditioning|"
                          r"electricity|energy manager)"),
    ("public_services", r"\b(citizens?|public services?|government services?|welfare|scheme eligibility|entitlements?)\b"),
    ("hr_people", r"\b(hr\b|human resources|recruit\w*|job (applicants?|requisitions?|candidates?)|leave|benefits|payroll|"
                  r"candidates?|hiring|employee self[- ]service)"),
    ("customer_service", r"\b(customer (service|support|care|queries|questions)|support (agent|bot|tickets?)|billing questions|"
                         r"contact cent(re|er)|help ?desk for customers)"),
    ("procurement_finance", r"\b(procure\w*|purchase orders?|suppliers?|invoices?|accounts payable|payment run|sourcing|"
                            r"category manager|spend)\b"),
    ("it_operations", r"\b(it service management|itsm|incidents?|password resets?|resets? passwords|cmdb|sre\b|runbooks?|"
                      r"on[- ]call|outages?|infrastructure remediation)"),
    ("sales_marketing", r"\b(sales outreach|outreach|prospects?|leads?|marketing|campaigns?)\b"),
    ("research_knowledge", r"\b(research|literature review|knowledge base|summari[sz]e (papers|documents|reports))"),
    ("clinical_care", r"\b(patients?|clinical|diagnos\w*|doctors?|hospital)\b"),
]


def infer_domain(text: str) -> str:
    """Best-guess domain from free text; '' when nothing matches."""
    t = (text or "").lower()
    for dom, rx in _RULES:
        if re.search(rx, t):
            return dom
    return ""


def domain_of(i) -> str:
    """The intake's domain, or one inferred from its name and description."""
    d = getattr(i, "domain", "") or ""
    return d if d in DOMAINS else infer_domain(f"{getattr(i, 'name', '')}. {getattr(i, 'description', '')}")


def guide_domain(guide_id: str) -> str:
    return GUIDE_DOMAIN.get(guide_id, "")
