"""Combines configuration exposures and scanner findings into attack paths."""
from __future__ import annotations

from .rules import rules
from .scoring import exposure_tags


def compute_paths(configs: dict[str, dict], scan_tags: list[str] | None = None) -> list[dict]:
    tags = exposure_tags(configs)
    present = set(tags) | set(scan_tags or [])
    out = []
    for r in rules()["attack_path_rules"]:
        if all(t in present for t in r["requires"]):
            devices = sorted({d for t in r["requires"] for d in tags.get(t, [])})
            out.append({**{k: r[k] for k in ("id", "title", "severity", "nodes", "narrative", "fix_first")},
                        "requires": r["requires"], "affected_devices": devices,
                        "fix_first_label": rules()["settings"].get(r["fix_first"], {}).get("label", r["fix_first"]),
                        "explanation": f"Triggered because: {', '.join(r['requires'])}."})
    order = {"critical": 0, "high": 1, "medium": 2}
    out.sort(key=lambda p: order.get(p["severity"], 3))
    return out
