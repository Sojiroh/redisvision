import { useState, useEffect, useCallback, useRef, useMemo } from "react";

// ─── Mock Data ───────────────────────────────────────────────────────────
const MOCK_CONNECTIONS = [
  { id: 1, name: "Local Dev", host: "127.0.0.1", port: 6379, db: 0, status: "connected", version: "7.2.4", memory: "12.4 MB", keys: 1847, uptime: "14d 7h 23m" },
  { id: 2, name: "Staging", host: "staging.redis.internal", port: 6379, db: 0, status: "connected", version: "7.0.12", memory: "256 MB", keys: 24531, uptime: "45d 2h 11m" },
  { id: 3, name: "Production", host: "prod-redis-01.internal", port: 6380, db: 0, status: "disconnected", version: "—", memory: "—", keys: 0, uptime: "—" },
];

const KEY_TYPES = ["string", "hash", "list", "set", "zset", "stream", "json"];
const TYPE_COLORS = {
  string: "#4ade80", hash: "#60a5fa", list: "#f472b6",
  set: "#fbbf24", zset: "#a78bfa", stream: "#f97316", json: "#2dd4bf",
};

function generateMockKeys(count = 200) {
  const prefixes = ["user:", "session:", "cache:", "queue:", "config:", "rate_limit:", "analytics:", "cart:", "product:", "order:"];
  const keys = [];
  for (let i = 0; i < count; i++) {
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const type = KEY_TYPES[Math.floor(Math.random() * KEY_TYPES.length)];
    const ttl = Math.random() > 0.4 ? Math.floor(Math.random() * 86400) : -1;
    const size = Math.floor(Math.random() * 5000) + 20;
    keys.push({
      key: `${prefix}${Math.random().toString(36).substr(2, 8)}`,
      type, ttl, size,
      lastAccessed: Date.now() - Math.floor(Math.random() * 86400000),
    });
  }
  return keys.sort((a, b) => a.key.localeCompare(b.key));
}

function generateKeyValue(type) {
  switch (type) {
    case "string": return { value: `"Hello World — cached at ${new Date().toISOString()}"` };
    case "hash": return {
      fields: [
        { field: "name", value: "Jorge Soto" }, { field: "email", value: "jorge@example.com" },
        { field: "role", value: "developer" }, { field: "lang", value: "es" },
        { field: "plan", value: "pro" }, { field: "created_at", value: "2024-01-15T10:30:00Z" },
      ]
    };
    case "list": return { items: ["task:compile", "task:test", "task:deploy", "task:notify", "task:cleanup"] };
    case "set": return { members: ["node-01", "node-02", "node-03", "node-04", "node-05"] };
    case "zset": return {
      members: [
        { member: "player:alpha", score: 9850 }, { member: "player:bravo", score: 8720 },
        { member: "player:charlie", score: 7600 }, { member: "player:delta", score: 6100 },
        { member: "player:echo", score: 4300 },
      ]
    };
    case "stream": return {
      entries: [
        { id: "1709832000000-0", fields: { event: "login", user: "u:1001" } },
        { id: "1709832060000-0", fields: { event: "page_view", path: "/dashboard" } },
        { id: "1709832120000-0", fields: { event: "click", target: "btn:export" } },
      ]
    };
    case "json": return {
      json: JSON.stringify({ name: "RedisVision", version: "1.0.0", features: ["browser", "cli", "monitor"], config: { theme: "dark", lang: "es" } }, null, 2)
    };
    default: return { value: "unknown" };
  }
}

function generateMetrics(points = 60) {
  const now = Date.now();
  return Array.from({ length: points }, (_, i) => ({
    t: now - (points - i) * 1000,
    ops: Math.floor(800 + Math.random() * 600 + Math.sin(i / 5) * 200),
    mem: 12 + Math.random() * 3 + i * 0.02,
    connections: Math.floor(14 + Math.random() * 8),
    hitRate: 85 + Math.random() * 12,
  }));
}

