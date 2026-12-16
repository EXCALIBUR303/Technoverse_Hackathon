# Design system

Warm off-white paper (`--paper #f6f3ee`), white surfaces, navy ink (`--ink #0e1630`), brand orange `#ff7a2f`
(from the product reference), electric blue `#2f5bff` for data, violet `#7c5cff` reserved for NOVA, cyan/green for healthy,
amber/red for risk. Tokens are CSS variables in `frontend/src/app/globals.css`, exposed to Tailwind via `@theme inline`.

- **Navigation:** floating top capsule (`components/ui/TopNav.tsx`) — **no left sidebar**. Seven primary destinations + a "Security Tools" menu (Scanner, Attack Paths, Drift, Trust Passport, Privacy, Reports). Collapses to a menu on mobile.
- **NOVA Insight card** (`NovaInsightCard.tsx`): lavender gradient, notched corner, AI mark, headline from live state, illustration, one dark CTA — adapted from the finance reference without copying its layout. The illustration is an original 2D SVG (not a 3D asset).
- **Dark surfaces** only where atmosphere helps: Cyber World stage and the Network Control mission.
- Status colours: healthy `#14a37f`, warning `#e69b13`, critical `#e5484d`, isolated `#7c5cff`.
- Accessibility: skip link, visible focus ring, `role="switch"` toggles, `aria-live` score changes, reduced-motion media query.
