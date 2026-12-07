"""Loads the JSON data exported from GovernanceControlsPage.tsx (see scripts/sync_from_tsx.py)."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent / "data"


@lru_cache(maxsize=None)
def _load(name: str) -> Any:
    with open(DATA_DIR / name, encoding="utf-8") as fh:
        return json.load(fh)


def failure_categories() -> list[str]:
    return _load("failure_categories.json")


def category_name(n: int) -> str:
    return failure_categories()[n - 1]


def cf_families() -> list[dict]:
    return _load("cf_families.json")


def cf_name(code: str) -> str:
    return next((c["name"] for c in cf_families() if c["code"] == code), code)


def cf_details() -> dict[str, dict]:
    """CF family purpose, owner, nature and tier ladder (from AgenticControlsPage.tsx)."""
    return {f["code"]: f for f in _load("cf_details.json")["families"]}


def risk_details() -> dict[int, dict]:
    """Failure category question and example failure types (from AgenticControlsPage.tsx)."""
    return {c["id"]: c for c in _load("cf_details.json").get("categories", [])}


def trustable() -> list[dict]:
    return _load("trustable.json")


def tiers() -> list[dict]:
    return _load("tiers.json")


def tier(n: int) -> dict:
    return tiers()[n - 1]


def owners() -> list[str]:
    return _load("owners.json")


def sources() -> dict[str, dict]:
    return {s["key"]: s for s in _load("sources.json")}


def reg_meta() -> dict[str, dict]:
    return _load("reg_meta.json")


def families() -> list[dict]:
    return _load("families.json")


def controls() -> list[dict]:
    out = []
    for f in families():
        for c in f["controls"]:
            out.append({**c, "family": f["code"], "familyName": f["name"], "letters": f["letters"]})
    return out


def control(cid: str) -> dict | None:
    return next((c for c in controls() if c["id"] == cid), None)


def use_cases() -> list[dict]:
    return _load("use_cases.json")


def use_case(uid: str) -> dict | None:
    return next((u for u in use_cases() if u["id"] == uid), None)


def manifest() -> dict:
    return _load("manifest.json")
