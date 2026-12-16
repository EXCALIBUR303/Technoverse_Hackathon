"use client";
/**
 * R3F stage. It ONLY renders Tripo-generated GLB files listed as `ready` in public/models/manifest.json.
 * It never creates geometry: slots whose asset is still `pending` render an HTML "asset pending" card.
 */
import { Suspense, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, OrbitControls, useGLTF } from "@react-three/drei";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { Device } from "@/lib/api";
import { statusColor } from "@/components/ui/primitives";
import { useManifest, type AssetEntry } from "./useManifest";

const KIND_TO_ASSET: Record<string, string> = { core: "network-core", firewall: "firewall", gateway: "gateway-router", auth: "auth-gateway", server: "server-rack", storage: "data-vault", workstation: "workstation", cloud: "cloud-infra" };

function Model({ asset }: { asset: AssetEntry }) {
  const gltf = useGLTF(`/${asset.path}`);
  return <primitive object={gltf.scene.clone()} scale={asset.scale} />;
}

function Slot({ d, asset, selected, dim, onSelect }: { d: Device; asset?: AssetEntry; selected: boolean; dim: boolean; onSelect: (id: string) => void }) {
  const c = statusColor(d.status);
  return (
    <group position={[d.position[0] * 7.5, 0, d.position[1] * 4.6]}>
      {asset?.status === "ready" && <Suspense fallback={null}><Model asset={asset} /></Suspense>}
      <Html center distanceFactor={13} zIndexRange={[10, 0]} style={{ opacity: dim ? 0.35 : 1 }}>
        <button onClick={() => onSelect(d.device_id)} aria-pressed={selected} className={`w-40 rounded-xl border bg-night2/90 px-3 py-2 text-left text-white ${selected ? "ring-2 ring-white" : ""}`} style={{ borderColor: c }}>
          <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: c }} /><span className="text-xs font-semibold">{d.name}</span></div>
          <div className="mt-0.5 text-[10px] text-white/60">{asset?.status === "ready" ? `${d.status} · ${Math.round(d.score)}` : `3D asset pending · ${d.status} · ${Math.round(d.score)}`}</div>
        </button>
      </Html>
    </group>
  );
}

export default function AssetStage({ devices, selected, onSelect, focus }: { devices: Device[]; selected: string | null; onSelect: (id: string) => void; focus: boolean }) {
  const assets = useManifest();
  const controls = useRef<{ reset: () => void; dollyIn: (s: number) => void; dollyOut: (s: number) => void; update: () => void } | null>(null);
  const ready = (assets ?? []).filter((a) => a.status === "ready").length;
  const sel = devices.find((d) => d.device_id === selected);
  const near = new Set(sel ? [sel.device_id, ...sel.connected] : []);
  const zoom = (dir: 1 | -1) => { const c = controls.current; if (!c) return; if (dir > 0) c.dollyIn(1.25); else c.dollyOut(1.25); c.update(); };
  const resetView = () => controls.current?.reset();
  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-[24px] bg-gradient-to-b from-night to-night2">
      <Canvas camera={{ position: [0, 9, 12], fov: 42 }} dpr={[1, 1.75]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 8, 4]} intensity={1.4} />
        {ready > 0 && <Suspense fallback={null}><Environment preset="city" /></Suspense>}
        {devices.map((d) => <Slot key={d.device_id} d={d} asset={assets?.find((a) => a.id === KIND_TO_ASSET[d.kind])} selected={selected === d.device_id} dim={focus && !!sel && !near.has(d.device_id)} onSelect={onSelect} />)}
        <OrbitControls ref={controls as never} makeDefault enablePan={false} minDistance={6} maxDistance={24} maxPolarAngle={Math.PI / 2.1} />
      </Canvas>
      <div className="absolute right-3 top-3 flex gap-1" role="group" aria-label="Camera controls">
        <button onClick={() => zoom(1)} aria-label="Zoom in" title="Zoom in" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><Plus className="h-4 w-4" /></button>
        <button onClick={() => zoom(-1)} aria-label="Zoom out" title="Zoom out" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><Minus className="h-4 w-4" /></button>
        <button onClick={resetView} aria-label="Reset view" title="Reset view" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><RotateCcw className="h-4 w-4" /></button>
      </div>
      <p className="absolute left-3 top-3 max-w-xs rounded-xl bg-black/40 px-3 py-2 text-[11px] text-white/80">
        {ready === 0 ? "No Tripo-generated models are installed yet (0 of " + (assets?.length ?? 0) + "). Slots show 'asset pending' cards. Generate the GLBs with Tripo Studio MCP — see docs/3D_ASSET_PIPELINE.md." : `${ready} Tripo model(s) loaded from the manifest.`}
      </p>
    </div>
  );
}
