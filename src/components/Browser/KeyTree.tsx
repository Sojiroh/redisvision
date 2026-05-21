import { useState } from "react";
import type { TreeNode } from "../../lib/keyTree";
import type { KeyInfo } from "../../lib/tauri";
import { TYPE_COLORS, fmtTTL } from "../../lib/formatters";

type Props = {
  nodes: TreeNode[];
  totalKeys: number;
  selectedKey: KeyInfo | null;
  onSelectKey: (k: KeyInfo) => void;
};

export function KeyTree({ nodes, totalKeys, selectedKey, onSelectKey }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (path: string) =>
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });

  return (
    <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
      {nodes.map(node => (
        <TreeNodeRow
          key={node.path}
          node={node}
          depth={0}
          totalKeys={totalKeys}
          expanded={expanded}
          onToggle={toggle}
          selectedKey={selectedKey}
          onSelectKey={onSelectKey}
        />
      ))}
    </div>
  );
}

type RowProps = {
  node: TreeNode;
  depth: number;
  totalKeys: number;
  expanded: Set<string>;
  onToggle: (path: string) => void;
  selectedKey: KeyInfo | null;
  onSelectKey: (k: KeyInfo) => void;
};

function TreeNodeRow({ node, depth, totalKeys, expanded, onToggle, selectedKey, onSelectKey }: RowProps) {
  const hasChildren = node.children.length > 0 || node.keys.length > 0;
  const isOpen = expanded.has(node.path);
  const pct = totalKeys > 0 ? (node.totalCount / totalKeys) * 100 : 0;
  const pctStr = pct < 1 ? "<1%" : `${Math.round(pct)}%`;

  // Pure leaf: no sub-children, exactly 1 key, segment == full key name
  const isLeaf = node.children.length === 0 && node.keys.length === 1 && node.keys[0].key === node.path;

  if (isLeaf) {
    return (
      <KeyLeaf
        k={node.keys[0]}
        depth={depth}
        selected={selectedKey?.key === node.keys[0].key}
        onSelect={() => onSelectKey(node.keys[0])}
      />
    );
  }

  return (
    <>
      {/* Folder row */}
      <div
        onClick={() => hasChildren && onToggle(node.path)}
        style={{
          display: "flex", alignItems: "center", gap: 0,
          padding: `7px 16px 7px ${16 + depth * 16}px`,
          cursor: hasChildren ? "pointer" : "default",
          userSelect: "none",
        }}
      >
        {/* Chevron */}
        <svg
          width={14} height={14} viewBox="0 0 24 24"
          style={{
            flexShrink: 0, marginRight: 4, color: "var(--color-text-muted)",
            transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
            transition: "transform .15s",
            opacity: hasChildren ? 1 : 0,
          }}
        >
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>

        {/* Folder icon */}
        <svg width={15} height={15} viewBox="0 0 24 24" style={{ flexShrink: 0, marginRight: 8, color: "var(--color-text-secondary)" }}>
          <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>

        {/* Segment name */}
        <span style={{ flex: 1, color: "var(--color-text-primary)", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {node.segment}
        </span>

        {/* Percentage */}
        <span style={{ fontSize: 11, color: "var(--color-text-muted)", marginRight: 16, flexShrink: 0 }}>
          {pctStr}
        </span>

        {/* Count */}
        <span style={{ fontSize: 12, color: "var(--color-text-secondary)", fontWeight: 700, minWidth: 32, textAlign: "right", flexShrink: 0 }}>
          {node.totalCount}
        </span>
      </div>

      {/* Expanded content */}
      {isOpen && (
        <>
          {node.children.map(child => (
            <TreeNodeRow
              key={child.path}
              node={child}
              depth={depth + 1}
              totalKeys={totalKeys}
              expanded={expanded}
              onToggle={onToggle}
              selectedKey={selectedKey}
              onSelectKey={onSelectKey}
            />
          ))}
          {node.keys.map(k => (
            <KeyLeaf
              key={k.key}
              k={k}
              depth={depth + 1}
              selected={selectedKey?.key === k.key}
              onSelect={() => onSelectKey(k)}
            />
          ))}
        </>
      )}
    </>
  );
}

function KeyLeaf({ k, depth, selected, onSelect }: {
  k: KeyInfo; depth: number; selected: boolean; onSelect: () => void;
}) {
  const typeColor = TYPE_COLORS[k.key_type] ?? "var(--color-text-muted)";
  const label = k.key.split(":").pop() ?? k.key;

  return (
    <div
      onClick={onSelect}
      style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: `7px 16px 7px ${16 + depth * 16 + 18}px`,
        cursor: "pointer",
        background: selected ? "var(--color-hover)" : "transparent",
        borderLeft: selected ? "2px solid var(--color-accent)" : "2px solid transparent",
        transition: "background .1s",
      }}
    >
      <span style={{
        fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8,
        padding: "2px 5px", borderRadius: 4, color: typeColor,
        background: `${typeColor}18`, flexShrink: 0,
      }}>
        {k.key_type.substring(0, 3)}
      </span>
      <span style={{
        flex: 1, color: selected ? "var(--color-text-primary)" : "var(--color-text-secondary)", fontSize: 12,
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
      }}>
        {label}
      </span>
      {k.ttl > 0 && (
        <span style={{ fontSize: 10, color: "var(--color-text-muted)", flexShrink: 0 }}>
          {fmtTTL(k.ttl)}
        </span>
      )}
    </div>
  );
}
