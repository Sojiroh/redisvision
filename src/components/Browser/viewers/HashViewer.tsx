type Props = { fields: [string, string][] };

export function HashViewer({ fields }: Props) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ borderBottom: "1px solid var(--color-border-strong)" }}>
          <th style={{ textAlign: "left", padding: "8px 12px", color: "var(--color-text-muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Field</th>
          <th style={{ textAlign: "left", padding: "8px 12px", color: "var(--color-text-muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Value</th>
        </tr>
      </thead>
      <tbody>
        {fields.map(([field, value], i) => (
          <tr key={i} style={{ borderBottom: "1px solid var(--color-bg-secondary)" }}>
            <td style={{ padding: "10px 12px", color: "var(--color-info)", fontWeight: 600 }}>{field}</td>
            <td style={{ padding: "10px 12px", color: "var(--color-text-primary)" }}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
