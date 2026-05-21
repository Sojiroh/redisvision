import React from "react";
type View = "browser" | "cli" | "monitor" | "connections";

type Props = {
  view: View;
  onViewChange: (v: View) => void;
};

const ICONS: { id: View; label: string; path: React.ReactNode }[] = [
  {
    id: "browser",
    label: "Browser",
    path: (
      <>
        <path d="M4 6c0-1.1 3.6-2 8-2s8 .9 8 2v12c0 1.1-3.6 2-8 2s-8-.9-8-2V6z" stroke="currentColor" fill="none" strokeWidth="1.5" />
        <path d="M4 10c0 1.1 3.6 2 8 2s8-.9 8-2" stroke="currentColor" fill="none" strokeWidth="1.5" />
      </>
    ),
  },
  {
    id: "cli",
    label: "CLI",
    path: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
        <path d="M7 12l3-3-3-3M13 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    id: "monitor",
    label: "Monitor",
    path: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
        <path d="M7 17V13M12 17V9M17 17V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: "connections",
    label: "Connections",
    path: (
      <>
        <rect x="3" y="3" width="18" height="6" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
        <rect x="3" y="15" width="18" height="6" rx="2" stroke="currentColor" fill="none" strokeWidth="1.5" />
        <circle cx="7" cy="6" r="1" fill="currentColor" />
        <circle cx="7" cy="18" r="1" fill="currentColor" />
      </>
    ),
  },
];

export function Sidebar({ view, onViewChange }: Props) {
  return (
    <div style={{
      width: 52, background: "var(--color-bg-secondary)", borderRight: "1px solid var(--color-border)",
      display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 8, gap: 4, flexShrink: 0,
    }}>
      {ICONS.map(({ id, label, path }) => {
        const active = view === id;
        return (
          <button
            key={id}
            title={label}
            onClick={() => onViewChange(id)}
            style={{
              width: 40, height: 40, borderRadius: 8, border: "none",
              background: active ? "var(--color-hover)" : "transparent",
              color: active ? "var(--color-accent)" : "var(--color-text-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", transition: "all .15s",
            }}
          >
            <svg width={18} height={18} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              {path}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
