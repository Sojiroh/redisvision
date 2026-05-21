type DataPoint = Record<string, number>;

type Props = {
  data: DataPoint[];
  dataKey: string;
  color: string;
  label: string;
  unit?: string;
  height?: number;
};

export function MetricChart({ data, dataKey, color, label, unit = "", height = 100 }: Props) {
  const values = data.map(d => d[dataKey] ?? 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const latest = values[values.length - 1] ?? 0;
  const range = max - min || 1;
  const W = 600;
  const H = height;

  const points = values.map((v, i) =>
    `${(i / Math.max(values.length - 1, 1)) * W},${H - ((v - min) / range) * (H - 20) - 10}`
  ).join(" ");
  const areaPoints = `0,${H} ${points} ${W},${H}`;

  const displayValue = Number.isInteger(latest)
    ? latest.toLocaleString()
    : latest.toFixed(1);

  return (
    <div style={{
      background: "var(--color-bg-secondary)", borderRadius: 8, padding: "16px 20px",
      border: "1px solid var(--color-border-strong)",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ color: "var(--color-text-secondary)", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>
          {label}
        </span>
        <span style={{ color, fontSize: 18, fontWeight: 700 }}>
          {displayValue}{unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: "block" }}>
        <defs>
          <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline points={areaPoints} fill={`url(#grad-${dataKey})`} stroke="none" />
        <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
