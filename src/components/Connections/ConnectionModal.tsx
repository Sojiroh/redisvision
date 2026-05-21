import { useState } from "react";
import { testConnection, connectRedis } from "../../lib/tauri";
import { useConnectionStore } from "../../stores/connectionStore";
import type { ConnectionConfig } from "../../lib/tauri";

type Props = {
  onClose: () => void;
};

const DEFAULTS: Omit<ConnectionConfig, "id"> = {
  name: "Local Redis",
  host: "127.0.0.1",
  port: 6379,
  username: "",
  password: "",
  db: 0,
  tls: false,
};

export function ConnectionModal({ onClose }: Props) {
  const [form, setForm] = useState(DEFAULTS);
  const [status, setStatus] = useState<"idle" | "testing" | "connecting" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");
  const { addConnection } = useConnectionStore();

  const set = (k: keyof typeof DEFAULTS, v: unknown) =>
    setForm(f => ({ ...f, [k]: v }));

  const handleTest = async () => {
    setStatus("testing");
    setMsg("");
    try {
      const info = await testConnection({ id: "", ...form });
      setStatus("ok");
      setMsg(`Redis ${info.redis_version} — ${info.used_memory_human} used`);
    } catch (e) {
      setStatus("error");
      setMsg(String(e));
    }
  };

  const handleConnect = async () => {
    setStatus("connecting");
    setMsg("");
    try {
      const id = await connectRedis({ id: "", ...form });
      const info = await (await import("../../lib/tauri")).getServerInfo(id);
      addConnection({ id, ...form }, info);
      onClose();
    } catch (e) {
      setStatus("error");
      setMsg(String(e));
    }
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "var(--color-overlay)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
      padding: 16,
    }}>
      <div style={{
        background: "var(--color-bg-secondary)", border: "1px solid var(--color-border-strong)", borderRadius: 8,
        padding: 28, width: "min(440px, 100%)", maxHeight: "calc(100vh - 32px)", overflowY: "auto",
        display: "flex", flexDirection: "column", gap: 16, boxShadow: "var(--shadow-panel)",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontWeight: 800, fontSize: 16, color: "var(--color-text-primary)" }}>New Connection</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--color-text-muted)", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>

        {/* Fields */}
        {([
          { label: "Name", key: "name", type: "text" },
          { label: "Host", key: "host", type: "text" },
          { label: "Port", key: "port", type: "number" },
          { label: "Username", key: "username", type: "text" },
          { label: "Password", key: "password", type: "password" },
          { label: "Database", key: "db", type: "number" },
        ] as { label: string; key: keyof typeof DEFAULTS; type: string }[]).map(({ label, key, type }) => (
          <div key={key} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 11, color: "var(--color-text-secondary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>
              {label}
            </label>
            <input
              type={type}
              value={form[key] as string | number}
              onChange={e => set(key, type === "number" ? Number(e.target.value) : e.target.value)}
              style={{
                background: "var(--color-bg-tertiary)", border: "1px solid var(--color-border-strong)", borderRadius: 8,
                padding: "8px 12px", color: "var(--color-text-primary)", fontSize: 13,
                fontFamily: "inherit", outline: "none",
              }}
            />
          </div>
        ))}

        {/* Status message */}
        {msg && (
          <div style={{
            padding: "8px 12px", borderRadius: 8, fontSize: 12,
            color: status === "ok" ? "var(--color-success-bright)" : "var(--color-danger)",
            background: status === "ok" ? "var(--color-success-surface)" : "var(--color-danger-surface)",
            border: `1px solid ${status === "ok" ? "var(--color-success-border)" : "var(--color-danger-border)"}`,
          }}>
            {msg}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            onClick={handleTest}
            disabled={status === "testing"}
            style={{
              padding: "8px 16px", borderRadius: 8, border: "1px solid var(--color-border-strong)",
              background: "var(--color-bg-tertiary)", color: "var(--color-text-secondary)", cursor: "pointer",
              fontFamily: "inherit", fontSize: 13, fontWeight: 600,
            }}
          >
            {status === "testing" ? "Testing…" : "Test"}
          </button>
          <button
            onClick={handleConnect}
            disabled={status === "connecting"}
            style={{
              padding: "8px 16px", borderRadius: 8, border: "none",
              background: "var(--color-accent)", color: "var(--color-accent-contrast)", cursor: "pointer",
              fontFamily: "inherit", fontSize: 13, fontWeight: 700,
            }}
          >
            {status === "connecting" ? "Connecting…" : "Connect"}
          </button>
        </div>
      </div>
    </div>
  );
}
