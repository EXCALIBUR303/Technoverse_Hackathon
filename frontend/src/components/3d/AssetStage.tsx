"use client";
/**
 * The Cyber World. Only Tripo GLBs listed as `ready` in public/models/manifest.json are rendered.
 * Network links and status halos are an SVG layer behind the transparent canvas, projected from the
 * same world positions, so no line or ring geometry is created.
 * Labels are plain DOM buttons placed by the same projection with 2D collision separation.
 */
import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { PerspectiveCamera, Vector3 } from "three";
import type { OrbitControls as Controls } from "three-stdlib";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { Device } from "@/lib/api";
import { statusColor } from "@/components/ui/primitives";
import { useManifest, type AssetEntry } from "./useManifest";
import { cssColor, Model, preloadModelPath, StudioLight } from "./Model";

export const KIND_TO_ASSET: Record<string, string> = {
  core: "network-core",
  firewall: "firewall",
  gateway: "gateway-router",
  auth: "auth-gateway",
  server: "server-rack",
  storage: "data-vault",
  workstation: "workstation",
  cloud: "cloud-infra",
};

type Spread = readonly [x: number, z: number];
const WIDE: Spread = [7.6, 5.4];
const TALL: Spread = [5.0, 8.2]; // phones get a deeper, narrower floor

const LEVELS = [
  ["healthy", "Healthy"],
  ["warning", "Warning"],
  ["critical", "Critical"],
  ["isolated", "Isolated"],
] as const;

const why = (d: Device) =>
  d.status === "isolated"
    ? "Isolated in the simulation"
    : d.open_incidents.length
      ? `${d.open_incidents.length} open incident${d.open_incidents.length > 1 ? "s" : ""}`
      : d.status === "healthy"
        ? "No open incidents"
        : "Raised by configuration risk";

const SHORT_BY_ID: Record<string, string> = {
  core: "Core",
  firewall: "Firewall",
  "app-gateway": "App GW",
  "identity-gateway": "Identity",
  "web-server": "Web",
  "data-vault": "Vault",
  workstation: "Analyst",
  "cloud-storage": "Cloud",
};

const worldPos = (d: Device, s: Spread) => {
  // Subtle separation nudge so Analyst Workstation doesn't crowd Identity Gateway + beacon.
  const nudgeX = d.device_id === "workstation" ? 0.35 : d.device_id === "identity-gateway" ? -0.22 : 0;
  return new Vector3(d.position[0] * s[0] + nudgeX, 0, d.position[1] * s[1]);
};

const sizeOf = (d: Device) => (d.kind === "core" ? 3.2 : 2.45);
const HOME = new Vector3(0, 0.25, 0.75);
const CAM =
  "grid h-9 w-9 place-items-center rounded-full border border-white/12 bg-white/8 text-white hover:bg-white/20";

type Props = {
  devices: Device[];
  edges?: [string, string][];
  selected: string | null;
  onSelect: (id: string) => void;
  focus?: boolean;
  labels?: boolean;
};

/** Fits every device and its label cleanly inside the stage at any aspect ratio, easing toward the selected device. */
function Rig({
  target,
  controls,
  devices,
  spread,
  narrow,
  onNarrow,
}: {
  target: Vector3;
  controls: RefObject<Controls | null>;
  devices: Device[];
  spread: Spread;
  narrow: boolean;
  onNarrow: (narrow: boolean) => void;
}) {
  const size = useThree((s) => s.size);
  const get = useThree((s) => s.get);

  useEffect(() => {
    onNarrow(size.width < 560);
  }, [size.width, onNarrow]);

  useEffect(() => {
    const camera = get().camera;
    if (!(camera instanceof PerspectiveCamera) || !devices.length || size.width < 10 || size.height < 10) return;
    camera.updateMatrixWorld();
    let top = -Infinity;
    let bottom = Infinity;
    let half = 0;
    for (const d of devices) {
      const p = worldPos(d, spread);
      const s = sizeOf(d);
      for (const [dx, y, dz] of [
        [0, s * 1.06, 0],
        [0, -0.5, s * 0.95],
        [-s * 0.75, 0, 0],
        [s * 0.75, 0, 0],
      ]) {
        const q = new Vector3(p.x + dx, y, p.z + dz).applyMatrix4(camera.matrixWorldInverse);
        top = Math.max(top, q.y / -q.z);
        bottom = Math.min(bottom, q.y / -q.z);
        half = Math.max(half, Math.abs(q.x / q.z));
      }
    }
    const margin = narrow ? 1.24 : 1.18;
    const tan = Math.max((top - bottom) / 2, (half * size.height) / size.width) * margin;
    camera.fov = (2 * Math.atan(tan) * 180) / Math.PI;
    camera.setViewOffset(size.width, size.height, 0, (-(top + bottom) / 2 / tan) * (size.height / 2), size.width, size.height);
    camera.updateProjectionMatrix();
  }, [size, get, devices, spread, narrow]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || c.target.distanceToSquared(target) < 1e-4) return;
    c.target.lerp(target, Math.min(1, dt * 3.5));
    c.update();
  });
  return null;
}

