"use client";
import { useEffect, useState } from "react";

export type AssetEntry = { id: string; name: string; group: string; prompt: string; path: string; poster?: string | null; status: "pending" | "ready"; used_by: string[]; position: [number, number, number]; scale: number; polycount: number | null; tripo_task_id: string | null };

let cache: Promise<AssetEntry[]> | null = null;
const load = () => (cache ??= fetch("/models/manifest.json").then((r) => r.json()).then((j) => j.assets as AssetEntry[]).catch(() => { cache = null; return []; }));

/** Reads public/models/manifest.json, the only source of which GLBs exist. */
export function useManifest() {
  const [assets, setAssets] = useState<AssetEntry[] | null>(null);
  useEffect(() => { let live = true; load().then((a) => { if (live) setAssets(a); }); return () => { live = false; }; }, []);
  return assets;
}
