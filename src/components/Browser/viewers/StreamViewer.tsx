import type { StreamEntry } from "../../../lib/tauri";

type Props = { entries: StreamEntry[] };

export function StreamViewer({ entries }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {entries.map((entry, i) => (
        <div
          key={i}
          style={{ background: "var(--color-bg-secondary)", borderRadius: 8, padding: 14, border: "1px solid var(--color-border-strong)" }}
        >
          <div style={{ fontSize: 11, color: "var(--color-accent)", fontWeight: 700, marginBottom: 8 }}>
            {entry.id}
          </div>
          {entry.fields.map(([k, v], j) => (
            <div key={j} style={{ display: "flex", gap: 8, padding: "2px 0" }}>
              <span style={{ color: "var(--color-text-muted)", fontWeight: 600 }}>{k}:</span>
              <span style={{ color: "var(--color-text-primary)" }}>{v}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
