"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X, LayoutGrid } from "lucide-react";
import { BRAND, PRIMARY_NAV, TOOL_NAV } from "@/lib/brand";

/** Floating command bar (no sidebar). "Security tools" opens a panel for the six tools. */
export function TopNav() {
  const path = usePathname();
  const [panel, setPanel] = useState<{ path: string; kind: "tools" | "menu" } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const tool = TOOL_NAV.find((t) => active(t.href));
  // A panel only counts as open on the route it was opened from, so navigating closes it.
  const open = panel?.path === path ? panel.kind : null;
  const toggle = (kind: "tools" | "menu") => setPanel(open === kind ? null : { path, kind });

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setPanel(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(null); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={root} className="sticky top-3 z-40 mx-auto w-full max-w-[1440px] px-3 md:px-8">
      <nav aria-label="Primary" className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 shadow-[var(--shadow-2)]">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-full py-0.5 pl-0.5 pr-3" aria-label={`${BRAND.name} ${BRAND.suffix} home`}>
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-ink">
            <svg viewBox="0 0 24 24" className="h-5 w-5">
              <path d="M12 2.5 20 6v6c0 4.6-3.2 8-8 9.5C7.2 20 4 16.6 4 12V6Z" fill="none" style={{ stroke: "var(--brand)" }} strokeWidth="2.2" strokeLinejoin="round" />
              <path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight">{BRAND.name} <span className="text-brandink">{BRAND.suffix}</span></span>
        </Link>
        <ul className="hidden flex-1 items-center justify-center xl:flex">
          {PRIMARY_NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={active(n.href) ? "page" : undefined} data-motion className={`block whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium ${active(n.href) ? "bg-ink text-white" : "text-ink2 hover:bg-surface2 hover:text-ink"}`}>{n.label}</Link>
            </li>
          ))}
        </ul>
        <button onClick={() => toggle("tools")} aria-expanded={open === "tools"} aria-controls="tool-panel" data-motion className={`hidden items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium xl:flex ${tool || open === "tools" ? "border-ink bg-ink text-white" : "border-line hover:bg-surface2"}`}>
          <LayoutGrid className="h-4 w-4" /> {tool ? tool.label : "Security tools"}
        </button>
        <button className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line xl:hidden" aria-label="Menu" aria-expanded={open === "menu"} onClick={() => toggle("menu")}>
          {open === "menu" ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>
      {open === "tools" && (
        <div id="tool-panel" className="absolute right-3 mt-2 grid w-[min(640px,92vw)] grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-[var(--shadow-2)] md:right-8">
          {TOOL_NAV.map((t) => (
            <Link key={t.href} href={t.href} onClick={() => setPanel(null)} data-motion className="bg-surface px-4 py-3 hover:bg-surface2">
              <div className="font-semibold">{t.label}</div><div className="text-sm text-ink3">{t.desc}</div>
            </Link>
          ))}
        </div>
      )}
      {open === "menu" && (
        <div className="card mt-2 grid max-h-[70dvh] gap-1 overflow-y-auto p-2 shadow-[var(--shadow-2)] sm:grid-cols-2">
          {[...PRIMARY_NAV, ...TOOL_NAV].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setPanel(null)} className={`rounded-xl px-3 py-2.5 text-sm font-medium ${active(n.href) ? "bg-ink text-white" : "hover:bg-surface2"}`}>{n.label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
