"use client";
/** Places a Tripo GLB: scaled to `size` world units, centred, standing on y=0. No geometry is created here. */
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Box3, Mesh, PMREMGenerator, Vector3, type Material } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export function Model({ path, size, opacity = 1 }: { path: string; size: number; opacity?: number }) {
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
    const dim = box.getSize(new Vector3()), mid = box.getCenter(new Vector3());
    return { object, materials, scale: size / Math.max(dim.x, dim.y, dim.z), offset: [-mid.x, -box.min.y, -mid.z] as [number, number, number] };
  }, [scene, size]);

  useLayoutEffect(() => {
    materials.forEach((m) => { m.transparent = opacity < 1; m.opacity = opacity; m.needsUpdate = true; });
  }, [materials, opacity]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  return (
    <group scale={scale}>
      <group position={offset}><primitive object={object} /></group>
    </group>
  );
}

/** three.js cannot parse var(--token), so resolve it from the document. Client only. */
export const cssColor = (value: string) => (value.startsWith("var(") ? getComputedStyle(document.documentElement).getPropertyValue(value.slice(4, -1)).trim() : value);

/** Neutral studio reflections generated locally, so PBR materials read well without downloading an HDR. */
export function StudioLight() {
  const gl = useThree((s) => s.gl), get = useThree((s) => s.get);
  useEffect(() => {
    const scene = get().scene;
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, get]);
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 9, 6]} intensity={1.1} />
      <directionalLight position={[-7, 4, -5]} intensity={0.7} color={cssColor("var(--light-cool)")} />
    </>
  );
}
