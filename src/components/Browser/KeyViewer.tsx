import { useEffect } from "react";
import { useBrowserStore } from "../../stores/browserStore";
import { useConnectionStore } from "../../stores/connectionStore";
import { getKeyValue, deleteKeys } from "../../lib/tauri";
import { fmtBytes, fmtTTL, TYPE_COLORS } from "../../lib/formatters";
import { StringViewer } from "./viewers/StringViewer";
import { HashViewer } from "./viewers/HashViewer";
import { ListViewer } from "./viewers/ListViewer";
import { SetViewer } from "./viewers/SetViewer";
import { ZSetViewer } from "./viewers/ZSetViewer";
import { StreamViewer } from "./viewers/StreamViewer";
import { JsonViewer } from "./viewers/JsonViewer";

function IconKey() {
  return (
    <svg width={48} height={48} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d="M15.5 2.5a4.5 4.5 0 00-4 6.5L3 17.5V21h3.5l.5-.5v-2h2v-2h2l1.5-1.5a4.5 4.5 0 002.5-12.5z" stroke="currentColor" fill="none" strokeWidth="1.5" />
      <circle cx="16.5" cy="7.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function KeyViewer() {
  const { selectedKey, selectedValue, loadingValue, setSelectedValue, setLoadingValue, removeKey } =
    useBrowserStore();
  const { activeId } = useConnectionStore();

  useEffect(() => {
    if (!selectedKey || !activeId) return;
    setLoadingValue(true);
    getKeyValue(activeId, selectedKey.key)
      .then(setSelectedValue)
      .catch(console.error)
      .finally(() => setLoadingValue(false));
  }, [selectedKey?.key, activeId]);

  if (!selectedKey) {
    return (
      <div style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        flexDirection: "column", gap: 12, color: "var(--color-text-muted)",
      }}>
        <IconKey />
        <span style={{ fontSize: 14 }}>Select a key to inspect</span>
      </div>
    );
  }

  const typeColor = TYPE_COLORS[selectedKey.key_type] ?? "var(--color-text-muted)";

  const handleDelete = async () => {
    if (!activeId) return;
    if (!confirm(`Delete key "${selectedKey.key}"?`)) return;
    try {
      await deleteKeys(activeId, [selectedKey.key]);
      removeKey(selectedKey.key);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedKey.key);
  };

  const renderValue = () => {
    if (loadingValue) {
      return <div style={{ padding: 20, color: "var(--color-text-muted)" }}>Loading…</div>;
    }
    if (!selectedValue) return null;

    switch (selectedValue.type) {
      case "String": return <StringViewer value={selectedValue.data} />;
      case "Hash": return <HashViewer fields={selectedValue.data} />;
      case "List": return <ListViewer items={selectedValue.data} />;
      case "Set": return <SetViewer members={selectedValue.data} />;
      case "ZSet": return <ZSetViewer members={selectedValue.data} />;
      case "Stream": return <StreamViewer entries={selectedValue.data} />;
      case "Json": return <JsonViewer json={selectedValue.data} />;
      default: return <div style={{ color: "var(--color-text-muted)", padding: 20 }}>Unsupported type</div>;
    }
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{
        padding: "12px 20px", borderBottom: "1px solid var(--color-border)",
        display: "flex", alignItems: "center", gap: 12, flexShrink: 0,
      }}>
        <span style={{
          fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8,
          padding: "2px 6px", borderRadius: 4, color: typeColor,
          background: `${typeColor}18`, flexShrink: 0,
        }}>
          {selectedKey.key_type}
        </span>
        <span style={{
          fontWeight: 700, fontSize: 14, color: "var(--color-text-primary)", flex: 1,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
          {selectedKey.key}
        </span>

        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--color-text-secondary)" }}>
          TTL: {fmtTTL(selectedKey.ttl)}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--color-text-secondary)", marginLeft: 8 }}>
          {fmtBytes(selectedKey.size)}
        </span>

        <button onClick={handleDelete} title="Delete" style={btnStyle("danger")}>
          <TrashIcon />
        </button>
        <button onClick={handleCopy} title="Copy key name" style={btnStyle()}>
          <CopyIcon />
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: 20 }}>
        {renderValue()}
      </div>
    </div>
  );
}

function btnStyle(variant?: "danger"): React.CSSProperties {
  const base: React.CSSProperties = {
    padding: "6px 10px", borderRadius: 8, fontSize: 12,
    cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 6,
    transition: "all .15s",
  };
  if (variant === "danger") {
    return { ...base, background: "var(--color-danger-soft)", color: "var(--color-danger)", border: "1px solid var(--color-danger-border)" };
  }
  return { ...base, background: "var(--color-bg-tertiary)", color: "var(--color-text-secondary)", border: "1px solid var(--color-border-strong)" };
}

function TrashIcon() {
  return (
    <svg width={13} height={13} viewBox="0 0 24 24">
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
        stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width={13} height={13} viewBox="0 0 24 24">
      <rect x="8" y="8" width="12" height="12" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
      <path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" stroke="currentColor" fill="none" strokeWidth="1.5" />
    </svg>
  );
}
