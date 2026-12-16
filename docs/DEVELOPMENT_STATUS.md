# Development status

## Verified in the cloud build session
- Backend: `pytest` → 10 passed (scoring determinism/weights, scanner masking, attack paths, detections, API flow).
- Frontend: `tsc --noEmit` clean, `eslint src` clean, `next build` succeeded.
- Browser smoke (`frontend/e2e/smoke.cjs`, Playwright, production build, real backend): **31/31** checks, run repeatedly — includes DEBUG TRUE→FALSE (+23.1), apply/reset persistence, isolate action, mission 4/4 → results, scanner masking, WebGL canvas mount, mobile menu/no overflow, zero console/page errors.

## Not done / needs you
| Item | State |
|---|---|
| Tripo 3D assets (22) | **0 generated** — no Tripo MCP in the cloud session; needs your OAuth sign-in. See `3D_ASSET_PIPELINE.md` |
| Live NOVA (Gemini) | Code present, **untested** (no key). Demo mode is labelled everywhere |
| PostgreSQL | Supported via `DATABASE_URL`; only SQLite exercised. No migrations tool yet (tables auto-created) |
| Motion Plus | Deferred by design |
| Auth / multi-user | Not implemented (single demo workspace) |
| Responsive QA | Mobile checked on overview only |
| Mission 3D environments | Slots listed per mission; visuals are gradients until GLBs exist |

## Model/process note
Opus advisory review was requested; the advisor tool (configured as Opus 5.5) was consulted before implementation and before completion. No separate Antigravity/Gemini agents were used.
