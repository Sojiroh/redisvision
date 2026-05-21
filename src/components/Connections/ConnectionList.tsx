import { useEffect, useState } from "react";
import { useConnectionStore } from "../../stores/connectionStore";
import { disconnectRedis, getSavedConfigs, deleteSavedConfig, connectRedis, getServerInfo } from "../../lib/tauri";
import { ConnectionCard } from "./ConnectionCard";
import { ConnectionModal } from "./ConnectionModal";

export function ConnectionList() {
  const { connections, activeId, setActive, removeConnection, addSavedConnection, addConnection } =
    useConnectionStore();
  const [showModal, setShowModal] = useState(false);

  // Restore saved connections on mount
  useEffect(() => {
    getSavedConfigs()
      .then(configs => configs.forEach(c => addSavedConnection(c)))
      .catch(console.error);
  }, []);

  const handleDisconnect = async (id: string) => {
    try { await disconnectRedis(id); } catch (e) { console.error(e); }
    // Mark as disconnected but keep in list
    useConnectionStore.setState(s => ({
      connections: { ...s.connections, [id]: { ...s.connections[id], connected: false, info: undefined } },
      activeId: s.activeId === id ? null : s.activeId,
    }));
  };

  const handleConnect = async (id: string) => {
    const entry = connections[id];
    if (!entry) return;
    try {
      const newId = await connectRedis(entry.config);
      const info = await getServerInfo(newId);
      addConnection({ ...entry.config, id: newId }, info);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    try { await deleteSavedConfig(id); } catch (e) { console.error(e); }
    removeConnection(id);
  };

  const list = Object.values(connections);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{
        padding: "12px 20px", borderBottom: "1px solid var(--color-border)",
        display: "flex", alignItems: "center", gap: 12,
      }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--color-text-primary)", flex: 1 }}>Connections</span>
        <button
          onClick={() => setShowModal(true)}
          style={{
            padding: "6px 14px", borderRadius: 8, border: "none",
            background: "var(--color-accent)", color: "var(--color-accent-contrast)", cursor: "pointer",
            fontFamily: "inherit", fontSize: 12, fontWeight: 700,
            display: "inline-flex", alignItems: "center", gap: 6,
          }}
        >
          <svg width={12} height={12} viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          New Connection
        </button>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
        {list.length === 0 ? (
          <div style={{
            flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
            flexDirection: "column", gap: 16, color: "var(--color-text-muted)",
          }}>
            <svg width={48} height={48} viewBox="0 0 24 24">
              <rect x="3" y="3" width="18" height="6" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
              <rect x="3" y="15" width="18" height="6" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
              <circle cx="7" cy="6" r="1" fill="currentColor" />
              <circle cx="7" cy="18" r="1" fill="currentColor" />
            </svg>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <span style={{ fontSize: 14, color: "var(--color-text-secondary)", fontWeight: 700 }}>No connections yet</span>
              <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Add a Redis endpoint to begin.</span>
            </div>
            <button
              onClick={() => setShowModal(true)}
              style={{
                padding: "8px 20px", borderRadius: 8, border: "none",
                background: "var(--color-accent)", color: "var(--color-accent-contrast)", cursor: "pointer",
                fontFamily: "inherit", fontSize: 13, fontWeight: 700,
              }}
            >
              Add Connection
            </button>
          </div>
        ) : (
          list.map(({ config, info, connected }) => (
            <ConnectionCard
              key={config.id}
              config={config}
              info={info}
              connected={connected}
              active={activeId === config.id}
              onSelect={() => setActive(config.id)}
              onConnect={() => handleConnect(config.id)}
              onDisconnect={() => handleDisconnect(config.id)}
              onDelete={() => handleDelete(config.id)}
            />
          ))
        )}
      </div>

      {showModal && <ConnectionModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