// ─── Icons (inline SVG) ─────────────────────────────────────────────────
const Icon = ({ name, size = 16, color = "currentColor" }) => {
  const icons = {
    database: <path d="M4 6c0-1.1 3.6-2 8-2s8 .9 8 2v12c0 1.1-3.6 2-8 2s-8-.9-8-2V6z" stroke={color} fill="none" strokeWidth="1.5"/>,
    search: <><circle cx="11" cy="11" r="7" stroke={color} fill="none" strokeWidth="1.5"/><path d="M16 16l5 5" stroke={color} strokeWidth="1.5" strokeLinecap="round"/></>,
    terminal: <><rect x="3" y="4" width="18" height="16" rx="2" stroke={color} fill="none" strokeWidth="1.5"/><path d="M7 12l3-3-3-3M13 16h4" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></>,
    chart: <><rect x="3" y="3" width="18" height="18" rx="2" stroke={color} fill="none" strokeWidth="1.5"/><path d="M7 17V13M12 17V9M17 17V7" stroke={color} strokeWidth="2" strokeLinecap="round"/></>,
    key: <><path d="M15.5 2.5a4.5 4.5 0 00-4 6.5L3 17.5V21h3.5l.5-.5v-2h2v-2h2l1.5-1.5a4.5 4.5 0 002.5-12.5z" stroke={color} fill="none" strokeWidth="1.5"/><circle cx="16.5" cy="7.5" r="1.5" fill={color}/></>,
    refresh: <><path d="M3 12a9 9 0 019-9 9 9 0 016.7 3M21 12a9 9 0 01-9 9 9 9 0 01-6.7-3" stroke={color} fill="none" strokeWidth="1.5" strokeLinecap="round"/><path d="M15 3h6v6M9 21H3v-6" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3" stroke={color} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></>,
    plus: <><path d="M12 5v14M5 12h14" stroke={color} strokeWidth="1.5" strokeLinecap="round"/></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" stroke={color} fill="none" strokeWidth="1.5"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" stroke={color} fill="none" strokeWidth="1.5"/></>,
    server: <><rect x="3" y="3" width="18" height="6" rx="2" stroke={color} fill="none" strokeWidth="1.5"/><rect x="3" y="15" width="18" height="6" rx="2" stroke={color} fill="none" strokeWidth="1.5"/><circle cx="7" cy="6" r="1" fill={color}/><circle cx="7" cy="18" r="1" fill={color}/></>,
    zap: <><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke={color} fill="none" strokeWidth="1.5" strokeLinejoin="round"/></>,
    clock: <><circle cx="12" cy="12" r="9" stroke={color} fill="none" strokeWidth="1.5"/><path d="M12 7v5l3 3" stroke={color} strokeWidth="1.5" strokeLinecap="round"/></>,
    chevDown: <path d="M6 9l6 6 6-6" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>,
    dot: <circle cx="12" cy="12" r="4" fill={color}/>,
    filter: <><path d="M3 4h18l-7 8v5l-4 2V12L3 4z" stroke={color} fill="none" strokeWidth="1.5" strokeLinejoin="round"/></>,
    x: <path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>,
    edit: <><path d="M17 3l4 4L7 21H3v-4L17 3z" stroke={color} fill="none" strokeWidth="1.5" strokeLinejoin="round"/></>,
    info: <><circle cx="12" cy="12" r="9" stroke={color} fill="none" strokeWidth="1.5"/><path d="M12 16v-4M12 8h.01" stroke={color} strokeWidth="1.5" strokeLinecap="round"/></>,
    settings: <><circle cx="12" cy="12" r="3" stroke={color} fill="none" strokeWidth="1.5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke={color} strokeWidth="1.5" strokeLinecap="round"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>{icons[name]}</svg>;
};

// ─── Sparkline mini chart ────────────────────────────────────────────────
const Sparkline = ({ data, width = 120, height = 32, color = "#4ade80" }) => {
  if (!data?.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) =>
    `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * (height - 4) - 2}`
  ).join(" ");
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={`0,${height} ${points} ${width},${height}`} fill={`${color}15`} stroke="none" />
    </svg>
  );
};

