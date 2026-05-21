import type { ConnectionConfig } from "../../lib/tauri";

type Props = {
  config: ConnectionConfig;
  info?: { redis_version: string; used_memory_human: string };
  connected: boolean;
  active: boolean;
  onSelect: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onDelete: () => void;
};

export function ConnectionCard({ config, info, connected, active, onSelect, onConnect, onDisconnect, onDelete }: Props) {
  return (
    <div
      onClick={onSelect}
      style={{
        padding: "14px 18px", borderRadius: 8, cursor: "pointer",
        background: active ? "var(--color-hover)" : "var(--color-bg-secondary)",
        border: active ? "1px solid var(--color-accent)" : "1px solid var(--color-border-strong)",
        transition: "all .15s",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={{
          width: 8, height: 8, borderRadius: "50%",
          background: connected ? "var(--color-success)" : "var(--color-text-muted)",
          boxShadow: connected ? "0 0 6px var(--color-success)" : "none",
          flexShrink: 0,
        }} />
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--color-text-primary)", flex: 1 }}>{config.name}</span>

        <div style={{ display: "flex", gap: 6 }} onClick={e => e.stopPropagation()}>
          {connected ? (
            <button onClick={onDisconnect} style={btn("var(--color-danger)")}>Disconnect</button>
          ) : (
            <button onClick={onConnect} style={btn("var(--color-success)")}>Connect</button>
          )}
          <button onClick={onDelete} style={btn("var(--color-text-muted)")} title="Remove">×</button>
        </div>
      </div>

      <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
        {config.host}:{config.port} · db{config.db}
        {config.username && <span style={{ color: "var(--color-text-muted)" }}> · {config.username}</span>}
      </div>
      {info && (
        <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginTop: 4 }}>
          Redis {info.redis_version} · {info.used_memory_human}
        </div>
      )}
      {!connected && (
        <div style={{ fontSize: 11, color: "var(--color-text-muted)", marginTop: 4 }}>Disconnected</div>
      )}
    </div>
  );
}

function btn(color: string): React.CSSProperties {
  return {
    background: "transparent", border: `1px solid color-mix(in srgb, ${color} 32%, transparent)`,
    borderRadius: 6, color, fontSize: 11, padding: "2px 8px",
    cursor: "pointer", fontFamily: "inherit",
  };
}
