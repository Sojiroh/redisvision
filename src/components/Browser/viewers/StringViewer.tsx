type Props = { value: string };

export function StringViewer({ value }: Props) {
  return (
    <div style={{ background: "var(--color-bg-secondary)", borderRadius: 8, padding: 16, border: "1px solid var(--color-border-strong)" }}>
      <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Value</div>
      <pre style={{ margin: 0, color: "var(--color-success-bright)", whiteSpace: "pre-wrap", wordBreak: "break-all", lineHeight: 1.6 }}>
        {value}
      </pre>
    </div>
  );
}
