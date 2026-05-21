import { useConnectionStore } from "../../stores/connectionStore";
import { selectDb } from "../../lib/tauri";

const DBS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

type Props = {
  theme: "dark" | "light";
  onThemeToggle: () => void;
};

export function TopBar({ theme, onThemeToggle }: Props) {
  const { connections, activeId } = useConnectionStore();
  const active = activeId ? connections[activeId] : null;

  const handleDbChange = async (db: number) => {
    if (!activeId) return;
    try {
      await selectDb(activeId, db);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div style={{
      height: 44, background: "var(--color-bg-primary)", borderBottom: "1px solid var(--color-border)",
      display: "flex", alignItems: "center", padding: "0 16px", gap: 12, flexShrink: 0, zIndex: 10,
    }}>
      {/* Logo */}
      <span style={{
        fontSize: 15, fontWeight: 800, letterSpacing: 0,
        background: "linear-gradient(135deg, var(--color-accent), var(--color-danger))",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        fontFamily: "var(--font-mono)",
      }}>
        RedisVision
      </span>

      <div style={{ flex: 1 }} />

      {active ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Status dot */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{
              width: 7, height: 7, borderRadius: "50%",
              background: active.connected ? "var(--color-success)" : "var(--color-error)",
              boxShadow: active.connected ? "0 0 6px var(--color-success)" : "0 0 6px var(--color-error)",
            }} />
            <span style={{ color: "var(--color-text-primary)", fontWeight: 700, fontSize: 13 }}>
              {active.config.name}
            </span>
            <span style={{ color: "var(--color-text-muted)", fontSize: 12 }}>
              {active.config.host}:{active.config.port}
            </span>
          </div>

          {/* DB selector */}
          <select
            defaultValue={active.config.db}
            onChange={e => handleDbChange(Number(e.target.value))}
            style={{
              background: "var(--color-bg-tertiary)", border: "1px solid var(--color-border-strong)", borderRadius: 6,
              color: "var(--color-text-secondary)", fontSize: 12, padding: "3px 8px", fontFamily: "inherit",
              cursor: "pointer", outline: "none",
            }}
          >
            {DBS.map(db => (
              <option key={db} value={db}>db{db}</option>
            ))}
          </select>

          {/* Redis version */}
          {active.info && (
            <span style={{ color: "var(--color-text-muted)", fontSize: 11 }}>
              Redis {active.info.redis_version}
            </span>
          )}
        </div>
      ) : (
        <span style={{ color: "var(--color-text-muted)", fontSize: 12 }}>No connection</span>
      )}

      <button
        onClick={onThemeToggle}
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        style={{
          width: 30, height: 30, borderRadius: 8, border: "1px solid var(--color-border-strong)",
          background: "var(--color-bg-tertiary)", color: "var(--color-text-secondary)",
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", padding: 0, flexShrink: 0,
        }}
      >
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>
    </div>
  );
}

function SunIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="4" stroke="currentColor" fill="none" strokeWidth="1.6" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width={15} height={15} viewBox="0 0 24 24">
      <path d="M20.3 14.7A8 8 0 019.3 3.7 8.5 8.5 0 1020.3 14.7z" stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
