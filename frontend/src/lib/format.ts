export const DEVICE_LABELS: Record<string, string> = {
  core: "Network Core",
  firewall: "Perimeter Firewall",
  "app-gateway": "Application Gateway",
  "identity-gateway": "Identity Gateway",
  "web-server": "Web Server Rack",
  "data-vault": "Data Vault",
  workstation: "Analyst Workstation",
  "cloud-storage": "Cloud Storage",
};

export function deviceLabel(id: string): string {
  return DEVICE_LABELS[id] ?? id.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatScore(n: number): string {
  return String(Math.round(n));
}

export function formatDelta(n: number): string {
  if (n === 0) return "0";
  const rounded = Number(n.toFixed(1));
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)}`;
}

export function formatPenalty(n: number): string {
  if (n === 0) return "0";
  const rounded = Number(n.toFixed(1));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatSettingState(v: boolean): "ON" | "OFF" {
  return v ? "ON" : "OFF";
}

const TAG_MAP: Record<string, string> = {
  "mfa:off": "MFA disabled",
  "mfa:on": "MFA enabled",
  "admin_exposed:on": "Admin endpoint exposed",
  "admin_exposed:off": "Admin endpoint restricted",
  "rate_limiting:off": "Rate limiting off",
  "rate_limiting:on": "Rate limiting on",
  "debug:on": "DEBUG mode enabled",
  "debug:off": "DEBUG mode disabled",
  "https_enforced:off": "HTTPS not enforced",
  "https_enforced:on": "HTTPS enforced",
  "security_headers:off": "Security headers missing",
  "security_headers:on": "Security headers enabled",
  "finding:hardcoded-secret": "Hardcoded secret in config",
  "finding:db-public": "Publicly reachable database",
  "finding:debug-true": "Debug flag enabled in config",
  "finding:weak-tls": "Weak TLS or plain HTTP in config",
};

export function humanizeTag(raw: string): string {
  const key = raw.trim();
  if (TAG_MAP[key]) return TAG_MAP[key];
  const cleaned = key.replace(/^finding:/, "").replace(/:/g, ": ").replace(/[-_]/g, " ");
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
