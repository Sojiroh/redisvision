type Props = { json: string };

export function JsonViewer({ json }: Props) {
  let formatted = json;
  try {
    formatted = JSON.stringify(JSON.parse(json), null, 2);
  } catch {
    // not valid JSON, show raw
  }

  return (
    <div style={{ background: "var(--color-bg-secondary)", borderRadius: 8, padding: 16, border: "1px solid var(--color-border-strong)" }}>
      <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>JSON Document</div>
      <pre style={{ margin: 0, color: "var(--color-teal)", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
        {formatted}
      </pre>
    </div>
  );
}
