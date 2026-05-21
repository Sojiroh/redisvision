type Props = { members: [string, number][] };

export function ZSetViewer({ members }: Props) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr style={{ borderBottom: "1px solid var(--color-border-strong)" }}>
          <th style={{ textAlign: "left", padding: "8px 12px", color: "var(--color-text-muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>#</th>
          <th style={{ textAlign: "left", padding: "8px 12px", color: "var(--color-text-muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Member</th>
          <th style={{ textAlign: "right", padding: "8px 12px", color: "var(--color-text-muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Score</th>
        </tr>
      </thead>
      <tbody>
        {members.map(([member, score], i) => (
          <tr key={i} style={{ borderBottom: "1px solid var(--color-bg-secondary)" }}>
            <td style={{ padding: "10px 12px", color: "var(--color-text-muted)" }}>{i + 1}</td>
            <td style={{ padding: "10px 12px", color: "var(--color-purple)", fontWeight: 600 }}>{member}</td>
            <td style={{ padding: "10px 12px", color: "var(--color-text-primary)", textAlign: "right", fontWeight: 700 }}>
              {Number.isInteger(score) ? score.toLocaleString() : score.toFixed(6)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
