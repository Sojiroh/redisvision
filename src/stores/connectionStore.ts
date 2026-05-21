import { create } from "zustand";
import type { ConnectionConfig, ServerInfo } from "../lib/tauri";

type ConnectionEntry = {
  config: ConnectionConfig;
  info?: ServerInfo;
  connected: boolean;
};

type ConnectionStore = {
  connections: Record<string, ConnectionEntry>;
  activeId: string | null;
  addConnection: (config: ConnectionConfig, info?: ServerInfo) => void;
  addSavedConnection: (config: ConnectionConfig) => void;
  removeConnection: (id: string) => void;
  setActive: (id: string | null) => void;
  updateInfo: (id: string, info: ServerInfo) => void;
  setConnected: (id: string, connected: boolean) => void;
};

export const useConnectionStore = create<ConnectionStore>((set) => ({
  connections: {},
  activeId: null,

  addConnection: (config, info) =>
    set((s) => ({
      connections: {
        ...s.connections,
        [config.id]: { config, info, connected: true },
      },
      activeId: config.id,
    })),

  // Add a saved config as disconnected (on startup restore)
  addSavedConnection: (config) =>
    set((s) => {
      // Don't overwrite an already-connected entry
      if (s.connections[config.id]?.connected) return s;
      return {
        connections: {
          ...s.connections,
          [config.id]: { config, connected: false },
        },
      };
    }),

  removeConnection: (id) =>
    set((s) => {
      const next = { ...s.connections };
      delete next[id];
      return {
        connections: next,
        activeId: s.activeId === id ? null : s.activeId,
      };
    }),

  setActive: (id) => set({ activeId: id }),

  updateInfo: (id, info) =>
    set((s) => ({
      connections: {
        ...s.connections,
        [id]: { ...s.connections[id], info },
      },
    })),

  setConnected: (id, connected) =>
    set((s) => ({
      connections: {
        ...s.connections,
        [id]: { ...s.connections[id], connected },
      },
    })),
}));
