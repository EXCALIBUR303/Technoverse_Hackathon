"use client";
import { Server, Shield, Cloud, Database, Monitor, Router, KeyRound, Cpu, type LucideIcon } from "lucide-react";
import type { Device } from "@/lib/api";
import { statusColor } from "@/components/ui/primitives";

const ICONS: Record<string, LucideIcon> = { core: Cpu, firewall: Shield, gateway: Router, auth: KeyRound, server: Server, storage: Database, workstation: Monitor, cloud: Cloud };
const pos = (d: Device, c = false) => ({ x: 50 + d.position[0] * (c ? 40 : 38), y: 46 + d.position[1] * (c ? 38 : 36) });

/** 2D interactive topology (HTML buttons over an SVG edge layer). Fully accessible, no 3D geometry. */
export function NetworkMap({ devices, edges, selected, onSelect, highlight = [], dark = false, focus = false, compact = false, className = "" }: {
  devices: Device[]; edges: [string, string][]; selected?: string | null; onSelect?: (id: string) => void; highlight?: string[]; dark?: boolean; focus?: boolean; compact?: boolean; className?: string;
}) {
  const byId = Object.fromEntries(devices.map((d) => [d.device_id, d]));
  const sel = selected ? byId[selected] : null;
  const near = new Set(sel ? [sel.device_id, ...sel.connected] : []);
  return (
    <div className={`relative w-full ${compact ? "aspect-[4/3]" : "aspect-[16/10]"} ${className}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {edges.map(([a, b]) => {
          const A = byId[a], B = byId[b];
          if (!A || !B) return null;
          const pa = pos(A, compact), pb = pos(B, compact);
          const hot = highlight.includes(a) && highlight.includes(b);
          const dim = focus && sel && !(near.has(a) && near.has(b));
          return <line key={a + b} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} vectorEffect="non-scaling-stroke" strokeWidth={hot ? 2.5 : 1.5} strokeDasharray={hot ? "0" : "4 4"} style={{ stroke: hot ? "var(--status-isolated)" : dark ? "var(--map-link)" : "var(--map-link-light)" }} opacity={dim ? 0.25 : 1} />;
        })}
      </svg>
      {devices.map((d) => {
        const p = pos(d, compact), Icon = ICONS[d.kind] ?? Server, c = statusColor(d.status), on = selected === d.device_id, hi = highlight.includes(d.device_id);
        const dim = focus && sel && !near.has(d.device_id);
        return (
          <button key={d.device_id} onClick={() => onSelect?.(d.device_id)} aria-pressed={on} aria-label={`${d.name}, ${d.status}, score ${Math.round(d.score)}`} data-motion
            style={{ left: `${p.x}%`, top: `${p.y}%`, opacity: dim ? 0.3 : 1, borderColor: on || hi ? c : undefined }}
            className={`absolute flex ${compact ? "w-[84px] gap-0.5 px-1 py-1.5" : "w-[110px] gap-1 px-2 py-2 md:w-[128px]"} -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-2xl border text-center ${dark ? "border-white/10 bg-night2/90 text-white hover:bg-night2" : "border-line bg-surface hover:bg-surface2"} ${on ? "ring-2 ring-offset-2 ring-offset-transparent" : ""} ${hi ? "shadow-[0_0_0_4px_rgba(124,92,255,.2)]" : ""}`}>
            <span className={`relative grid place-items-center rounded-xl ${compact ? "h-7 w-7" : "h-9 w-9"}`} style={{ background: `color-mix(in srgb, ${c} 13%, transparent)`, color: c }}>
              <Icon className="h-5 w-5" /><span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white" style={{ background: c }} />
            </span>
            <span className={`font-semibold leading-tight ${compact ? "text-[10px]" : "text-[11px] md:text-xs"}`}>{d.name}</span>
            <span className={`tabular text-[10px] ${compact ? "hidden" : ""} ${dark ? "text-white/60" : "text-ink3"}`}>{d.status} · {Math.round(d.score)}</span>
          </button>
        );
      })}
    </div>
  );
}
