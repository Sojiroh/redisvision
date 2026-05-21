type Props = { members: string[] };

export function SetViewer({ members }: Props) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {members.map((m, i) => (
        <span
          key={i}
          style={{
            padding: "6px 14px", background: "var(--color-token-bg)", borderRadius: 8,
            color: "var(--color-warning-bright)", fontSize: 12, fontWeight: 600,
          }}
        >
          {m}
        </span>
      ))}
    </div>
  );
}
