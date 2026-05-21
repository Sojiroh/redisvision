import type { SlowLogEntry } from "../../lib/tauri";

type Props = { entries: SlowLogEntry[] };

export function SlowLog({ entries }: Props) {
  if (!entries.length) {
    return <div style={{ color: "var(--color-text-muted)", padding: 20, textAlign: "center", fontSize: 12 }}>No slow log entries.</div>;
  }

  return (
    <div style={{ background: "var(--color-bg-secondary)", borderRadius: 8, border: "1px solid var(--color-border-strong)", overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--color-border-strong)", fontSize: 11, color: "var(--color-text-muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>
        Slow Log
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid var(--color-border-strong)" }}>
            <th style={th}>ID</th>
            <th style={th}>Duration (µs)</th>
            <th style={th}>Command</th>
            <th style={th}>Client</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => (
            <tr key={i} style={{ borderBottom: "1px solid var(--color-bg-secondary)" }}>
              <td style={td}><span style={{ color: "var(--color-text-muted)" }}>{e.id}</span></td>
              <td style={td}>
                <span style={{ color: e.duration_micros > 10000 ? "var(--color-danger)" : e.duration_micros > 1000 ? "var(--color-warning-bright)" : "var(--color-success-bright)", fontWeight: 700 }}>
                  {e.duration_micros.toLocaleString()}
                </span>
              </td>
              <td style={td}><span style={{ color: "var(--color-info)" }}>{e.command.join(" ")}</span></td>
              <td style={td}><span style={{ color: "var(--color-text-muted)" }}>{e.client_addr}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const th: React.CSSProperties = {
  textAlign: "left", padding: "8px 12px",
  color: "var(--color-text-muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1,
};
const td: React.CSSProperties = { padding: "10px 12px", fontSize: 12 };
