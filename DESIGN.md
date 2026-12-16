---
version: alpha
name: ConfigShield
description: Warm porcelain workspace where Tripo-made 3D hardware sits on obsidian display stages.
colors:
  primary: "#0e172c"
  brand: "#2451f5"
  brand-ink: "#1d3ec2"
  paper: "#f7f6f2"
  surface: "#ffffff"
  ink: "#0e172c"
  ink-2: "#3f4b66"
  ink-3: "#64708a"
  data: "#2451f5"
  nova: "#6842ff"
  night: "#0a1022"
  good: "#0e8262"
  warn: "#b45309"
  bad: "#dc2626"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: -0.035em
  body:
    fontFamily: "Instrument Sans Variable"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
  data:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 12px
    fontWeight: 500
rounded:
  data: 6px
  panel: 18px
  stage: 26px
  pill: 999px
spacing:
  xs: 8px
  sm: 12px
  md: 20px
  lg: 32px
  xl: 56px
---

## Overview

One focal object per screen. 3D models are the illustration; do not add drawn or stock art beside them.

Visual system: warm porcelain off-white canvas (`#f7f6f2`), crisp white/soft-neutral surfaces, deep navy typography (`#0e172c`), controlled electric-blue primary & telemetry accents (`#2451f5`), and controlled violet reserved for NOVA intelligence (`#6842ff`).

## Do

- Separate dense telemetry with hairlines; box distinct interactive modules and contextual workspaces cleanly.
- Electric blue marks primary configuration/simulation actions and active data gauges. Violet is reserved for NOVA AI Insights and analysis.
- Numbers are tabular (`font-variant-numeric: tabular-nums`); identifiers, hashes, timestamps, and IPs use JetBrains Mono.
- Every screen keeps the "simulated data" notice.

## Don't

- No permanent left sidebar.
- No glowing purple-on-dark cliché boxes, neon outlines, or grid-lined sci-fi backgrounds.
- No primitive or procedural Three.js geometry standing in for a Tripo model.
