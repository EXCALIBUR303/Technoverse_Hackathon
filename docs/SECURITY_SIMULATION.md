# Security simulation model

**Educational only.** Not a security audit, certification or vulnerability scanner. All data is fictional.

**Device score** = `100 − 100 × (Σ weight of insecure applicable settings ÷ Σ weight of all applicable settings)`.
**Overall** = criticality-weighted mean of device scores. Risk: ≥85 low, ≥65 moderate, ≥40 high, else critical.
Weights (`shared/scoring-rules.json`): MFA 22, DEBUG 18, HTTPS 18, admin exposed 16, rate limiting 14, security headers 12.
Example (tested): Application Gateway applicable weight = 78, so DEBUG TRUE→FALSE gives `100×18/78 = +23.1`.

**Detections** (`detection.py`): brute force (≥8 failures/15 min, escalates if followed by success), password spray (≥5 accounts from one IP), off-hours admin change, DEBUG enabled in prod, port scan (≥10 ports), unexpected-country access followed by bulk download. IsolationForest (`random_state=42`) is a supplementary per-user signal.
**Attack paths** fire when all required tags (insecure settings anywhere in the network, or scanner findings) are present — a deliberate network-level simplification.
**Scanner** secrets are masked and fingerprinted (SHA-256 prefix); full values are never returned.