// ─── Mini Chart for Monitor ──────────────────────────────────────────────
const MiniChart = ({ data, dataKey, color, label, unit, height = 100 }) => {
  const values = data.map(d => d[dataKey]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const latest = values[values.length - 1];
  const range = max - min || 1;
  const w = 600;
  const h = height;
  const points = values.map((v, i) =>
    `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * (h - 20) - 10}`
  ).join(" ");
  const areaPoints = `0,${h} ${points} ${w},${h}`;

  return (
    <div style={{ background: "#0d1117", borderRadius: 12, padding: "16px 20px", border: "1px solid #1e2a3a" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ color: "#8b949e", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>{label}</span>
        <span style={{ color, fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
          {typeof latest === "number" ? (Number.isInteger(latest) ? latest.toLocaleString() : latest.toFixed(1)) : latest}{unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: "block" }}>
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
};

// ─── Styles ──────────────────────────────────────────────────────────────
const S = {
  root: {
    fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace",
    background: "#010409", color: "#e6edf3", height: "100vh", width: "100vw",
    display: "flex", flexDirection: "column", overflow: "hidden", fontSize: 13,
    position: "relative",
  },
  topBar: {
    height: 44, background: "#010409", borderBottom: "1px solid #1a2332",
    display: "flex", alignItems: "center", padding: "0 16px", gap: 12, flexShrink: 0,
    zIndex: 10,
  },
  logo: {
    fontSize: 15, fontWeight: 800, letterSpacing: -0.5,
    background: "linear-gradient(135deg, #f97316, #ef4444)", WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  sidebar: {
    width: 52, background: "#0d1117", borderRight: "1px solid #1a2332",
    display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 8, gap: 4, flexShrink: 0,
  },
  sideBtn: (active) => ({
    width: 40, height: 40, borderRadius: 10, border: "none",
    background: active ? "#1a2332" : "transparent", color: active ? "#f97316" : "#484f58",
    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
    transition: "all .15s",
  }),
  main: { flex: 1, display: "flex", overflow: "hidden" },
  panel: {
    width: 320, background: "#0d1117", borderRight: "1px solid #1a2332",
    display: "flex", flexDirection: "column", flexShrink: 0,
  },
  panelHeader: {
    padding: "12px 16px", borderBottom: "1px solid #1a2332",
    display: "flex", alignItems: "center", gap: 8,
  },
  searchBox: {
    flex: 1, background: "#161b22", border: "1px solid #1e2a3a", borderRadius: 8,
    padding: "7px 12px", color: "#e6edf3", fontSize: 12, outline: "none",
    fontFamily: "inherit", transition: "border-color .15s",
  },
  keyRow: (selected) => ({
    padding: "8px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10,
    background: selected ? "#1a2332" : "transparent", borderLeft: selected ? "2px solid #f97316" : "2px solid transparent",
    transition: "all .1s",
  }),
  typeBadge: (type) => ({
    fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8,
    padding: "2px 6px", borderRadius: 4, color: TYPE_COLORS[type] || "#888",
    background: `${TYPE_COLORS[type] || "#888"}18`, flexShrink: 0,
  }),
  content: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
  contentHeader: {
    padding: "12px 20px", borderBottom: "1px solid #1a2332",
    display: "flex", alignItems: "center", gap: 12,
  },
  tabBar: {
    display: "flex", gap: 0, borderBottom: "1px solid #1a2332",
  },
  tab: (active) => ({
    padding: "10px 20px", fontSize: 12, fontWeight: 600, cursor: "pointer",
    color: active ? "#f97316" : "#484f58", borderBottom: active ? "2px solid #f97316" : "2px solid transparent",
    background: "transparent", border: "none", fontFamily: "inherit",
    transition: "all .15s",
  }),
  btn: (variant = "default") => ({
    padding: "6px 14px", borderRadius: 8, border: "none", fontSize: 12, fontWeight: 600,
    cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 6,
    transition: "all .15s",
    ...(variant === "primary" ? { background: "#f97316", color: "#fff" } :
      variant === "danger" ? { background: "#3d1114", color: "#f87171", border: "1px solid #5c1d24" } :
      { background: "#161b22", color: "#8b949e", border: "1px solid #1e2a3a" }),
  }),
  cliContainer: {
    flex: 1, background: "#010409", display: "flex", flexDirection: "column",
    fontFamily: "'JetBrains Mono', monospace", fontSize: 13,
  },
  cliOutput: {
    flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 2,
  },
  cliInputRow: {
    display: "flex", alignItems: "center", padding: "12px 20px",
    borderTop: "1px solid #1a2332", gap: 8,
  },
  cliInput: {
    flex: 1, background: "transparent", border: "none", color: "#e6edf3",
    fontSize: 13, fontFamily: "inherit", outline: "none",
  },
  stat: {
    background: "#0d1117", borderRadius: 12, padding: "16px 20px",
    border: "1px solid #1e2a3a",
  },
  connectionCard: (active) => ({
    padding: "14px 18px", borderRadius: 12, cursor: "pointer",
    background: active ? "#1a2332" : "#0d1117",
    border: active ? "1px solid #f97316" : "1px solid #1e2a3a",
    transition: "all .15s",
  }),
  scrollArea: {
    flex: 1, overflowY: "auto", overflowX: "hidden",
  },
  badge: (color) => ({
    display: "inline-flex", alignItems: "center", gap: 4,
    fontSize: 11, fontWeight: 600, color,
  }),
};

// ─── CLI Command Handler ─────────────────────────────────────────────────
function handleCliCommand(cmd, allKeys) {
  const parts = cmd.trim().split(/\s+/);
  const command = parts[0]?.toUpperCase();
  switch (command) {
    case "PING": return { type: "ok", text: "PONG" };
    case "INFO": return { type: "bulk", text: "# Server\nredis_version:7.2.4\nos:Linux\nuptime_in_seconds:1234567\n\n# Clients\nconnected_clients:18\n\n# Memory\nused_memory_human:12.4M\nmem_fragmentation_ratio:1.05\n\n# Stats\ntotal_connections_received:48291\ntotal_commands_processed:2847162\ninstantaneous_ops_per_sec:1247" };
    case "DBSIZE": return { type: "int", text: `(integer) ${allKeys.length}` };
    case "KEYS": {
      const pattern = parts[1] || "*";
      const regex = new RegExp("^" + pattern.replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
      const matches = allKeys.filter(k => regex.test(k.key)).slice(0, 20);
      if (!matches.length) return { type: "nil", text: "(empty array)" };
      return { type: "array", text: matches.map((m, i) => `${i + 1}) "${m.key}"`).join("\n") };
    }
    case "TYPE": {
      if (!parts[1]) return { type: "error", text: "(error) ERR wrong number of arguments for 'type' command" };
      const found = allKeys.find(k => k.key === parts[1]);
      return found ? { type: "ok", text: found.type } : { type: "ok", text: "none" };
    }
    case "TTL": {
      if (!parts[1]) return { type: "error", text: "(error) ERR wrong number of arguments for 'ttl' command" };
      const found = allKeys.find(k => k.key === parts[1]);
      return found ? { type: "int", text: `(integer) ${found.ttl}` } : { type: "int", text: "(integer) -2" };
    }
    case "GET": {
      if (!parts[1]) return { type: "error", text: "(error) ERR wrong number of arguments for 'get' command" };
      const found = allKeys.find(k => k.key === parts[1]);
      if (!found) return { type: "nil", text: "(nil)" };
      if (found.type !== "string") return { type: "error", text: `(error) WRONGTYPE Operation against a key holding the wrong kind of value` };
      return { type: "bulk", text: `"Hello World — cached at ${new Date().toISOString()}"` };
    }
    case "SET": {
      if (parts.length < 3) return { type: "error", text: "(error) ERR wrong number of arguments for 'set' command" };
      return { type: "ok", text: "OK" };
    }
    case "DEL": {
      if (!parts[1]) return { type: "error", text: "(error) ERR wrong number of arguments for 'del' command" };
      return { type: "int", text: "(integer) 1" };
    }
    case "FLUSHDB": return { type: "ok", text: "OK" };
    case "HELP": return {
      type: "bulk",
      text: "Available commands:\n  PING, INFO, DBSIZE, KEYS <pattern>,\n  TYPE <key>, TTL <key>, GET <key>,\n  SET <key> <value>, DEL <key>,\n  FLUSHDB, CLEAR, HELP"
    };
    case "CLEAR": return { type: "clear" };
    default: return { type: "error", text: `(error) ERR unknown command '${parts[0]}'` };
  }
}

// ─── Format bytes ────────────────────────────────────────────────────────
function fmtBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtTTL(ttl) {
  if (ttl === -1) return "No expiry";
  if (ttl < 60) return `${ttl}s`;
  if (ttl < 3600) return `${Math.floor(ttl / 60)}m ${ttl % 60}s`;
  return `${Math.floor(ttl / 3600)}h ${Math.floor((ttl % 3600) / 60)}m`;
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export default function RedisVision() {
  const [activeConn, setActiveConn] = useState(MOCK_CONNECTIONS[0]);
  const [view, setView] = useState("browser"); // browser | cli | monitor | connections
  const [allKeys] = useState(() => generateMockKeys(200));
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedKey, setSelectedKey] = useState(null);
  const [keyData, setKeyData] = useState(null);
  const [cliHistory, setCliHistory] = useState([
    { type: "system", text: "Connected to 127.0.0.1:6379 — Redis 7.2.4" },
    { type: "system", text: 'Type "HELP" for available commands.' },
  ]);
  const [cliInput, setCliInput] = useState("");
  const [cmdHistory, setCmdHistory] = useState([]);
  const [cmdIdx, setCmdIdx] = useState(-1);
  const [metrics] = useState(() => generateMetrics(60));
  const [showConnModal, setShowConnModal] = useState(false);
  const cliEndRef = useRef(null);
  const cliInputRef = useRef(null);

  const filteredKeys = useMemo(() => {
    return allKeys.filter(k => {
      if (typeFilter !== "all" && k.type !== typeFilter) return false;
      if (search && !k.key.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [allKeys, search, typeFilter]);

  const selectKey = useCallback((k) => {
    setSelectedKey(k);
    setKeyData(generateKeyValue(k.type));
  }, []);

  useEffect(() => {
    cliEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [cliHistory]);

  const runCliCommand = () => {
    if (!cliInput.trim()) return;
    const input = cliInput.trim();
    setCmdHistory(prev => [...prev, input]);
    setCmdIdx(-1);
    const result = handleCliCommand(input, allKeys);
    if (result.type === "clear") {
      setCliHistory([{ type: "system", text: "Screen cleared." }]);
    } else {
      setCliHistory(prev => [
        ...prev,
        { type: "cmd", text: input },
        { type: result.type, text: result.text },
      ]);
    }
    setCliInput("");
  };

  const handleCliKeyDown = (e) => {
    if (e.key === "Enter") { runCliCommand(); return; }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const newIdx = cmdIdx === -1 ? cmdHistory.length - 1 : Math.max(0, cmdIdx - 1);
      setCmdIdx(newIdx);
      setCliInput(cmdHistory[newIdx]);
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cmdIdx === -1) return;
      const newIdx = cmdIdx + 1;
      if (newIdx >= cmdHistory.length) { setCmdIdx(-1); setCliInput(""); }
      else { setCmdIdx(newIdx); setCliInput(cmdHistory[newIdx]); }
    }
  };

  // ─── Render Key Value ────────────────────────────────────────────────
  const renderKeyValue = () => {
    if (!selectedKey || !keyData) return (
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, color: "#484f58" }}>
        <Icon name="key" size={48} color="#1e2a3a" />
        <span style={{ fontSize: 14 }}>Select a key to inspect</span>
      </div>
    );

    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Key header */}
        <div style={S.contentHeader}>
          <span style={S.typeBadge(selectedKey.type)}>{selectedKey.type}</span>
          <span style={{ fontWeight: 700, fontSize: 14, color: "#e6edf3", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {selectedKey.key}
          </span>
          <span style={{ ...S.badge("#8b949e") }}><Icon name="clock" size={12} /> TTL: {fmtTTL(selectedKey.ttl)}</span>
          <span style={{ ...S.badge("#8b949e"), marginLeft: 8 }}>Size: {fmtBytes(selectedKey.size)}</span>
          <button style={S.btn("danger")} title="Delete key"><Icon name="trash" size={13} /></button>
          <button style={S.btn()} title="Copy"><Icon name="copy" size={13} /></button>
          <button style={S.btn()} title="Edit"><Icon name="edit" size={13} /></button>
        </div>

        {/* Key value display */}
        <div style={{ ...S.scrollArea, padding: 20 }}>
          {selectedKey.type === "string" && (
            <div style={{ background: "#0d1117", borderRadius: 10, padding: 16, border: "1px solid #1e2a3a" }}>
              <div style={{ fontSize: 11, color: "#484f58", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Value</div>
              <pre style={{ margin: 0, color: "#4ade80", whiteSpace: "pre-wrap", wordBreak: "break-all", lineHeight: 1.6 }}>{keyData.value}</pre>
            </div>
          )}

          {selectedKey.type === "hash" && (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #1e2a3a" }}>
                  <th style={{ textAlign: "left", padding: "8px 12px", color: "#484f58", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Field</th>
                  <th style={{ textAlign: "left", padding: "8px 12px", color: "#484f58", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Value</th>
                </tr>
              </thead>
              <tbody>
                {keyData.fields?.map((f, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #0d1117" }}>
                    <td style={{ padding: "10px 12px", color: "#60a5fa", fontWeight: 600 }}>{f.field}</td>
                    <td style={{ padding: "10px 12px", color: "#e6edf3" }}>{f.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedKey.type === "list" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {keyData.items?.map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", background: i % 2 === 0 ? "#0d1117" : "transparent", borderRadius: 8 }}>
                  <span style={{ color: "#484f58", fontWeight: 700, fontSize: 11, width: 30 }}>[{i}]</span>
                  <span style={{ color: "#f472b6" }}>{item}</span>
                </div>
              ))}
            </div>
          )}

          {selectedKey.type === "set" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {keyData.members?.map((m, i) => (
                <span key={i} style={{ padding: "6px 14px", background: "#1a2332", borderRadius: 20, color: "#fbbf24", fontSize: 12, fontWeight: 600 }}>{m}</span>
              ))}
            </div>
          )}

          {selectedKey.type === "zset" && (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #1e2a3a" }}>
                  <th style={{ textAlign: "left", padding: "8px 12px", color: "#484f58", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>#</th>
                  <th style={{ textAlign: "left", padding: "8px 12px", color: "#484f58", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Member</th>
                  <th style={{ textAlign: "right", padding: "8px 12px", color: "#484f58", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Score</th>
                </tr>
              </thead>
              <tbody>
                {keyData.members?.map((m, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #0d1117" }}>
                    <td style={{ padding: "10px 12px", color: "#484f58" }}>{i + 1}</td>
                    <td style={{ padding: "10px 12px", color: "#a78bfa", fontWeight: 600 }}>{m.member}</td>
                    <td style={{ padding: "10px 12px", color: "#e6edf3", textAlign: "right", fontWeight: 700 }}>{m.score.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedKey.type === "stream" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {keyData.entries?.map((e, i) => (
                <div key={i} style={{ background: "#0d1117", borderRadius: 10, padding: 14, border: "1px solid #1e2a3a" }}>
                  <div style={{ fontSize: 11, color: "#f97316", fontWeight: 700, marginBottom: 8 }}>{e.id}</div>
                  {Object.entries(e.fields).map(([k, v]) => (
                    <div key={k} style={{ display: "flex", gap: 8, padding: "2px 0" }}>
                      <span style={{ color: "#484f58", fontWeight: 600 }}>{k}:</span>
                      <span style={{ color: "#e6edf3" }}>{v}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {selectedKey.type === "json" && (
            <div style={{ background: "#0d1117", borderRadius: 10, padding: 16, border: "1px solid #1e2a3a" }}>
              <div style={{ fontSize: 11, color: "#484f58", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>JSON Document</div>
              <pre style={{ margin: 0, color: "#2dd4bf", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{keyData.json}</pre>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ─── Render Views ────────────────────────────────────────────────────
  const renderBrowser = () => (
    <div style={S.main}>
      {/* Key list panel */}
      <div style={S.panel}>
        <div style={S.panelHeader}>
          <input
            style={S.searchBox}
            placeholder="Search keys..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button style={S.btn()} title="Refresh"><Icon name="refresh" size={14} /></button>
        </div>

        {/* Type filter */}
        <div style={{ padding: "8px 16px", display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid #1a2332" }}>
          {["all", ...KEY_TYPES].map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              style={{
                padding: "3px 8px", borderRadius: 6, border: "none", cursor: "pointer",
                fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5,
                fontFamily: "inherit",
                background: typeFilter === t ? (t === "all" ? "#f97316" : TYPE_COLORS[t]) : "#161b22",
                color: typeFilter === t ? (t === "all" ? "#fff" : "#010409") : "#484f58",
                transition: "all .15s",
              }}
            >{t}</button>
          ))}
        </div>

        <div style={{ padding: "6px 16px", fontSize: 11, color: "#484f58" }}>
          {filteredKeys.length} keys
        </div>

        {/* Key list */}
        <div style={S.scrollArea}>
          {filteredKeys.slice(0, 100).map(k => (
            <div
              key={k.key}
              style={S.keyRow(selectedKey?.key === k.key)}
              onClick={() => selectKey(k)}
            >
              <span style={S.typeBadge(k.type)}>{k.type.substring(0, 3)}</span>
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: selectedKey?.key === k.key ? "#e6edf3" : "#8b949e", fontSize: 12 }}>
                {k.key}
              </span>
              {k.ttl > 0 && <span style={{ fontSize: 10, color: "#484f58" }}>{fmtTTL(k.ttl)}</span>}
            </div>
          ))}
          {filteredKeys.length > 100 && (
            <div style={{ padding: "12px 16px", color: "#484f58", fontSize: 11, textAlign: "center" }}>
              +{filteredKeys.length - 100} more keys...
            </div>
          )}
        </div>
      </div>

      {/* Content area */}
      <div style={S.content}>
        {renderKeyValue()}
      </div>
    </div>
  );

  const renderCli = () => (
    <div style={{ ...S.main, flexDirection: "column" }}>
      <div style={S.cliContainer}>
        <div style={S.cliOutput}>
          {cliHistory.map((entry, i) => (
            <div key={i} style={{ lineHeight: 1.7 }}>
              {entry.type === "cmd" && (
                <span><span style={{ color: "#f97316" }}>127.0.0.1:6379&gt;</span> <span style={{ color: "#e6edf3" }}>{entry.text}</span></span>
              )}
              {entry.type === "system" && <span style={{ color: "#484f58", fontStyle: "italic" }}>{entry.text}</span>}
              {entry.type === "ok" && <span style={{ color: "#4ade80" }}>{entry.text}</span>}
              {entry.type === "int" && <span style={{ color: "#a78bfa" }}>{entry.text}</span>}
              {entry.type === "bulk" && <pre style={{ margin: 0, color: "#e6edf3", whiteSpace: "pre-wrap" }}>{entry.text}</pre>}
              {entry.type === "array" && <pre style={{ margin: 0, color: "#60a5fa", whiteSpace: "pre-wrap" }}>{entry.text}</pre>}
              {entry.type === "nil" && <span style={{ color: "#484f58" }}>{entry.text}</span>}
              {entry.type === "error" && <span style={{ color: "#f87171" }}>{entry.text}</span>}
            </div>
          ))}
          <div ref={cliEndRef} />
        </div>
        <div style={S.cliInputRow}>
          <span style={{ color: "#f97316", fontWeight: 700 }}>127.0.0.1:6379&gt;</span>
          <input
            ref={cliInputRef}
            style={S.cliInput}
            value={cliInput}
            onChange={e => setCliInput(e.target.value)}
            onKeyDown={handleCliKeyDown}
            placeholder="Enter Redis command..."
            autoFocus
          />
        </div>
      </div>
    </div>
  );

  const renderMonitor = () => (
    <div style={{ ...S.main, flexDirection: "column" }}>
      <div style={{ ...S.scrollArea, padding: 20 }}>
        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
          {[
            { label: "Uptime", value: activeConn.uptime, icon: "clock", color: "#4ade80" },
            { label: "Memory", value: activeConn.memory, icon: "database", color: "#60a5fa" },
            { label: "Total Keys", value: activeConn.keys.toLocaleString(), icon: "key", color: "#f97316" },
            { label: "Version", value: `Redis ${activeConn.version}`, icon: "server", color: "#a78bfa" },
          ].map((s, i) => (
            <div key={i} style={S.stat}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <Icon name={s.icon} size={14} color={s.color} />
                <span style={{ fontSize: 11, color: "#484f58", fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 }}>{s.label}</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <MiniChart data={metrics} dataKey="ops" color="#f97316" label="Commands/sec" unit="" />
          <MiniChart data={metrics} dataKey="mem" color="#60a5fa" label="Memory Usage" unit=" MB" />
          <MiniChart data={metrics} dataKey="connections" color="#a78bfa" label="Connected Clients" unit="" />
          <MiniChart data={metrics} dataKey="hitRate" color="#4ade80" label="Cache Hit Rate" unit="%" />
        </div>

        {/* Slow log (mock) */}
        <div style={{ marginTop: 20, background: "#0d1117", borderRadius: 12, padding: 20, border: "1px solid #1e2a3a" }}>
          <div style={{ fontSize: 12, color: "#8b949e", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Slow Log (last 5)</div>
          {[
            { cmd: "KEYS user:*", dur: "4.2ms", ts: "12:34:01" },
            { cmd: "HGETALL session:a8f3...", dur: "2.8ms", ts: "12:33:47" },
            { cmd: "ZRANGEBYSCORE leaderboard 0 +inf", dur: "2.1ms", ts: "12:31:15" },
            { cmd: "SMEMBERS cluster:nodes", dur: "1.9ms", ts: "12:28:33" },
            { cmd: "LRANGE queue:tasks 0 -1", dur: "1.5ms", ts: "12:25:02" },
          ].map((log, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", padding: "8px 0", borderBottom: i < 4 ? "1px solid #161b22" : "none", gap: 12 }}>
              <span style={{ color: "#484f58", fontSize: 11, width: 70 }}>{log.ts}</span>
              <span style={{ flex: 1, color: "#e6edf3", fontSize: 12 }}>{log.cmd}</span>
              <span style={{ color: "#f87171", fontWeight: 700, fontSize: 12 }}>{log.dur}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderConnections = () => (
    <div style={{ ...S.main, flexDirection: "column" }}>
      <div style={{ padding: 20, maxWidth: 700 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#e6edf3" }}>Connections</div>
            <div style={{ fontSize: 12, color: "#484f58", marginTop: 4 }}>Manage your Redis instances</div>
          </div>
          <button style={S.btn("primary")} onClick={() => setShowConnModal(true)}>
            <Icon name="plus" size={14} /> Add Connection
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {MOCK_CONNECTIONS.map(conn => (
            <div
              key={conn.id}
              style={S.connectionCard(activeConn.id === conn.id)}
              onClick={() => { if (conn.status === "connected") setActiveConn(conn); }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: conn.status === "connected" ? "#4ade80" : "#484f58" }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#e6edf3" }}>{conn.name}</div>
                  <div style={{ fontSize: 12, color: "#484f58", marginTop: 2 }}>{conn.host}:{conn.port}/db{conn.db}</div>
                </div>
                {conn.status === "connected" && (
                  <div style={{ display: "flex", gap: 16, fontSize: 11, color: "#8b949e" }}>
                    <span>v{conn.version}</span>
                    <span>{conn.memory}</span>
                    <span>{conn.keys.toLocaleString()} keys</span>
                  </div>
                )}
                {conn.status === "disconnected" && (
                  <button style={S.btn()}>Connect</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Connection modal placeholder */}
      {showConnModal && (
        <div style={{
          position: "fixed", inset: 0, background: "#00000088", display: "flex",
          alignItems: "center", justifyContent: "center", zIndex: 100,
        }} onClick={() => setShowConnModal(false)}>
          <div style={{
            background: "#0d1117", borderRadius: 16, padding: 28, width: 440,
            border: "1px solid #1e2a3a", boxShadow: "0 20px 60px #00000080",
          }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#e6edf3", marginBottom: 20 }}>New Connection</div>
            {[
              { label: "Name", placeholder: "My Redis", defaultValue: "" },
              { label: "Host", placeholder: "127.0.0.1", defaultValue: "127.0.0.1" },
              { label: "Port", placeholder: "6379", defaultValue: "6379" },
              { label: "Password", placeholder: "(optional)", defaultValue: "", type: "password" },
            ].map((f, i) => (
              <div key={i} style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 11, color: "#8b949e", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{f.label}</label>
                <input
                  type={f.type || "text"}
                  placeholder={f.placeholder}
                  defaultValue={f.defaultValue}
                  style={{ ...S.searchBox, width: "100%", boxSizing: "border-box", padding: "10px 14px" }}
                />
              </div>
            ))}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button style={S.btn()} onClick={() => setShowConnModal(false)}>Cancel</button>
              <button style={S.btn("primary")} onClick={() => setShowConnModal(false)}>
                <Icon name="zap" size={13} /> Test & Connect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ─── Navigation items ────────────────────────────────────────────────
  const navItems = [
    { id: "browser", icon: "key", label: "Browser" },
    { id: "cli", icon: "terminal", label: "CLI" },
    { id: "monitor", icon: "chart", label: "Monitor" },
    { id: "connections", icon: "server", label: "Connections" },
  ];

  return (
    <div style={S.root}>
      <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* Top bar */}
      <div style={S.topBar}>
        <span style={S.logo}>RedisVision</span>
        <div style={{ width: 1, height: 20, background: "#1a2332" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#8b949e", fontSize: 12 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: activeConn.status === "connected" ? "#4ade80" : "#f87171" }} />
          <span style={{ fontWeight: 600 }}>{activeConn.name}</span>
          <span style={{ color: "#484f58" }}>{activeConn.host}:{activeConn.port}</span>
        </div>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: "#484f58" }}>db{activeConn.db}</span>
        <button style={S.btn()} title="Settings"><Icon name="settings" size={14} /></button>
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Sidebar */}
        <div style={S.sidebar}>
          {navItems.map(n => (
            <button
              key={n.id}
              style={S.sideBtn(view === n.id)}
              onClick={() => setView(n.id)}
              title={n.label}
            >
              <Icon name={n.icon} size={18} />
            </button>
          ))}
        </div>

        {/* Main content */}
        {view === "browser" && renderBrowser()}
        {view === "cli" && renderCli()}
        {view === "monitor" && renderMonitor()}
        {view === "connections" && renderConnections()}
      </div>
    </div>
  );
}
