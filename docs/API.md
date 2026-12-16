# API (FastAPI, `/docs` for the live OpenAPI UI)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | status + NOVA provider (`demo`/`gemini`) |
| GET | `/api/devices` | devices, scores, status, edges, overall score |
| POST | `/api/simulate` | `{device_id, config}` → before/after, deltas, risk change, affected devices (no state change) |
| POST | `/api/simulate/apply` · `/reset` | persist / restore simulated configuration |
| GET | `/api/rules` | settings, weights, risk levels |
| GET | `/api/events` · `/api/anomalies` | synthetic events · IsolationForest per-user scores |
| GET | `/api/incidents`, `/api/incidents/{id}` | detections as incidents with evidence |
| POST | `/api/incidents/{id}/action` | `mark_reviewed` · `account_protection` · `isolate_device` (simulated) |
| GET | `/api/incidents/{id}/report` | Markdown report |
| GET/POST | `/api/scan/sample` · `/api/scan` | regex scanner |
| GET | `/api/attack-paths` | paths from current config + sample scan |
| GET/POST | `/api/drift` · `/api/drift/baseline` | SHA-256 drift detection |
| GET | `/api/privacy` · `/api/passport` · `/api/reports/summary` | privacy analysis, trust grade, Markdown summary |
| GET | `/api/insight` | NOVA insight card payload (computed from live state) |
| POST | `/api/nova` | `{topic: incident\|simulation\|scan\|insight\|general, ...}` → five-part answer + provider label |
| GET/POST | `/api/missions`, `/{id}`, `/{id}/answer`, `/{id}/result`, `/{id}/reset` | missions |
| GET | `/api/learning` · `/api/overview` | aggregates |
