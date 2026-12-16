"""Loads shared scoring rules and device topology (single source of truth)."""
import json
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RULES_PATH = ROOT / "shared" / "scoring-rules.json"
DATA = Path(__file__).resolve().parent / "data"


@lru_cache
def rules() -> dict:
    return json.loads(RULES_PATH.read_text())


@lru_cache
def topology() -> dict:
    return json.loads((DATA / "devices.json").read_text())


def device_def(device_id: str) -> dict:
    for d in topology()["devices"]:
        if d["id"] == device_id:
            return d
    raise KeyError(device_id)