/** Writes projected positions into the SVG and collision-separated label layers each frame. */
function Overlay({
  svg,
  tags,
  devices,
  edges,
  spread,
}: {
  svg: RefObject<SVGSVGElement | null>;
  tags: RefObject<HTMLDivElement | null>;
  devices: Device[];
  edges: [string, string][];
  spread: Spread;
}) {
  useFrame(({ camera, size }) => {
    const root = svg.current;
    if (!root) return;
    const v = new Vector3();
    const w = new Vector3();
    const to = (p: Vector3) => {
      v.copy(p).project(camera);
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height] as const;
    };
    const byId = new Map(devices.map((d) => [d.device_id, worldPos(d, spread)]));

    for (const d of devices) {
      const el = root.querySelector<SVGGElement>(`[data-halo="${d.device_id}"]`);
      const p = byId.get(d.device_id)!;
      if (!el) continue;
      const [x, y] = to(p);
      const r = sizeOf(d) * 0.6;
      const [ex] = to(w.set(p.x + r, 0, p.z));
      const [, fy] = to(w.set(p.x, 0, p.z + r));
      el.querySelectorAll("ellipse").forEach((e) => {
        e.setAttribute("cx", `${x}`);
        e.setAttribute("cy", `${y}`);
        e.setAttribute("rx", `${Math.abs(ex - x)}`);
        e.setAttribute("ry", `${Math.abs(fy - y)}`);
      });
    }

    const boxes: { el: HTMLElement; x: number; y: number; w: number; h: number }[] = [];
    for (const d of devices) {
      const el = tags.current?.querySelector<HTMLElement>(`[data-tag="${d.device_id}"]`);
      if (!el) continue;
      const p = byId.get(d.device_id)!;
      const [rawX, rawY] = to(w.set(p.x, -0.15, p.z + sizeOf(d) * 0.52));
      const bw = el.offsetWidth || 92;
      const bh = el.offsetHeight || 26;
      const pad = bw / 2 + 6;
      boxes.push({
        el,
        x: Math.min(size.width - pad, Math.max(pad, rawX)),
        y: Math.min(size.height - 18, Math.max(18, rawY)),
        w: bw,
        h: bh,
      });
    }

    // Iterative 2D separation so compact mobile pills never stack on top of each other.
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const minDx = (a.w + b.w) / 2 + 6;
          const minDy = Math.max(a.h, b.h) + 5;
          if (Math.abs(a.x - b.x) < minDx && Math.abs(a.y - b.y) < minDy) {
            const push = (minDy - Math.abs(a.y - b.y)) * 0.55;
            if (a.y <= b.y) {
              a.y -= push;
              b.y += push;
            } else {
              a.y += push;
              b.y -= push;
            }
            a.y = Math.min(size.height - 18, Math.max(18, a.y));
            b.y = Math.min(size.height - 18, Math.max(18, b.y));
          }
        }
      }
    }

    for (const box of boxes) {
      box.el.style.transform = `translate(${box.x}px, ${box.y}px) translate(-50%, -50%)`;
      box.el.style.visibility = "visible";
    }

    for (const [a, b] of edges) {
      const el = root.querySelector<SVGLineElement>(`[data-edge="${a}|${b}"]`);
      const A = byId.get(a);
      const B = byId.get(b);
      if (!el || !A || !B) continue;
      const [x1, y1] = to(A);
      const [x2, y2] = to(B);
      el.setAttribute("x1", `${x1}`);
      el.setAttribute("y1", `${y1}`);
      el.setAttribute("x2", `${x2}`);
      el.setAttribute("y2", `${y2}`);
    }
  });
  return null;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

