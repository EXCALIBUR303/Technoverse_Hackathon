"use client";
/** A turntable showcase for one or a few Tripo models. Drag to rotate. */
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Group } from "three";
import { useManifest, type AssetEntry } from "./useManifest";
import { Model, preloadModelPath, StudioLight } from "./Model";

const stillness = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Float({ children, float }: { children: ReactNode; float: boolean }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current && float && !stillness()) ref.current.position.y = Math.sin(clock.elapsedTime * 1.3) * 0.08;
  });
  return <group ref={ref}>{children}</group>;
}

/** Mounts only once the sibling models have resolved. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

/** WebGL can be unavailable; fall back to the Tripo preview render. */
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Poster({ asset, className = "" }: { asset?: AssetEntry; className?: string }) {
  if (!asset?.poster) return <span className={`text-xs opacity-60 ${className}`}>3D asset pending</span>;
  // eslint-disable-next-line @next/next/no-img-element -- local static render, already small
  return <img src={`/${asset.poster}`} alt={`${asset.name} (Tripo render)`} className={`object-contain ${className}`} />;
}

export default function AssetViewer({
  ids,
  className = "",
  size = 2.4,
  spin = true,
  float = false,
  tone,
}: {
  ids: string[];
  className?: string;
  size?: number;
  spin?: boolean;
  float?: boolean;
  tone?: "dark" | "light";
}) {
  const assets = useManifest();
  const [loaded, setLoaded] = useState(false);
  const [markLoaded] = useState(() => () => setLoaded(true));
  const list = ids.map((id) => assets?.find((a) => a.id === id)).filter((a): a is AssetEntry => !!a);
  const ready = list.filter((a) => a.status === "ready");
  const gap = size * 1.15;
  const resolvedTone = tone ?? (className.includes("stage") || className.includes("bg-night") ? "dark" : "light");

  useEffect(() => {
    ready.forEach((a) => preloadModelPath(a.path));
  }, [ready]);

  if (assets && ready.length === 0) {
    return (
      <div className={`grid place-items-center ${className}`}>
        <Poster asset={list[0]} />
      </div>
    );
  }

  return (
    <div
      className={`relative ${className}`}
      role="img"
      aria-label={ready.map((a) => a.name).join(", ") || "Loading 3D model"}
    >
      <Boundary fallback={<Poster asset={ready[0]} className="h-full w-full" />}>
        <>
          {!loaded && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              {ready[0]?.poster && (
                // eslint-disable-next-line @next/next/no-img-element -- temporary preview until WebGL scene resolves
                <img
                  src={`/${ready[0].poster}`}
                  alt=""
                  aria-hidden
                  className="h-3/4 w-3/4 object-contain opacity-35 blur-[1px]"
                />
              )}
              <span
                className={`absolute h-7 w-7 animate-spin rounded-full border-2 ${
                  resolvedTone === "dark"
                    ? "border-white/20 border-t-[var(--link-hot)]"
                    : "border-violet/25 border-t-violet"
                }`}
              />
            </div>
          )}
          <Canvas
            camera={{
              position: [0, size * 0.92, size * 2.55 + Math.max(0, ready.length - 1) * size * 0.78],
              fov: 34,
            }}
            dpr={[1, 1.75]}
            onCreated={({ camera }) => camera.lookAt(0, size * 0.45, 0)}
          >
            <StudioLight tone={resolvedTone} />
            <Suspense fallback={null}>
              <Ready onReady={markLoaded} />
              <Float float={float}>
                {ready.map((a, i) => (
                  <group key={a.id} position={[(i - (ready.length - 1) / 2) * gap, 0, 0]}>
                    <Model path={a.path} size={size} assetId={a.id} />
                  </group>
                ))}
              </Float>
            </Suspense>
            <OrbitControls
              target={[0, size * 0.45, 0]}
              enableZoom={false}
              enablePan={false}
              autoRotate={spin && !stillness()}
              autoRotateSpeed={ready.length > 1 ? 0.5 : 1.3}
              minPolarAngle={Math.PI / 3.2}
              maxPolarAngle={Math.PI / 2.1}
            />
          </Canvas>
        </>
      </Boundary>
    </div>
  );
}
