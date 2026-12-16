"use client";
/** Places a Tripo GLB: scaled to `size` world units, centred, standing on y=0. No geometry is created here. */
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { ACESFilmicToneMapping, Box3, Mesh, PMREMGenerator, Vector3, type Material } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Calibrated Y-axis rotation (radians) so Tripo models face forward toward the viewer. */
export const ASSET_ROTATION_Y: Record<string, number> = {
  "phishing-billboard": -Math.PI / 2,
  "access-terminal": -Math.PI / 2,
  "digital-shield": -Math.PI / 2,
  "security-lock": -Math.PI / 2,
  "identity-vault": -Math.PI / 2,
  "inspection-device": Math.PI / 2,
  "server-rack": Math.PI / 2,
  "incident-beacon": -Math.PI / 2,
};

export function preloadModelPath(path: string) {
  useGLTF.preload(`/${path}`);
}

export function Model({
  path,
  size,
  opacity = 1,
  assetId,
  rotationY,
}: {
  path: string;
  size: number;
  opacity?: number;
  assetId?: string;
  rotationY?: number;
}) {
  const { scene } = useGLTF(`/${path}`);
  const { object, scale, offset, materials } = useMemo(() => {
    const object = scene.clone(true);
    // Materials are cloned so one instance can be faded without affecting the others.
    const materials: Material[] = [];
    object.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.material = (o.material as Material).clone();
      materials.push(o.material);
    });
    const box = new Box3().setFromObject(object);
    const dim = box.getSize(new Vector3());
    const mid = box.getCenter(new Vector3());
    return {
      object,
      materials,
      scale: size / Math.max(dim.x, dim.y, dim.z),
      offset: [-mid.x, -box.min.y, -mid.z] as [number, number, number],
    };
  }, [scene, size]);

  useLayoutEffect(() => {
    materials.forEach((m) => {
      m.transparent = opacity < 1;
      m.opacity = opacity;
      m.needsUpdate = true;
    });
  }, [materials, opacity]);

  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  const rotY = rotationY ?? (assetId ? ASSET_ROTATION_Y[assetId] ?? 0 : 0);

  return (
    <group scale={scale} rotation={[0, rotY, 0]}>
      <group position={offset}>
        <primitive object={object} />
      </group>
    </group>
  );
}

/** three.js cannot parse var(--token), so resolve it from the document. Client only. */
export const cssColor = (value: string) =>
  value.startsWith("var(") ? getComputedStyle(document.documentElement).getPropertyValue(value.slice(4, -1)).trim() : value;

/** Calibrated studio reflections + 3-point lighting so ceramic-white hardware keeps crisp bevels without blowing out. */
export function StudioLight({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const get = useThree((s) => s.get);

  useEffect(() => {
    const { gl, scene } = get();
    const prevToneMapping = gl.toneMapping;
    const prevExposure = gl.toneMappingExposure;
    const prevEnvIntensity = scene.environmentIntensity;

    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = tone === "dark" ? 0.84 : 0.9;

    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = tone === "dark" ? 0.45 : 0.56;

    return () => {
      scene.environment = null;
      scene.environmentIntensity = prevEnvIntensity;
      gl.toneMapping = prevToneMapping;
      gl.toneMappingExposure = prevExposure;
      env.dispose();
      pmrem.dispose();
    };
  }, [get, tone]);

  return (
    <>
      <hemisphereLight args={["#eef3ff", "#18223d", tone === "dark" ? 0.36 : 0.48]} />
      <directionalLight position={[6, 11, 7]} intensity={tone === "dark" ? 0.92 : 1.02} color="#f8faff" />
      <directionalLight position={[-8, 5, -6]} intensity={0.62} color="#5c85ff" />
      <directionalLight position={[0, 3, -8]} intensity={0.22} color="#7c5cff" />
    </>
  );
}
