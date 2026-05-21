import type { ServerInfo } from "../../lib/tauri";
import { fmtUptime } from "../../lib/formatters";

type Props = { info: ServerInfo };

export function StatsCards({ info }: Props) {
  const hitRate = info.keyspace_hits + info.keyspace_misses > 0
    ? ((info.keyspace_hits / (info.keyspace_hits + info.keyspace_misses)) * 100).toFixed(1)
    : "0.0";

  const cards = [
    { label: "Uptime", value: fmtUptime(info.uptime_in_seconds), color: "var(--color-success-bright)", icon: <ClockIcon /> },
    { label: "Memory", value: info.used_memory_human, color: "var(--color-info)", icon: <DbIcon /> },
    { label: "Clients", value: info.connected_clients.toString(), color: "var(--color-accent)", icon: <ZapIcon /> },
    { label: "Redis", value: `v${info.redis_version}`, color: "var(--color-purple)", icon: <ServerIcon /> },
    { label: "Ops/sec", value: info.instantaneous_ops_per_sec.toLocaleString(), color: "var(--color-accent)", icon: <ZapIcon /> },
    { label: "Hit Rate", value: `${hitRate}%`, color: "var(--color-success-bright)", icon: <ZapIcon /> },
    { label: "Role", value: info.role, color: "var(--color-teal)", icon: <ServerIcon /> },
    { label: "Commands", value: info.total_commands_processed.toLocaleString(), color: "var(--color-warning-bright)", icon: <ZapIcon /> },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 20 }}>
      {cards.map((c, i) => (
        <div key={i} style={{ background: "var(--color-bg-secondary)", borderRadius: 8, padding: "16px 20px", border: "1px solid var(--color-border-strong)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span style={{ color: c.color }}>{c.icon}</span>
            <span style={{ fontSize: 11, color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>
              {c.label}
            </span>
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: c.color }}>{c.value}</div>
        </div>
      ))}
    </div>
  );
}

function ClockIcon() {
  return <svg width={14} height={14} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor" fill="none" strokeWidth="1.5" /><path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
}
function DbIcon() {
  return <svg width={14} height={14} viewBox="0 0 24 24"><path d="M4 6c0-1.1 3.6-2 8-2s8 .9 8 2v12c0 1.1-3.6 2-8 2s-8-.9-8-2V6z" stroke="currentColor" fill="none" strokeWidth="1.5" /></svg>;
}
function ZapIcon() {
  return <svg width={14} height={14} viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
}
function ServerIcon() {
  return <svg width={14} height={14} viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="6" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" /><rect x="3" y="15" width="18" height="6" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" /><circle cx="7" cy="6" r="1" fill="currentColor" /><circle cx="7" cy="18" r="1" fill="currentColor" /></svg>;
}
