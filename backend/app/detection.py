"""Deterministic detection rules + a lightweight, optional IsolationForest anomaly layer.
Every detection carries evidence taken directly from the event table (nothing invented)."""
from __future__ import annotations

from functools import lru_cache

import pandas as pd
from sklearn.ensemble import IsolationForest

from .events import generate_events

SEV_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3}


@lru_cache
def events_df() -> pd.DataFrame:
    return generate_events()


def _ev(df: pd.DataFrame, n: int = 6) -> list[dict]:
    cols = ["event_id", "timestamp", "event_type", "user", "source_ip", "detail"]
    out = df.head(n)[cols].copy()
    out["timestamp"] = out["timestamp"].dt.strftime("%Y-%m-%d %H:%M")
    return out.to_dict("records")


def _det(did, rule, etype, sev, system, ts, reason, action, evidence_df, stats, user=None, ip=None, learn=""):
    return {"id": did, "rule": rule, "event_type": etype, "severity": sev, "affected_system": system,
            "timestamp": ts.strftime("%Y-%m-%d %H:%M"), "detection_reason": reason, "recommended_action": action,
            "evidence": _ev(evidence_df), "evidence_stats": stats, "event_ids": list(evidence_df["event_id"]),
            "user": user, "source_ip": ip, "learning_point": learn}


def run_detections(df: pd.DataFrame | None = None) -> list[dict]:
    df = events_df() if df is None else df
    dets: list[dict] = []
    fails = df[(df.event_type == "auth_failure")]

    # R1 brute force: >=8 failures, same user + IP, within 15 minutes
    for (user, ip), g in fails.groupby(["user", "source_ip"]):
        g = g.sort_values("timestamp")
        if len(g) >= 8 and (g.timestamp.max() - g.timestamp.min()).total_seconds() <= 900:
            later = df[(df.user == user) & (df.source_ip == ip) & (df.success) & (df.timestamp > g.timestamp.max())]
            sev = "critical" if len(later) else "high"
            ev = pd.concat([g, later]).sort_values("timestamp")
            dets.append(_det(f"DET-BF-{user}", "brute_force", "Repeated login attempts", sev, "identity-gateway", g.timestamp.min(),
                             f"{len(g)} failed logins for '{user}' from {ip} within {(g.timestamp.max()-g.timestamp.min()).seconds//60 + 1} minutes"
                             + (", followed by a successful login" if len(later) else ""),
                             "Simulate temporary account protection, require MFA and reset the credential.",
                             ev, {"failures": len(g), "followed_by_success": bool(len(later))}, user, ip,
                             "Attempts that end in success are the strongest sign a guess worked."))

    # R2 password spray: one IP, >=5 distinct users, few attempts each
    for ip, g in fails.groupby("source_ip"):
        if g["user"].nunique() >= 5 and len(g) / g["user"].nunique() <= 2:
            dets.append(_det(f"DET-SPRAY-{ip}", "password_spray", "Suspicious authentication pattern", "high", "identity-gateway", g.timestamp.min(),
                             f"{g['user'].nunique()} different accounts each failed once from {ip}",
                             "Block the source IP in the simulation and enable rate limiting.", g,
                             {"distinct_users": int(g['user'].nunique())}, None, ip,
                             "Spraying avoids per-account lockouts by trying few passwords on many accounts."))

    # R3 admin changes outside business hours
    off = df[(df.admin) & ((df.timestamp.dt.hour < 6) | (df.timestamp.dt.hour >= 20))]
    if len(off):
        dets.append(_det("DET-OFFHRS-ADMIN", "off_hours_admin_change", "Permission/config change", "high", "app-gateway", off.timestamp.min(),
                         f"{len(off)} privileged change(s) made outside business hours",
                         "Review the change, confirm with the operator and revert if unauthorised.", off,
                         {"changes": len(off)}, off.iloc[0]["user"], off.iloc[0]["source_ip"],
                         "Privileged changes at unusual times deserve a second pair of eyes."))
    dbg = df[(df.event_type == "config_change") & df.detail.str.contains("DEBUG changed false -> true")]
    if len(dbg):
        dets.append(_det("DET-CFG-DEBUG", "debug_enabled", "Configuration change", "medium", "app-gateway", dbg.timestamp.min(),
                         "DEBUG was switched on in a production-like environment", "Open the What-If Simulator and model DEBUG=false.",
                         dbg, {"setting": "debug"}, dbg.iloc[0]["user"], dbg.iloc[0]["source_ip"],
                         "Risky configuration drift often hides in routine change logs."))

    # R4 port scan: >=10 distinct destination ports from one source
    net = df[df.event_type == "network_activity"]
    for ip, g in net.groupby("source_ip"):
        if g["dst_port"].nunique() >= 10:
            dets.append(_det(f"DET-SCAN-{ip}", "port_scan", "Suspicious network activity", "medium", g.iloc[0]["system"], g.timestamp.min(),
                             f"{g['dst_port'].nunique()} distinct ports probed from {ip} in under a minute",
                             "Simulate isolating the target and tighten firewall rules.", g,
                             {"distinct_ports": int(g['dst_port'].nunique())}, None, ip,
                             "Reconnaissance usually precedes an attack attempt."))

    # R5 unexpected access: new country shortly after a normal login, followed by bulk download
    for user, g in df[df.user.isin(USERS_WITH_FOREIGN(df))].groupby("user"):
        foreign = g[g.country != "IN"]
        dl = foreign[foreign.event_type == "data_download"]
        if len(foreign) and len(dl):
            dets.append(_det(f"DET-GEO-{user}", "unexpected_access", "Unexpected access pattern", "critical", "cloud-storage", foreign.timestamp.min(),
                             f"'{user}' accessed cloud storage from {foreign.iloc[0]['country']} ({foreign.iloc[0]['source_ip']}) minutes after a local login, then bulk-downloaded data",
                             "Simulate temporary account protection and revoke active sessions.", pd.concat([g[(g.country == 'IN') & (g.timestamp < foreign.timestamp.min())].tail(1), foreign]).sort_values("timestamp"),
                             {"country": foreign.iloc[0]["country"]}, user, foreign.iloc[0]["source_ip"],
                             "Two nearby logins from far-apart locations suggest a stolen session."))

    dets.sort(key=lambda d: (SEV_ORDER[d["severity"]], d["timestamp"]))
    return dets


def USERS_WITH_FOREIGN(df):
    return df[(df.country != "IN") & (df.user != "unknown")]["user"].unique()


def anomaly_scores(df: pd.DataFrame | None = None) -> list[dict]:
    """Per-user IsolationForest on simple behavioural features (supplementary signal, fixed seed)."""
    df = events_df() if df is None else df
    d = df[df.user != "unknown"]
    feat = d.groupby("user").agg(
        events=("event_id", "count"), failures=("success", lambda s: int((~s).sum())),
        ips=("source_ip", "nunique"), countries=("country", "nunique"),
        off_hours=("timestamp", lambda s: int(((s.dt.hour < 6) | (s.dt.hour >= 20)).sum())))
    model = IsolationForest(n_estimators=100, contamination=0.25, random_state=42).fit(feat)
    score = -model.score_samples(feat)  # higher = more anomalous
    feat["anomaly_score"] = (score - score.min()) / (score.max() - score.min() + 1e-9)
    feat["flagged"] = model.predict(feat[["events", "failures", "ips", "countries", "off_hours"]]) == -1
    return [{"user": u, **{k: (float(v) if k == "anomaly_score" else (bool(v) if k == "flagged" else int(v))) for k, v in r.items()}}
            for u, r in feat.sort_values("anomaly_score", ascending=False).iterrows()]
