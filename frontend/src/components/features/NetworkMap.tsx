"use client";
import { Server, Shield, Cloud, Database, Monitor, Router, KeyRound, Cpu, type LucideIcon } from "lucide-react";
import type { Device } from "@/lib/api";
import { statusColor } from "@/components/ui/primitives";
import { formatScore } from "@/lib/format";

const ICONS: Record<string, LucideIcon> = {
  core: Cpu,
  firewall: Shield,
  gateway: Router,
  auth: KeyRound,
  server: Server,
  storage: Database,
  workstation: Monitor,
  cloud: Cloud,
};

const pos = (d: Device, c = false) => ({
  x: 50 + d.position[0] * (c ? 39 : 37),
  y: 46 + d.position[1] * (c ? 37 : 35),
});

/** 2D interactive topology (HTML buttons over an SVG edge layer). Fully accessible, no 3D geometry. */
export function NetworkMap({
  devices,
  edges,
  selected,
  onSelect,
  highlight = [],
  dark = false,
  focus = false,
  compact = false,
  className = "",
}: {
  devices: Device[];
  edges: [string, string][];
  selected?: string | null;
  onSelect?: (id: string) => void;
  highlight?: string[];
  dark?: boolean;
  focus?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const byId = Object.fromEntries(devices.map((d) => [d.device_id, d]));
  const sel = selected ? byId[selected] : null;
  const near = new Set(sel ? [sel.device_id, ...sel.connected] : []);

  return (
    <div className={`relative w-full ${compact ? "aspect-[4/3]" : "aspect-[16/10]"} ${className}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {edges.map(([a, b]) => {
          const A = byId[a];
          const B = byId[b];
          if (!A || !B) return null;
          const pa = pos(A, compact);
          const pb = pos(B, compact);
          const hot =
            (highlight.includes(a) && highlight.includes(b)) ||
            (!!sel && (a === sel.device_id || b === sel.device_id));
          const dim = focus && sel && !(near.has(a) && near.has(b));
          return (
            <line
              key={a + b}
              x1={pa.x}
              y1={pa.y}
              x2={pb.x}
              y2={pb.y}
              vectorEffect="non-scaling-stroke"
              strokeWidth={hot ? 2.4 : 1.5}
              strokeDasharray={hot ? "0" : "4 4"}
              style={{
                stroke: hot ? "var(--link-hot)" : dark ? "var(--map-link)" : "var(--map-link-light)",
              }}
              opacity={dim ? 0.22 : 1}
            />
          );
        })}
      </svg>

      {devices.map((d) => {
        const p = pos(d, compact);
        const Icon = ICONS[d.kind] ?? Server;
        const c = statusColor(d.status);
        const on = selected === d.device_id;
        const hi = highlight.includes(d.device_id);
        const dim = focus && sel && !near.has(d.device_id);

        return (
          <button
            key={d.device_id}
            onClick={() => onSelect?.(d.device_id)}
            aria-pressed={on}
            aria-label={`${d.name}, ${d.status}, score ${formatScore(d.score)}`}
            data-motion
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              opacity: dim ? 0.28 : 1,
              borderColor: on || hi ? c : undefined,
            }}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-2xl border text-center ${
              compact ? "w-[86px] gap-0.5 px-1.5 py-1.5" : "w-[116px] gap-1 px-2.5 py-2 md:w-[136px]"
            } ${
              dark
                ? "border-white/12 bg-night2/92 text-white shadow-lg hover:border-white/30 hover:bg-night3"
                : "border-line bg-surface text-ink shadow-[var(--shadow-1)] hover:border-linestrong hover:bg-surface2"
            } ${on ? "z-10 ring-2 ring-brand/60 ring-offset-2 ring-offset-transparent" : ""} ${
              hi ? "shadow-[0_0_0_4px_rgba(104,66,255,.22)]" : ""
            }`}
          >
            <span
              className={`relative grid place-items-center rounded-xl ${compact ? "h-7 w-7" : "h-9 w-9"}`}
              style={{ background: `color-mix(in srgb, ${c} 15%, transparent)`, color: c }}
            >
              <Icon className="h-5 w-5" />
              <span
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white"
                style={{ background: c }}
              />
            </span>
            <span className={`font-semibold leading-tight ${compact ? "text-[10px]" : "text-[11px] md:text-xs"}`}>
              {d.name}
            </span>
            <span
              className={`tabular font-mono text-[10px] ${compact ? "hidden" : ""} ${
                dark ? "text-white/65" : "text-ink3"
              }`}
            >
              {d.status} · {formatScore(d.score)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
