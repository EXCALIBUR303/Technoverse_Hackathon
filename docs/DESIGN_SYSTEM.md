# Design system

Art direction, tokens and do/don't live in [`../DESIGN.md`](../DESIGN.md). The implemented tokens are CSS variables in
`frontend/src/app/globals.css`, exposed to Tailwind via `@theme inline`. Fonts are self-hosted (`@fontsource-variable`).

- **Navigation:** floating top capsule (`components/ui/TopNav.tsx`) — **no left sidebar**. Seven primary destinations + a "Security Tools" menu (Scanner, Attack Paths, Drift, Trust Passport, Privacy, Reports). Collapses to a menu on mobile.
- **NOVA Insight card** (`NovaInsightCard.tsx`): lavender gradient, notched corner, AI mark, headline from live state, the Tripo `nova-core` model, one dark CTA — adapted from the finance reference without copying its layout.
- **Dark surfaces** only as display stages for 3D content and the Network Control mission.
- Accessibility: skip link, visible focus ring, `role="switch"` toggles, `aria-live` score changes, reduced-motion media query.
