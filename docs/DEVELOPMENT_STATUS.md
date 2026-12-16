# Development status

## Verified in the cloud build session
- Backend: `pytest` → 10 passed (scoring determinism/weights, scanner masking, attack paths, detections, API flow).
- Frontend: `tsc --noEmit` clean, `eslint src` clean, `next build` succeeded.
- Browser smoke (`frontend/e2e/smoke.cjs`, Playwright, production build, real backend): **31/31** checks, run repeatedly — includes DEBUG TRUE→FALSE (+23.1), apply/reset persistence, isolate action, mission 4/4 → results, scanner masking, WebGL canvas mount, mobile menu/no overflow, zero console/page errors.

## Verified in the local session (2026-12-16, macOS)
- Backend `pytest`: 11 passed (3 deprecation warnings).
- Frontend: `tsc --noEmit`, `eslint src`, `next build` clean.
- Browser smoke with system Chrome: 32/32 on the production build and on `next dev`. Use `http://localhost:3000` for
  dev; Next blocks dev resources on `127.0.0.1`, so the page does not become interactive there.
- axe (WCAG 2 A/AA rules) on 14 routes at 1440 and 390 px: 0 violations. Automated rules only, not a manual audit.
- No horizontal overflow or console errors on 10 screens at 1440, 768 and 390 px.

## Design review
Fresh-context reviewers judged screenshots only: 6/10 on the first pass, 7.5/10 on the second (no P0, three P1).
A third, narrow pass confirmed those three fixed and found one data bug (the
unexpected-access evidence attached the wrong local login), now fixed with a test. Still open (P2): one rounding and wording rule for scores and setting values,
"Reset view" wrapping on phones and duplicating the stage reset icon, the two "Gateway" short labels on phones,
differing "Ask NOVA" button styles, sticky side panels, developer wording in learner-facing copy.

## Not done / needs you
| Item | State |
|---|---|
| Live NOVA (Gemini) | Code present, **untested** (no key). Demo mode is labelled everywhere |
| PostgreSQL | Supported via `DATABASE_URL`; only SQLite exercised. No migrations tool yet (tables auto-created) |
| Motion Plus | Deferred by design |
| Auth / multi-user | Not implemented (single demo workspace) |
| Rigged / animated models | None |

## Implementation notes
- 3D labels are plain DOM buttons positioned by the same projection that draws the SVG links. drei `<Html>` was
  removed: its separate React root threw `removeChild` errors during navigation.
- The 3D camera fits all devices to the stage size; narrow stages use a deeper layout and compact labels.
