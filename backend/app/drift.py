"""Configuration drift detector: SHA-256 of canonical config snapshot vs a stored baseline."""
from __future__ import annotations

import hashlib
import json

from .rules import device_def, topology
from .scoring import is_insecure


def snapshot(configs: dict[str, dict]) -> dict:
    snap = {}
    for d in topology()["devices"]:
        cfg = {**d["default_config"], **configs.get(d["id"], {})}
        snap[d["id"]] = {k: bool(cfg[k]) for k in d["settings"]}
    return snap


def digest(snap: dict) -> str:
    return hashlib.sha256(json.dumps(snap, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def diff(baseline: dict, current: dict) -> list[dict]:
    out = []
    for dev, cfg in current.items():
        for k, v in cfg.items():
            b = baseline.get(dev, {}).get(k)
            if b is not None and b != v:
                out.append({"device_id": dev, "device_name": device_def(dev)["name"], "setting": k,
                            "from": b, "to": v, "regression": is_insecure(k, v) and not is_insecure(k, b)})
    return out
