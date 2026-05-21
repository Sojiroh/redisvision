import type { KeyInfo } from "./tauri";

export type TreeNode = {
  segment: string;   // "user" en "user:profile:123"
  path: string;      // path completo hasta este nodo, sin separador final
  children: TreeNode[];
  keys: KeyInfo[];   // keys que viven exactamente en este nivel (sin más separadores)
  totalCount: number;
};

export function buildTree(keys: KeyInfo[], separator = ":"): TreeNode[] {
  const root = new Map<string, MutableNode>();

  for (const key of keys) {
    const parts = key.key.split(separator);
    if (parts.length === 1) {
      // Key sin separador → va directo al root como hoja virtual
      const node = getOrCreate(root, parts[0], parts[0]);
      node.keys.push(key);
    } else {
      insertKey(root, parts, key, separator);
    }
  }

  return sortNodes(Array.from(root.values()).map(finalize));
}

// ── internals ────────────────────────────────────────────────────────────

type MutableNode = {
  segment: string;
  path: string;
  children: Map<string, MutableNode>;
  keys: KeyInfo[];
};

function getOrCreate(map: Map<string, MutableNode>, segment: string, path: string): MutableNode {
  let node = map.get(segment);
  if (!node) {
    node = { segment, path, children: new Map(), keys: [] };
    map.set(segment, node);
  }
  return node;
}

function insertKey(
  map: Map<string, MutableNode>,
  parts: string[],
  key: KeyInfo,
  sep: string,
  pathPrefix = "",
) {
  const segment = parts[0];
  const path = pathPrefix ? `${pathPrefix}${sep}${segment}` : segment;
  const node = getOrCreate(map, segment, path);

  if (parts.length === 1) {
    node.keys.push(key);
  } else {
    insertKey(node.children, parts.slice(1), key, sep, path);
  }
}

function finalize(node: MutableNode): TreeNode {
  const children = sortNodes(Array.from(node.children.values()).map(finalize));
  const childCount = children.reduce((acc, c) => acc + c.totalCount, 0);
  return {
    segment: node.segment,
    path: node.path,
    children,
    keys: node.keys,
    totalCount: node.keys.length + childCount,
  };
}

function sortNodes(nodes: TreeNode[]): TreeNode[] {
  return nodes.sort((a, b) => {
    // Folders first, then leaves
    const aIsFolder = a.children.length > 0;
    const bIsFolder = b.children.length > 0;
    if (aIsFolder !== bIsFolder) return aIsFolder ? -1 : 1;
    return a.segment.localeCompare(b.segment);
  });
}
