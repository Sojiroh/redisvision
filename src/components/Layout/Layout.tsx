import { useEffect, useState } from "react";
import { TopBar } from "./TopBar";
import { Sidebar } from "./Sidebar";
import { BrowserView } from "../Browser/BrowserView";
import { Terminal } from "../CLI/Terminal";
import { Dashboard } from "../Monitor/Dashboard";
import { ConnectionList } from "../Connections/ConnectionList";

type View = "browser" | "cli" | "monitor" | "connections";
type Theme = "dark" | "light";

const getInitialTheme = (): Theme => {
  const saved = localStorage.getItem("redis-vision-theme");
  if (saved === "light" || saved === "dark") return saved;
  return "dark";
};

export function Layout() {
  const [view, setView] = useState<View>("connections");
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("redis-vision-theme", theme);
  }, [theme]);

  return (
    <div style={{
      fontFamily: "var(--font-ui)",
      background: "var(--color-bg-primary)", color: "var(--color-text-primary)",
      height: "100vh", width: "100vw",
      display: "flex", flexDirection: "column", overflow: "hidden", fontSize: 13,
    }}>
      <TopBar theme={theme} onThemeToggle={() => setTheme(t => t === "dark" ? "light" : "dark")} />
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        <Sidebar view={view} onViewChange={setView} />
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          {view === "browser" && <BrowserView />}
          {view === "cli" && <Terminal />}
          {view === "monitor" && <Dashboard />}
          {view === "connections" && <ConnectionList />}
        </div>
      </div>
    </div>
  );
}
