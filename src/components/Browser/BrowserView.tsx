import { useEffect, useCallback, useRef, useState, useMemo } from "react";
import { useBrowserStore } from "../../stores/browserStore";
import { useConnectionStore } from "../../stores/connectionStore";
import { scanKeys } from "../../lib/tauri";
import { TYPE_COLORS, KEY_TYPES, fmtTTL } from "../../lib/formatters";
import { buildTree } from "../../lib/keyTree";
import { KeyViewer } from "./KeyViewer";
import { KeyTree } from "./KeyTree";
import type { KeyInfo } from "../../lib/tauri";

export function BrowserView() {
  const {
    keys, cursor, hasMore, selectedKey, search, typeFilter, loading,
    setKeys, appendKeys, selectKey, setSearch, setTypeFilter, setLoading,
  } = useBrowserStore();
  const { activeId } = useConnectionStore();
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<"flat" | "tree">("tree");

  const loadKeys = useCallback(async (reset = true) => {
    if (!activeId) return;
    setLoading(true);
    try {
      const result = await scanKeys({
        connectionId: activeId,
        pattern: search ? `*${search}*` : "*",
        count: 100,
        cursor: reset ? 0 : cursor,
        typeFilter: typeFilter !== "all" ? typeFilter : undefined,
      });
      if (reset) {
        setKeys(result.keys, result.cursor, result.cursor !== 0);
      } else {
        appendKeys(result.keys, result.cursor, result.cursor !== 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [activeId, search, typeFilter, cursor]);

  useEffect(() => {
    if (activeId) loadKeys(true);
  }, [activeId, typeFilter]);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      if (activeId) loadKeys(true);
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [search, activeId]);

  const treeNodes = useMemo(() => buildTree(keys), [keys]);

  if (!activeId) {
    return (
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
        <span style={{ fontSize: 14, color: "var(--color-text-secondary)", fontWeight: 700 }}>Connect to a Redis server</span>
        <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Keys will appear here.</span>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
      {/* Key list panel */}
      <div style={{
        width: "clamp(260px, 30vw, 320px)", background: "var(--color-bg-secondary)", borderRight: "1px solid var(--color-border)",
        display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        {/* Search + view toggle + refresh */}
        <div style={{
          padding: "12px 16px", borderBottom: "1px solid var(--color-border)",
          display: "flex", alignItems: "center", gap: 8, overflow: "hidden",
        }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search keys..."
            style={{
              flex: "1 1 auto", minWidth: 0,
              background: "var(--color-bg-tertiary)", border: "1px solid var(--color-border-strong)", borderRadius: 8,
              padding: "7px 12px", color: "var(--color-text-primary)", fontSize: 12, outline: "none",
              fontFamily: "inherit",
            }}
          />

          {/* Flat list toggle */}
          <button
            onClick={() => setViewMode("flat")}
            title="List view"
            style={{
              background: viewMode === "flat" ? "var(--color-hover)" : "var(--color-bg-tertiary)",
              border: `1px solid ${viewMode === "flat" ? "var(--color-accent)" : "var(--color-border-strong)"}`,
              borderRadius: 8, color: viewMode === "flat" ? "var(--color-accent)" : "var(--color-text-muted)",
              width: 40, height: 40, padding: 0, flex: "0 0 40px",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <svg width={14} height={14} viewBox="0 0 24 24">
              <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          {/* Tree view toggle */}
          <button
            onClick={() => setViewMode("tree")}
            title="Tree view"
            style={{
              background: viewMode === "tree" ? "var(--color-hover)" : "var(--color-bg-tertiary)",
              border: `1px solid ${viewMode === "tree" ? "var(--color-accent)" : "var(--color-border-strong)"}`,
              borderRadius: 8, color: viewMode === "tree" ? "var(--color-accent)" : "var(--color-text-muted)",
              width: 40, height: 40, padding: 0, flex: "0 0 40px",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <svg width={14} height={14} viewBox="0 0 24 24">
              <path d="M3 6h6M3 12h10M3 18h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="11" cy="6" r="1.5" fill="currentColor" />
              <circle cx="15" cy="12" r="1.5" fill="currentColor" />
              <circle cx="19" cy="18" r="1.5" fill="currentColor" />
            </svg>
          </button>

          {/* Refresh */}
          <button
            onClick={() => loadKeys(true)}
            disabled={loading}
            title="Refresh"
            style={{
              background: "var(--color-bg-tertiary)", border: "1px solid var(--color-border-strong)", borderRadius: 8,
              color: "var(--color-text-secondary)",
              width: 40, height: 40, padding: 0, flex: "0 0 40px",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <svg width={14} height={14} viewBox="0 0 24 24">
              <path d="M3 12a9 9 0 019-9 9 9 0 016.7 3M21 12a9 9 0 01-9 9 9 9 0 01-6.7-3" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M15 3h6v6M9 21H3v-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Type filter */}
        <div style={{
          padding: "8px 16px", display: "flex", gap: 4, flexWrap: "wrap",
          borderBottom: "1px solid var(--color-border)",
        }}>
          {["all", ...KEY_TYPES].map(t => {
            const active = typeFilter === t;
            const color = t === "all" ? "var(--color-accent)" : TYPE_COLORS[t];
            return (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                style={{
                  padding: "3px 8px", borderRadius: 6, border: "none", cursor: "pointer",
                  fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5,
                  fontFamily: "inherit",
                  background: active ? color : "var(--color-bg-tertiary)",
                  color: active ? (t === "all" ? "var(--color-accent-contrast)" : "var(--color-key-type-contrast)") : "var(--color-text-muted)",
                  transition: "all .15s",
                }}
              >
                {t}
              </button>
            );
          })}
        </div>

        {/* Count row — tree shows group count */}
        <div style={{
          padding: "6px 16px", fontSize: 11, color: "var(--color-text-muted)",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          {loading ? "Loading…" : (
            viewMode === "tree"
              ? `${treeNodes.length} groups · ${keys.length} keys`
              : `${keys.length} keys`
          )}
        </div>

        {/* Content */}
        {viewMode === "flat" ? (
          <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
            {keys.map(k => (
              <KeyRow
                key={k.key}
                k={k}
                selected={selectedKey?.key === k.key}
                onClick={() => selectKey(k)}
              />
            ))}
            {hasMore && (
              <button
                onClick={() => loadKeys(false)}
                style={{
                  width: "100%", padding: "10px 16px", background: "transparent",
                  border: "none", borderTop: "1px solid var(--color-border)", color: "var(--color-text-muted)",
                  fontSize: 11, cursor: "pointer", fontFamily: "inherit",
                }}
              >
                Load more…
              </button>
            )}
          </div>
        ) : (
          <KeyTree
            nodes={treeNodes}
            totalKeys={keys.length}
            selectedKey={selectedKey}
            onSelectKey={selectKey}
          />
        )}
      </div>

      {/* Key viewer */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <KeyViewer />
      </div>
    </div>
  );
}

function KeyRow({ k, selected, onClick }: { k: KeyInfo; selected: boolean; onClick: () => void }) {
  const typeColor = TYPE_COLORS[k.key_type] ?? "var(--color-text-muted)";
  return (
    <div
      onClick={onClick}
      style={{
        padding: "8px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10,
        background: selected ? "var(--color-hover)" : "transparent",
        borderLeft: selected ? "2px solid var(--color-accent)" : "2px solid transparent",
        transition: "all .1s",
      }}
    >
      <span style={{
        fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8,
        padding: "2px 6px", borderRadius: 4, color: typeColor,
        background: `${typeColor}18`, flexShrink: 0,
      }}>
        {k.key_type.substring(0, 3)}
      </span>
      <span style={{
        flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        color: selected ? "var(--color-text-primary)" : "var(--color-text-secondary)", fontSize: 12,
      }}>
        {k.key}
      </span>
      {k.ttl > 0 && (
        <span style={{ fontSize: 10, color: "var(--color-text-muted)", flexShrink: 0 }}>
          {fmtTTL(k.ttl)}
        </span>
      )}
    </div>
  );
}
