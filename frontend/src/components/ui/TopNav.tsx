"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ChevronDown, Hexagon } from "lucide-react";
import { BRAND, PRIMARY_NAV, TOOL_NAV } from "@/lib/brand";

export function TopNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [tools, setTools] = useState(false);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const toolActive = TOOL_NAV.some((t) => active(t.href));
  return (
    <div className="sticky top-3 z-40 mx-auto w-full max-w-[1400px] px-3 md:px-6">
      <nav aria-label="Primary" className="flex items-center gap-2 rounded-full border border-line bg-surface/90 px-3 py-2 shadow-[var(--shadow-2)] backdrop-blur">
        <Link href="/" className="flex items-center gap-2 rounded-full pl-2 pr-3" aria-label={`${BRAND.name} ${BRAND.suffix} home`}>
          <Hexagon className="h-6 w-6 text-brand" strokeWidth={2.4} />
          <span className="text-[15px] font-bold tracking-tight">{BRAND.name.toUpperCase()} <span className="text-brand">{BRAND.suffix}</span></span>
        </Link>
        <ul className="hidden flex-1 items-center justify-center gap-1 lg:flex">
          {PRIMARY_NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={active(n.href) ? "page" : undefined} data-motion className={`rounded-full px-3.5 py-2 text-sm font-medium ${active(n.href) ? "bg-ink text-white" : "text-ink2 hover:bg-surface2"}`}>{n.label}</Link>
            </li>
          ))}
          <li className="relative">
            <button onClick={() => setTools((v) => !v)} aria-expanded={tools} aria-haspopup="menu" data-motion className={`flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium ${toolActive ? "bg-ink text-white" : "text-ink2 hover:bg-surface2"}`}>
              Security Tools <ChevronDown className="h-4 w-4" />
            </button>
            {tools && (
              <div role="menu" className="card absolute right-0 top-12 w-80 p-2" onClick={() => setTools(false)}>
                {TOOL_NAV.map((t) => (
                  <Link role="menuitem" key={t.href} href={t.href} className="block rounded-xl px-3 py-2 hover:bg-surface2">
                    <div className="text-sm font-medium">{t.label}</div><div className="text-xs text-ink3">{t.desc}</div>
                  </Link>
                ))}
              </div>
            )}
          </li>
        </ul>
        <div className="ml-auto hidden items-center gap-2 lg:flex"><span className="rounded-full bg-violetsoft px-3 py-1 text-xs font-semibold text-violet">Demo workspace</span><span className="grid h-9 w-9 place-items-center rounded-full bg-brandsoft text-sm font-semibold text-brand" aria-label="Signed in as JD">JD</span></div>
        <button className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}><Menu className="h-5 w-5" /></button>
      </nav>
      {open && (
        <div className="card mt-2 grid gap-1 p-2 lg:hidden" onClick={() => setOpen(false)}>
          {[...PRIMARY_NAV, ...TOOL_NAV].map((n) => (
            <Link key={n.href} href={n.href} className={`rounded-xl px-3 py-2 text-sm font-medium ${active(n.href) ? "bg-ink text-white" : "hover:bg-surface2"}`}>{n.label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
