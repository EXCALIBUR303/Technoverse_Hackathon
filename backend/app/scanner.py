"""Regex-based configuration scanner (defensive, sample data only).
Secrets are never echoed back: evidence is masked and fingerprinted with SHA-256."""
from __future__ import annotations

import hashlib
import re

from .rules import rules

RULES = [
    {"id": "debug-enabled", "title": "Debug mode enabled", "severity": "high", "tag": "setting:debug",
     "pattern": r"(?im)^\s*(?:export\s+)?(?:APP_)?DEBUG\s*[=:]\s*(true|1|yes|on)\b",
     "why": "Debug output can expose stack traces and secrets.", "fix": "Set DEBUG=false for production."},
    {"id": "hardcoded-secret", "title": "Hard-coded credential or API key", "severity": "critical", "tag": "finding:hardcoded-secret",
     "pattern": r"(?im)^\s*(?:export\s+)?[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|API_KEY|TOKEN|ACCESS_KEY)[A-Z0-9_]*\s*[=:]\s*['\"]?([^\s'\"#]{6,})",
     "why": "Secrets committed in config files are easily leaked via version control.", "fix": "Move secrets to a secret manager or environment injection and rotate the exposed value.",
     "secret_group": 1},
    {"id": "aws-key", "title": "Cloud access key pattern", "severity": "critical", "tag": "finding:hardcoded-secret",
     "pattern": r"\b(AKIA[0-9A-Z]{16})\b", "why": "Matches the format of an AWS access key ID.", "fix": "Revoke and rotate the key; use short-lived credentials.", "secret_group": 1},
    {"id": "private-key", "title": "Private key material in config", "severity": "critical", "tag": "finding:hardcoded-secret",
     "pattern": r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----", "why": "Private keys must never be stored in plain text config.", "fix": "Remove and rotate the key pair."},
    {"id": "plain-http", "title": "Plain HTTP endpoint", "severity": "medium", "tag": "setting:https_enforced",
     "pattern": r"(?i)\bhttp://(?!localhost|127\.0\.0\.1)[^\s'\"]+", "why": "Traffic over HTTP can be read or modified in transit.", "fix": "Use https:// and enforce TLS."},
    {"id": "tls-verify-off", "title": "TLS verification disabled", "severity": "high", "tag": "setting:https_enforced",
     "pattern": r"(?im)^\s*[A-Z_]*(?:VERIFY_SSL|SSL_VERIFY|TLS_VERIFY)\s*[=:]\s*(false|0|no)\b", "why": "Disabling verification allows man-in-the-middle attacks.", "fix": "Enable certificate verification."},
    {"id": "wildcard-cors", "title": "Wildcard CORS / allowed hosts", "severity": "medium", "tag": "setting:security_headers",
     "pattern": r"(?im)^\s*(?:CORS_ALLOW_ORIGINS?|ALLOWED_HOSTS|CORS_ORIGINS?)\s*[=:]\s*['\"]?\*", "why": "Any origin can call the service from a browser.", "fix": "List explicit trusted origins."},
    {"id": "default-credentials", "title": "Default or weak credential", "severity": "high", "tag": "setting:mfa",
     "pattern": r"(?im)^\s*[A-Z0-9_]*(?:PASSWORD|PASSWD)\s*[=:]\s*['\"]?(admin|password|123456|changeme|root|letmein)['\"]?\s*$", "why": "Default passwords are the first thing attackers try.", "fix": "Use unique strong passwords plus MFA.", "secret_group": 1},
    {"id": "db-public", "title": "Database bound to all interfaces", "severity": "high", "tag": "finding:db-public",
     "pattern": r"(?im)^\s*(?:DB_HOST|DATABASE_HOST|BIND_ADDRESS|LISTEN_ADDRESS)\s*[=:]\s*['\"]?0\.0\.0\.0", "why": "A database reachable from any network is exposed to attack.", "fix": "Bind to a private interface and restrict with firewall rules."},
    {"id": "admin-exposed", "title": "Admin endpoint public", "severity": "high", "tag": "setting:admin_exposed",
     "pattern": r"(?im)^\s*ADMIN_(?:PUBLIC|EXPOSED|ENABLED_PUBLIC)\s*[=:]\s*(true|1|yes|on)\b", "why": "Public admin interfaces invite attacks.", "fix": "Restrict to VPN or allow-listed IPs."},
]
_COMPILED = [(r, re.compile(r["pattern"])) for r in RULES]


def _mask(v: str) -> str:
    return v[:2] + "•" * max(len(v) - 2, 4)


def scan_text(text: str) -> dict:
    lines = text.splitlines()
    findings = []
    for rule, rx in _COMPILED:
        for m in rx.finditer(text):
            line_no = text.count("\n", 0, m.start()) + 1
            secret = m.group(rule["secret_group"]) if rule.get("secret_group") and m.lastindex else None
            line_txt = lines[line_no - 1] if line_no - 1 < len(lines) else ""
            evidence = line_txt.replace(secret, _mask(secret)) if secret else line_txt.strip()[:160]
            findings.append({
                "id": f"{rule['id']}@{line_no}", "rule": rule["id"], "title": rule["title"],
                "severity": rule["severity"], "line": line_no, "tag": rule["tag"],
                "evidence": evidence.strip(), "why": rule["why"], "fix": rule["fix"],
                "fingerprint": hashlib.sha256(secret.encode()).hexdigest()[:12] if secret else None,
            })
    findings.sort(key=lambda f: (["critical", "high", "medium", "low"].index(f["severity"]), f["line"]))
    w = rules()["scan_severity_weights"]
    score = max(0, 100 - sum(w[f["severity"]] for f in findings))
    counts = {s: sum(1 for f in findings if f["severity"] == s) for s in w}
    return {"findings": findings, "counts": counts, "score": score, "lines_scanned": len(lines),
            "tags": sorted({f["tag"] for f in findings}),
            "disclaimer": rules()["disclaimer"]}
