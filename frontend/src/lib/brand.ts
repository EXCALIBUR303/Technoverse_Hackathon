/** Single place to rename the product. */
export const BRAND = { name: "ConfigShield", suffix: "AI", tagline: "Detect. Explain. Protect.", sub: "Explore the digital world. Understand threats. Defend with intelligence." };

export const PRIMARY_NAV = [
  { href: "/", label: "Overview" },
  { href: "/world", label: "Cyber World" },
  { href: "/missions", label: "Missions" },
  { href: "/investigation", label: "Investigation Lab" },
  { href: "/simulator", label: "What-If Simulator" },
  { href: "/nova", label: "NOVA AI" },
  { href: "/learning", label: "Learning" },
] as const;

/** Tabs from the product reference: scanner, attack paths, drift, passport, privacy, reports. */
export const TOOL_NAV = [
  { href: "/scanner", label: "Security Scanner", desc: "Find risky configuration patterns" },
  { href: "/attack-paths", label: "Attack Paths", desc: "How small issues combine" },
  { href: "/drift", label: "Drift Detector", desc: "Hash-based change detection" },
  { href: "/passport", label: "Trust Passport", desc: "A shareable trust summary" },
  { href: "/privacy", label: "Privacy Center", desc: "App permissions vs purpose" },
  { href: "/reports", label: "Reports", desc: "Export a summary" },
] as const;
