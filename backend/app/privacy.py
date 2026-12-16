"""Privacy Center: compares fictional app permissions with their declared purpose."""
from __future__ import annotations

import json

from .rules import DATA

PERM_RISK = {"location_precise": 3, "contacts": 3, "microphone": 3, "camera": 2, "sms": 3, "storage_all": 2,
             "calendar": 1, "notifications": 0, "network": 0, "location_coarse": 1}


def load_apps() -> list[dict]:
    return json.loads((DATA / "privacy_apps.json").read_text())


def analyze() -> list[dict]:
    res = []
    for app in load_apps():
        excess = [p for p in app["permissions"] if p not in app["needed"]]
        risk = sum(PERM_RISK.get(p, 1) for p in excess) + (3 if app.get("shares_data_with_third_parties") else 0)
        level = "high" if risk >= 6 else "medium" if risk >= 3 else "low"
        res.append({**app, "excessive_permissions": excess, "privacy_risk_points": risk, "risk_level": level})
    return res
