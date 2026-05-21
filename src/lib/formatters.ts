export function fmtBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export function fmtTTL(ttl: number): string {
  if (ttl === -1) return "No expiry";
  if (ttl === -2) return "Expired";
  if (ttl < 60) return `${ttl}s`;
  if (ttl < 3600) return `${Math.floor(ttl / 60)}m ${ttl % 60}s`;
  return `${Math.floor(ttl / 3600)}h ${Math.floor((ttl % 3600) / 60)}m`;
}

export function fmtUptime(secs: number): string {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export const TYPE_COLORS: Record<string, string> = {
  string: "#4ade80",
  hash: "#60a5fa",
  list: "#f472b6",
  set: "#fbbf24",
  zset: "#a78bfa",
  stream: "#f97316",
  json: "#2dd4bf",
  ReJSON_RL: "#2dd4bf",
};

export const KEY_TYPES = ["string", "hash", "list", "set", "zset", "stream", "json"];
