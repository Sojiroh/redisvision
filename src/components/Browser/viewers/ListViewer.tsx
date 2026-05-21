type Props = { items: string[] };

export function ListViewer({ items }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            display: "flex", alignItems: "center", gap: 12, padding: "8px 12px",
            background: i % 2 === 0 ? "var(--color-bg-secondary)" : "transparent", borderRadius: 8,
          }}
        >
          <span style={{ color: "var(--color-text-muted)", fontWeight: 700, fontSize: 11, width: 32, flexShrink: 0 }}>
            [{i}]
          </span>
          <span style={{ color: "var(--color-pink)" }}>{item}</span>
        </div>
      ))}
    </div>
  );
}
