"""Deterministic, transparent What-If scoring engine.

device_score = 100 - 100 * (sum of weights of insecure applicable settings /
                            sum of weights of all applicable settings)
overall      = criticality-weighted mean of device scores
All weights live in shared/scoring-rules.json.
"""
from __future__ import annotations

from .rules import device_def, rules, topology


def risk_level(score: float) -> dict:
    for lvl in rules()["risk_levels"]:  # ordered high -> low threshold
        if score >= lvl["min_score"]:
            return lvl
    return rules()["risk_levels"][-1]


def is_insecure(key: str, value: bool) -> bool:
    return value != rules()["settings"][key]["secure_value"]


def device_breakdown(device_id: str, config: dict) -> dict:
    d = device_def(device_id)
    cfg = {**d["default_config"], **config}
    total = sum(rules()["settings"][k]["weight"] for k in d["settings"])
    items, penalty = [], 0
    for k in d["settings"]:
        s = rules()["settings"][k]
        bad = is_insecure(k, bool(cfg[k]))
        pts = round(100 * s["weight"] / total, 2) if bad else 0
        penalty += pts
        items.append({"key": k, "label": s["label"], "value": bool(cfg[k]), "secure": not bad,
                      "weight": s["weight"], "penalty": pts, "why": s["why"], "fix": s["fix"]})
    score = round(100 - penalty, 1)
    return {"device_id": device_id, "name": d["name"], "config": {k: bool(cfg[k]) for k in d["settings"]},
            "score": score, "risk": risk_level(score), "items": items}


def overall_score(configs: dict[str, dict]) -> dict:
    devs = topology()["devices"]
    total_c = sum(d["criticality"] for d in devs)
    bds = [device_breakdown(d["id"], configs.get(d["id"], {})) for d in devs]
    score = round(sum(b["score"] * device_def(b["device_id"])["criticality"] for b in bds) / total_c, 1)
    return {"score": score, "risk": risk_level(score), "devices": bds}


def simulate(device_id: str, current: dict, proposed: dict) -> dict:
    """Before/after comparison for one device plus overall impact."""
    d = device_def(device_id)
    cur = {**d["default_config"], **current}
    new = {**cur, **{k: bool(v) for k, v in proposed.items() if k in d["settings"]}}
    before_d, after_d = device_breakdown(device_id, cur), device_breakdown(device_id, new)
    all_cur = {x["id"]: x["default_config"] for x in topology()["devices"]}
    all_cur[device_id] = cur
    all_new = {**all_cur, device_id: new}
    before_o, after_o = overall_score(all_cur), overall_score(all_new)
    changes = [{"key": k, "label": rules()["settings"][k]["label"], "from": cur[k], "to": new[k]}
               for k in d["settings"] if cur[k] != new[k]]
    neighbours = sorted({b if a == device_id else a for a, b in topology()["edges"] if device_id in (a, b)})
    delta = round(after_d["score"] - before_d["score"], 1)
    return {
        "device_id": device_id, "device_name": d["name"], "changes": changes,
        "device": {"before": before_d, "after": after_d, "delta": delta},
        "overall": {"before": before_o["score"], "after": after_o["score"],
                    "delta": round(after_o["score"] - before_o["score"], 1),
                    "risk_before": before_o["risk"], "risk_after": after_o["risk"],
                    "risk_changed": before_o["risk"]["id"] != after_o["risk"]["id"]},
        "affected_devices": [device_id] + neighbours,
        "disclaimer": rules()["disclaimer"],
    }


def exposure_tags(configs: dict[str, dict]) -> dict[str, list[str]]:
    """Which devices carry each 'setting:on/off' exposure tag (insecure states only)."""
    tags: dict[str, list[str]] = {}
    for dev in topology()["devices"]:
        cfg = {**dev["default_config"], **configs.get(dev["id"], {})}
        for k in dev["settings"]:
            if is_insecure(k, bool(cfg[k])):
                state = "on" if cfg[k] else "off"
                tags.setdefault(f"{k}:{state}", []).append(dev["id"])
    return tags
