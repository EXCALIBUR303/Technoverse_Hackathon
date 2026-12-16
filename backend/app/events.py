"""Deterministic SYNTHETIC security events (fictional users/IPs). Planted scenarios feed the detectors."""
from __future__ import annotations

from datetime import datetime, timedelta

import numpy as np
import pandas as pd

BASE = datetime(2025, 2, 3, 6, 0, 0)
USERS = ["a.brown", "m.chen", "s.patel", "j.okafor", "l.rossi", "t.nguyen", "r.kim", "d.silva"]
HOSTS = ["identity-gateway", "app-gateway", "data-vault", "web-server", "workstation", "cloud-storage"]


def generate_events(seed: int = 7) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows = []

    def add(minutes, etype, user, host, src, ok, detail="", **extra):
        rows.append({"timestamp": BASE + timedelta(minutes=float(minutes)), "event_type": etype, "user": user,
                     "system": host, "source_ip": src, "success": ok, "detail": detail,
                     "country": extra.get("country", "IN"), "dst_port": extra.get("dst_port"), "admin": extra.get("admin", False)})

    # --- benign background noise (business hours, known IPs) ---
    for i in range(220):
        u = USERS[int(rng.integers(len(USERS)))]
        minute = float(rng.uniform(60, 600))  # 07:00-16:00
        ip = f"10.0.{USERS.index(u)}.{int(rng.integers(10, 60))}"
        r = rng.random()
        if r < 0.78:
            add(minute, "auth_success", u, "identity-gateway", ip, True, "Interactive login")
        elif r < 0.9:
            add(minute, "auth_failure", u, "identity-gateway", ip, False, "Mistyped password")
        else:
            add(minute, "device_activity", u, HOSTS[int(rng.integers(len(HOSTS)))], ip, True, "Routine file access")

    # --- scenario 1: brute force on s.patel (identity gateway) ---
    for i in range(12):
        add(300 + i * 0.7, "auth_failure", "s.patel", "identity-gateway", "198.51.100.23", False, "Invalid password", country="RO")
    add(309, "auth_success", "s.patel", "identity-gateway", "198.51.100.23", True, "Login after repeated failures", country="RO")
    # --- scenario 2: password spray from one IP across accounts ---
    for i, u in enumerate(USERS):
        add(400 + i * 1.2, "auth_failure", u, "identity-gateway", "203.0.113.77", False, "Invalid password (single attempt)", country="NL")
    # --- scenario 3: off-hours privilege change + DEBUG enabled in prod ---
    add(-90, "permission_change", "j.okafor", "app-gateway", "10.0.3.14", True, "Granted role: admin to svc-temp", admin=True)
    add(-85, "config_change", "j.okafor", "app-gateway", "10.0.3.14", True, "DEBUG changed false -> true in production", admin=True)
    # --- scenario 4: port scan against the data vault ---
    for p in [21, 22, 23, 25, 80, 135, 139, 443, 445, 1433, 3306, 3389, 5432, 6379, 8080]:
        add(500 + p / 1000, "network_activity", "unknown", "data-vault", "192.0.2.50", False, "SYN probe", dst_port=p, country="US")
    # --- scenario 5: access from new country right after normal login ---
    add(120, "auth_success", "r.kim", "identity-gateway", "10.0.6.22", True, "Interactive login")
    add(135, "auth_success", "r.kim", "cloud-storage", "198.51.100.88", True, "Access from unexpected location", country="BR")
    add(137, "data_download", "r.kim", "cloud-storage", "198.51.100.88", True, "Bulk download of 412 files", country="BR")

    df = pd.DataFrame(rows).sort_values("timestamp").reset_index(drop=True)
    df.insert(0, "event_id", [f"EVT-{i+1:04d}" for i in range(len(df))])
    return df
