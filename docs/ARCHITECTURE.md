# Architecture

```
Next.js 16 (App Router, TS, Tailwind v4)  --/api proxy-->  FastAPI  --> SQLAlchemy (SQLite | PostgreSQL)
   R3F stage (manifest-driven GLBs)                          scoring · scanner · detection · attack paths · drift · NOVA
```
One engine is the backbone; the screens are views over it:
config/`.env` → **scanner** → findings → **weighted score** → **attack paths** → **NOVA explanation**.
The simulator, insight card, drift, passport and reports all read the same state.

| Concern | Where |
|---|---|
| Scoring weights, attack-path rules (single source of truth) | `shared/scoring-rules.json` |
| Device topology + default (insecure demo) configs | `backend/app/data/devices.json` |
| Scoring engine | `backend/app/scoring.py` |
| Scanner / attack paths / drift / privacy | `scanner.py`, `attack_paths.py`, `drift.py`, `privacy.py` |
| Synthetic events + detection | `events.py`, `detection.py` |
| NOVA provider abstraction (Gemini / Demo) | `nova.py` |
| Persistence (device config, incident state, mission answers, drift baseline) | `db.py` |
| API | `main.py` (see `docs/API.md`) |

**Decisions**
- Scoring lives only in Python; the UI calls `/api/simulate` (no duplicated TS formula to drift out of sync).
- SQLite by default so it runs anywhere; set `DATABASE_URL` for PostgreSQL.
- Mission answers are kept server-side; the public mission payload omits answers and explanations.
- NOVA never invents evidence: the demo provider only restates detection/scoring output, and Gemini is told to use only supplied facts.
- 3D: R3F only **places** Tripo GLBs listed as `ready` in the manifest. No primitive geometry anywhere (verify: `grep -rE "BoxGeometry|SphereGeometry|<mesh" frontend/src` returns nothing; `<primitive>` only mounts the loaded GLB scenes).

## Motion integration points (deferred)
Interactive elements carry `data-motion`; CSS transitions are centralised in `globals.css`. Add Motion Plus later by wrapping
page sections and `[data-motion]` components without touching data hooks (`lib/api.ts`) or 3D state (`components/3d`).
