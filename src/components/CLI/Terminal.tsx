import { useEffect, useRef, useState } from "react";
import { useCliStore } from "../../stores/cliStore";
import { useConnectionStore } from "../../stores/connectionStore";
import { executeCommand } from "../../lib/tauri";

export function Terminal() {
  const { history, cmdHistory, addEntry, addCmd, clear } = useCliStore();
  const { connections, activeId } = useConnectionStore();
  const [input, setInput] = useState("");
  const [cmdIdx, setCmdIdx] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const active = activeId ? connections[activeId] : null;
  const prompt = active
    ? `${active.config.host}:${active.config.port}[${active.config.db}]>`
    : "not connected>";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const runCommand = async () => {
    const cmd = input.trim();
    if (!cmd) return;

    addCmd(cmd);
    setCmdIdx(-1);
    setInput("");
    addEntry({ type: "cmd", text: cmd });

    if (cmd.toUpperCase() === "CLEAR") {
      clear();
      return;
    }

    if (!activeId) {
      addEntry({ type: "error", text: "(error) Not connected to any Redis server." });
      return;
    }

    try {
      const result = await executeCommand(activeId, cmd);
      // Classify response for color coding
      const type = classifyResult(result);
      addEntry({ type, text: result });
    } catch (e) {
      addEntry({ type: "error", text: `(error) ${e}` });
    }
  };

  function classifyResult(r: string): "ok" | "error" | "int" | "nil" | "bulk" | "array" {
    if (r === "OK" || r === "PONG") return "ok";
    if (r.startsWith("(error)")) return "error";
    if (r.startsWith("(integer)")) return "int";
    if (r === "(nil)") return "nil";
    if (r.startsWith("1)") || r.startsWith("(empty")) return "array";
    return "bulk";
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { runCommand(); return; }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!cmdHistory.length) return;
      const newIdx = cmdIdx === -1 ? cmdHistory.length - 1 : Math.max(0, cmdIdx - 1);
      setCmdIdx(newIdx);
      setInput(cmdHistory[newIdx]);
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cmdIdx === -1) return;
      const newIdx = cmdIdx + 1;
      if (newIdx >= cmdHistory.length) { setCmdIdx(-1); setInput(""); }
      else { setCmdIdx(newIdx); setInput(cmdHistory[newIdx]); }
    }
  };

  const entryColor = (type: string) => {
    switch (type) {
      case "ok": return "var(--color-success)";
      case "error": return "var(--color-danger)";
      case "int": return "var(--color-purple)";
      case "nil": return "var(--color-text-muted)";
      case "array": return "var(--color-info)";
      case "system": return "var(--color-text-muted)";
      default: return "var(--color-text-primary)";
    }
  };

  return (
    <div
      style={{ flex: 1, background: "var(--color-bg-primary)", display: "flex", flexDirection: "column", fontFamily: "var(--font-mono)" }}
      onClick={() => inputRef.current?.focus()}
    >
      {/* Header */}
      <div style={{
        padding: "8px 20px", borderBottom: "1px solid var(--color-border)", fontSize: 11,
        color: "var(--color-text-muted)", display: "flex", alignItems: "center", gap: 8,
      }}>
        <span>CLI</span>
        {active && (
          <>
            <span style={{ color: "var(--color-border-strong)" }}>·</span>
            <span style={{ color: "var(--color-success)" }}>{active.config.name}</span>
          </>
        )}
        <div style={{ flex: 1 }} />
        <button
          onClick={e => { e.stopPropagation(); clear(); }}
          style={{
            background: "transparent", border: "none", color: "var(--color-text-muted)",
            cursor: "pointer", fontSize: 11, fontFamily: "inherit",
          }}
        >
          clear
        </button>
      </div>

      {/* Output */}
      <div style={{
        flex: 1, overflowY: "auto", padding: 20,
        display: "flex", flexDirection: "column", gap: 2,
      }}>
        {history.map((entry, i) => (
          <div key={i} style={{ lineHeight: 1.7 }}>
            {entry.type === "cmd" ? (
              <span>
                <span style={{ color: "var(--color-accent)" }}>{prompt} </span>
                <span style={{ color: "var(--color-text-primary)" }}>{entry.text}</span>
              </span>
            ) : (
              <pre style={{
                margin: 0, fontFamily: "inherit", fontSize: 13,
                color: entryColor(entry.type),
                whiteSpace: "pre-wrap", wordBreak: "break-word",
                fontStyle: entry.type === "system" ? "italic" : "normal",
              }}>
                {entry.text}
              </pre>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div style={{
        display: "flex", alignItems: "center", padding: "12px 20px",
        borderTop: "1px solid var(--color-border)", gap: 8,
      }}>
        <span style={{ color: "var(--color-accent)", fontWeight: 700, flexShrink: 0 }}>{prompt}</span>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter Redis command…"
          autoFocus
          style={{
            flex: 1, background: "transparent", border: "none",
            color: "var(--color-text-primary)", fontSize: 13, fontFamily: "inherit", outline: "none",
          }}
        />
      </div>
    </div>
  );
}
