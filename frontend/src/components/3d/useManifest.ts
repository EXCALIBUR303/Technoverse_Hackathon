"use client";
import { useEffect, useState } from "react";

export type AssetEntry = { id: string; name: string; group: string; prompt: string; path: string; status: "pending" | "ready"; used_by: string[]; position: [number, number, number]; scale: number; polycount: number | null; tripo_task_id: string | null };

/** Reads public/models/manifest.json — the only source of which GLBs exist. */
export function useManifest() {
  const [assets, setAssets] = useState<AssetEntry[] | null>(null);
  useEffect(() => { fetch("/models/manifest.json").then((r) => r.json()).then((j) => setAssets(j.assets)).catch(() => setAssets([])); }, []);
  return assets;
}
