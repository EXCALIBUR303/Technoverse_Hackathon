"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Award,
  ChevronDown,
  EyeOff,
  FileDiff,
  FileText,
  GitBranch,
  LayoutGrid,
  Menu,
  ScanSearch,
  X,
  type LucideIcon,
} from "lucide-react";
import { BRAND, PRIMARY_NAV, TOOL_NAV } from "@/lib/brand";

const TOOL_ICONS: Record<string, LucideIcon> = {
  "/scanner": ScanSearch,
  "/attack-paths": GitBranch,
  "/drift": FileDiff,
  "/passport": Award,
  "/privacy": EyeOff,
  "/reports": FileText,
};

/** Floating command bar (no sidebar). "Security tools" opens a contextual tool drawer for the six utilities. */
export function TopNav() {
  const path = usePathname();
  const [panel, setPanel] = useState<{ path: string; kind: "tools" | "menu" } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const tool = TOOL_NAV.find((t) => active(t.href));
  const open = panel?.path === path ? panel.kind : null;
  const toggle = (kind: "tools" | "menu") => setPanel(open === kind ? null : { path, kind });

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setPanel(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanel(null);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={root} className="sticky top-3 z-40 mx-auto w-full max-w-[1440px] px-3 md:px-8">
      <nav
        aria-label="Primary"
        className="flex items-center gap-2 rounded-full border border-line bg-surface/92 p-1.5 shadow-[var(--shadow-2)] backdrop-blur-md"
      >
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-full py-0.5 pl-0.5 pr-3 transition-opacity hover:opacity-90"
          aria-label={`${BRAND.name} ${BRAND.suffix} home`}
        >
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-ink shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5">
              <path
                d="M12 2.5 20 6v6c0 4.6-3.2 8-8 9.5C7.2 20 4 16.6 4 12V6Z"
                fill="none"
                style={{ stroke: "var(--blue)" }}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="m8.5 12 2.5 2.5 4.5-5"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-ink">
            {BRAND.name} <span className="text-brand">{BRAND.suffix}</span>
          </span>
        </Link>

        <ul className="hidden flex-1 items-center justify-center gap-0.5 xl:flex">
          {PRIMARY_NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                data-motion
                className={`block whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium ${
                  active(n.href)
                    ? "bg-ink text-white shadow-sm"
                    : "text-ink2 hover:bg-surface2 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            </li>
          ))}
        </ul>

        <button
          onClick={() => toggle("tools")}
          aria-expanded={open === "tools"}
          aria-controls="tool-panel"
          data-motion
          className={`hidden items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium xl:flex ${
            tool || open === "tools"
              ? "border-ink bg-ink text-white shadow-sm"
              : "border-line bg-surface text-ink hover:border-linestrong hover:bg-surface2"
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>{tool ? tool.label : "Security tools"}</span>
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open === "tools" ? "rotate-180" : ""}`} />
        </button>

        <button
          className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink hover:bg-surface2 xl:hidden"
          aria-label="Menu"
          aria-expanded={open === "menu"}
          onClick={() => toggle("menu")}
        >
          {open === "menu" ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open === "tools" && (
        <div
          id="tool-panel"
          className="absolute right-3 mt-2.5 w-[min(640px,92vw)] overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-2)] md:right-8"
        >
          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="eyebrow">Security diagnostic &amp; audit tools</span>
            <span className="text-[11px] text-ink3">6 utilities</span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {TOOL_NAV.map((t) => {
              const Icon = TOOL_ICONS[t.href] ?? LayoutGrid;
              const isOn = active(t.href);
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  onClick={() => setPanel(null)}
                  data-motion
                  className={`flex items-start gap-3 rounded-xl px-3.5 py-3 ${
                    isOn ? "bg-brandsoft text-ink ring-1 ring-brand/25" : "hover:bg-surface2"
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                      isOn ? "bg-brand text-white" : "bg-surface2 text-ink2"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{t.label}</span>
                    <span className="block text-xs text-ink3">{t.desc}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {open === "menu" && (
        <div className="card mt-2 max-h-[84dvh] overflow-y-auto p-2.5 shadow-[var(--shadow-2)]">
          <p className="eyebrow px-2 pb-1.5">Workspace</p>
          <div className="grid gap-1 sm:grid-cols-2">
            {PRIMARY_NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setPanel(null)}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${
                  active(n.href) ? "bg-ink text-white" : "text-ink hover:bg-surface2"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </div>
          <div className="my-2.5 border-t border-line" />
          <p className="eyebrow px-2 pb-1.5">Security tools</p>
          <div className="grid gap-1 sm:grid-cols-2">
            {TOOL_NAV.map((t) => {
              const Icon = TOOL_ICONS[t.href] ?? LayoutGrid;
              const isOn = active(t.href);
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  onClick={() => setPanel(null)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 ${
                    isOn ? "bg-ink text-white" : "text-ink hover:bg-surface2"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isOn ? "text-white" : "text-ink3"}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-tight">{t.label}</span>
                    <span className={`block text-[11px] leading-tight ${isOn ? "text-white/75" : "text-ink3"}`}>{t.desc}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