function Slot({
  d,
  assets,
  dim,
  onSelect,
  spread,
}: {
  d: Device;
  assets: AssetEntry[];
  dim: boolean;
  onSelect: (id: string) => void;
  spread: Spread;
}) {
  const ready = (id?: string) => assets.find((a) => a.id === id && a.status === "ready");
  const asset = ready(KIND_TO_ASSET[d.kind]);
  const c = statusColor(d.status);
  const size = sizeOf(d);
  const alert = d.open_incidents.some((i) => i.severity === "critical" || i.severity === "high");
  const beacon = alert && d.status !== "isolated" ? ready("incident-beacon") : undefined;
  const gate = d.status === "isolated" ? ready("security-checkpoint") : undefined;

  return (
    <group position={worldPos(d, spread)}>
      {asset && (
        <group
          onClick={(e) => {
            e.stopPropagation();
            onSelect(d.device_id);
          }}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <Suspense fallback={null}>
            <Model path={asset.path} size={size} opacity={dim ? 0.18 : 1} assetId={asset.id} />
          </Suspense>
        </group>
      )}
      {beacon && (
        <group position={[size * 0.5, 0, size * 0.25]}>
          <Suspense fallback={null}>
            <Model path={beacon.path} size={0.75} opacity={dim ? 0.18 : 1} assetId={beacon.id} />
          </Suspense>
        </group>
      )}
      {gate && (
        <group position={[-size * 0.5, 0, size * 0.25]}>
          <Suspense fallback={null}>
            <Model path={gate.path} size={1.15} assetId={gate.id} />
          </Suspense>
        </group>
      )}
      {d.status !== "healthy" && !dim && (
        <pointLight position={[0, 0.55, 1.25]} color={cssColor(c)} intensity={3.2} distance={3.2} />
      )}
    </group>
  );
}

