# ConfigShield AI

**Detect. Explain. Protect.** A defensive cybersecurity workspace for the *Technoverse* hackathon
(Theme 03 AI & GenAI + Theme 04 Cybersecurity, Privacy & Digital Trust). Everything runs on **synthetic data**.

> The product name lives in one constant: `frontend/src/lib/brand.ts` (backend: `BRAND` in `backend/app/main.py`).
> The earlier working title "CyberArena" is not used in the UI.

## What works today
- **What-If Risk Simulator** with a deterministic weighted scoring engine (DEBUG TRUE→FALSE etc.), before/after comparison, apply/reset.
- **NOVA AI Insight** card + NOVA analyst page (five-part structured answers). Live Gemini when `GEMINI_API_KEY` is set, otherwise a clearly labelled **Demo mode**.
- **Detection engine** over synthetic events (brute force, password spray, off-hours admin change, port scan, unexpected-location access, DEBUG change) + a supplementary IsolationForest signal.
- **Investigation Lab** with evidence, timeline, simulated containment actions and a Markdown report.
- **Security Scanner** (regex + SHA-256 fingerprints, secrets masked), **Attack Paths**, **Drift Detector**, **Trust Passport**, **Privacy Center**, **Reports**.
- **4 missions** (Phishing Street, Identity Vault, Network Control, Privacy Lab) with saved answers, results and a Learning page.
- **Cyber World**: interactive 2D network map **and** a React Three Fiber stage.

## 3D assets
20 of 22 planned models were generated with Tripo Studio and live in `frontend/public/models/` (about 14 MB).
`infra-module` and `network-cable` were intentionally skipped (network links are drawn as SVG). None are rigged.

## What is NOT done yet
- NOVA live mode (Gemini) is untested: no API key. Demo mode is labelled in the UI.
- Motion Plus is intentionally deferred.
- No auth or multi-user support. Only SQLite has been exercised.

## Run it
```bash
# backend (Python 3.11+)
cd backend && pip install -r requirements.txt
uvicorn app.main:app --port 8000          # http://localhost:8000/docs

# frontend (Node 20+)
cd frontend && npm install && npm run dev  # http://localhost:3000  (proxies /api to :8000)
```
Tests: `cd backend && pytest` · `cd frontend && npx tsc --noEmit && npx eslint src && npm run build` ·
browser smoke: start both servers on the production build (`npm run build && npx next start`), then `node e2e/smoke.cjs` (needs Playwright + Chromium installed locally: `npm i -D playwright && npx playwright install chromium`).

## Tripo Studio MCP (for the 3D assets)
`.mcp.json` (Claude Code) and `.agents/mcp_config.json` (Antigravity) point at `https://msapi.tripo3d.ai/mcp`, and the
`tripo-studio-mcp` skill is installed in `.claude/skills/`. **You must complete the OAuth sign-in yourself** (browser) — see the pipeline doc.

Docs: `docs/ARCHITECTURE.md` · `DESIGN_SYSTEM.md` (art direction: `../DESIGN.md`) · `3D_ASSET_PIPELINE.md` · `ASSET_INVENTORY.md` · `API.md` · `SECURITY_SIMULATION.md` · `DEVELOPMENT_STATUS.md`

*Educational training simulation. Not a certified security audit or a real vulnerability scanner.*
