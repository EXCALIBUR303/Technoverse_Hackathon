"use client";
import { useCallback, useEffect, useState } from "react";

export type Risk = { id: "low" | "moderate" | "high" | "critical"; label: string; min_score: number };
export type SettingItem = { key: string; label: string; value: boolean; secure: boolean; weight: number; penalty: number; why: string; fix: string };
export type DeviceBreakdown = { device_id: string; name: string; config: Record<string, boolean>; score: number; risk: Risk; items: SettingItem[] };
export type Device = DeviceBreakdown & { kind: string; zone: string; position: [number, number]; criticality: number; status: "healthy" | "warning" | "critical" | "isolated"; open_incidents: { id: string; event_type: string; severity: string }[]; connected: string[] };
export type Devices = { overall: { score: number; risk: Risk }; devices: Device[]; edges: [string, string][] };
export type Simulation = {
  device_id: string; device_name: string; changes: { key: string; label: string; from: boolean; to: boolean }[];
  device: { before: DeviceBreakdown; after: DeviceBreakdown; delta: number };
  overall: { before: number; after: number; delta: number; risk_before: Risk; risk_after: Risk; risk_changed: boolean };
  affected_devices: string[]; disclaimer: string;
};
export type Evidence = { event_id: string; timestamp: string; event_type: string; user: string; source_ip: string; detail: string };
export type Incident = {
  id: string; rule: string; event_type: string; severity: "critical" | "high" | "medium" | "low"; affected_system: string; timestamp: string;
  detection_reason: string; recommended_action: string; evidence: Evidence[]; evidence_stats: Record<string, unknown>; event_ids: string[];
  user: string | null; source_ip: string | null; learning_point: string; status: "open" | "reviewed" | "contained"; actions: { action: string; note: string }[];
};
export type Nova = { what_happened: string; why_it_matters: string; evidence: string[]; what_to_do: string[]; what_to_learn: string; provider: string; live: boolean; label: string; fallback_reason: string | null; disclaimer: string };
export type Insight = { headline: string; detail: string; evidence: string[]; action: string; learn: string; overall: number; risk?: Risk; projected_delta?: number; target: { device_id: string; setting: string; proposed_value: boolean } | null; nova: Nova; cta?: { label: string; href: string } };
export type Finding = { id: string; rule: string; title: string; severity: string; line: number; tag: string; evidence: string; why: string; fix: string; fingerprint: string | null };
export type Scan = { findings: Finding[]; counts: Record<string, number>; score: number; lines_scanned: number; tags: string[]; disclaimer: string };
export type AttackPath = { id: string; title: string; severity: string; nodes: string[]; narrative: string; fix_first: string; fix_first_label: string; requires: string[]; affected_devices: string[]; explanation: string };
export type Step = { id: string; kind: string; prompt: string; artifact: Record<string, unknown>; choices: { id: string; label: string }[] };
export type Progress = { mission_id: string; status: "not_started" | "in_progress" | "completed"; answered: number; total: number; correct: number; score: number };
export type Mission = { id: string; title: string; category: string; difficulty: string; minutes: number; tagline: string; objectives: string[]; environment: string; steps: Step[]; step_count: number; progress: Progress };

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const ct = res.headers.get("content-type") ?? "";
  return (ct.includes("json") ? res.json() : res.text()) as Promise<T>;
}
export const post = <T,>(path: string, body?: unknown) => api<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    api<T>(path)
      .then((d) => { if (live) { setData(d); setError(null); } })
      .catch((e: Error) => { if (live) setError(e.message); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [path, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}