export default function AssetStage({ devices, edges = [], selected, onSelect, focus = false, labels = true }: Props) {
  const assets = useManifest();
  const controls = useRef<Controls>(null);
  const svg = useRef<SVGSVGElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [markSceneReady] = useState(() => () => setSceneReady(true));
  const spread = narrow ? TALL : WIDE;
  const sel = devices.find((d) => d.device_id === selected);
  const near = new Set(sel ? [sel.device_id, ...sel.connected] : []);
  const target = sel ? worldPos(sel, spread).multiplyScalar(0.15).setY(0.25) : HOME;
  const zoom = (dir: 1 | -1) => {
    const c = controls.current;
    if (!c) return;
    if (dir > 0) c.dollyIn(0.8);
    else c.dollyOut(0.8);
    c.update();
  };
  const ready = (assets ?? []).filter((a) => a.status === "ready").length;
  const hasModel = (d: Device) => !!assets?.some((a) => a.id === KIND_TO_ASSET[d.kind] && a.status === "ready");

  useEffect(() => {
    if (!assets) return;
    for (const d of devices) {
      const a = assets.find((x) => x.id === KIND_TO_ASSET[d.kind] && x.status === "ready");
      if (a) preloadModelPath(a.path);
    }
  }, [assets, devices]);

  return (
    <div className="@container flex h-full min-h-[360px] w-full flex-col">
      <div className="relative min-h-0 flex-1">
        <svg ref={svg} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          {edges.map(([a, b]) => {
            const hot = !!sel && (a === sel.device_id || b === sel.device_id);
            return (
              <line
                key={a + b}
                data-edge={`${a}|${b}`}
                style={{ stroke: hot ? "var(--link-hot)" : "var(--link-idle)" }}
                strokeWidth={hot ? 2.2 : 1.2}
                strokeDasharray={hot ? undefined : "3 6"}
                opacity={focus && sel && !hot ? 0.14 : 0.9}
              />
            );
          })}
          {devices.map((d) => {
            const c = statusColor(d.status);
            const on = d.device_id === selected;
            return (
              <g
                key={d.device_id}
                data-halo={d.device_id}
                opacity={focus && sel && !near.has(d.device_id) ? 0.14 : 1}
              >
                <ellipse
                  style={{ fill: c, stroke: c }}
                  fillOpacity={on ? 0.28 : 0.11}
                  strokeWidth={on ? 2.5 : 1}
                  strokeOpacity={on ? 1 : 0.65}
                />
              </g>
            );
          })}
        </svg>

        <div className="absolute inset-0">
          <Canvas
            camera={{ position: [0, 12.2, 15.6], fov: 36 }}
            dpr={[1, 1.75]}
            onCreated={({ camera }) => camera.lookAt(HOME)}
          >
            <StudioLight tone="dark" />
            <Suspense fallback={null}>
              <ReadySignal onReady={markSceneReady} />
              {devices.map((d) => (
                <Slot
                  key={d.device_id}
                  d={d}
                  assets={assets ?? []}
                  dim={focus && !!sel && !near.has(d.device_id)}
                  onSelect={onSelect}
                  spread={spread}
                />
              ))}
            </Suspense>
            <OrbitControls
              ref={controls}
              makeDefault
              enablePan={false}
              target={HOME.toArray()}
              minDistance={9}
              maxDistance={28}
              minPolarAngle={0.35}
              maxPolarAngle={Math.PI / 2.35}
            />
            <Rig
              target={target}
              controls={controls}
              devices={devices}
              spread={spread}
              narrow={narrow}
              onNarrow={setNarrow}
            />
            <Overlay svg={svg} tags={tags} devices={devices} edges={edges} spread={spread} />
          </Canvas>
        </div>

        {!sceneReady && (
          <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-night/80 px-3 py-1.5 text-xs text-white/80 backdrop-blur-md">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/25 border-t-[var(--link-hot)]" />
            Loading 3D infrastructure…
          </div>
        )}

        {labels && (
          <div ref={tags} className="pointer-events-none absolute inset-0 overflow-hidden">
            {devices.map((d) => {
              const on = d.device_id === selected;
              return (
                <button
                  key={d.device_id}
                  data-tag={d.device_id}
                  title={why(d)}
                  onClick={() => onSelect(d.device_id)}
                  aria-pressed={on}
                  aria-label={`${d.name}, ${d.status}, score ${Math.round(d.score)}${hasModel(d) ? "" : ", 3D asset pending"}`}
                  style={{ visibility: "hidden", opacity: focus && sel && !near.has(d.device_id) ? 0.3 : 1 }}
                  className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition-colors ${
                    on
                      ? "z-10 border-white bg-white text-night shadow-lg ring-2 ring-brand/40"
                      : "border-white/18 bg-[#0b1226]/90 text-white hover:border-white/50 hover:bg-[#131d3a]"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: statusColor(d.status) }} />
                  <span className={on ? "hidden" : "@xl:hidden"}>
                    {on ? "" : SHORT_BY_ID[d.device_id] ?? d.name}
                  </span>
                  <span className={on ? "" : "hidden @xl:inline"}>{d.name}</span>
                  <span className="tabular font-mono font-medium opacity-65">{Math.round(d.score)}</span>
                </button>
              );
            })}
          </div>
        )}

        {assets && ready === 0 && (
          <p className="absolute left-3 top-3 max-w-xs rounded-xl bg-black/40 px-3 py-2 text-[11px] text-white/80">
            No Tripo models are installed yet. See docs/3D_ASSET_PIPELINE.md.
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-white/10 px-4 py-2.5">
        {labels && (
          <div className="text-xs leading-snug text-white/85">
            <p className="flex flex-wrap gap-x-3.5 gap-y-0.5">
              {LEVELS.map(([id, name]) => (
                <span key={id} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: statusColor(id) }} />
                  {name}
                </span>
              ))}
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">
              Status dot: open incidents &amp; risk · Number: configuration score (0–100)
            </p>
          </div>
        )}
        <div className="ml-auto flex shrink-0 gap-1.5" role="group" aria-label="Camera controls">
          <button onClick={() => zoom(1)} aria-label="Zoom in" title="Zoom in" data-motion className={CAM}>
            <Plus className="h-4 w-4" />
          </button>
          <button onClick={() => zoom(-1)} aria-label="Zoom out" title="Zoom out" data-motion className={CAM}>
            <Minus className="h-4 w-4" />
          </button>
          <button
            onClick={() => controls.current?.reset()}
            aria-label="Reset camera"
            title="Reset camera angle"
            data-motion
            className={CAM}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
