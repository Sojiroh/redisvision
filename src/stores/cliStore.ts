import { create } from "zustand";

export type CliEntry = {
  type: "cmd" | "ok" | "error" | "bulk" | "int" | "nil" | "array" | "system";
  text: string;
};

type CliStore = {
  history: CliEntry[];
  cmdHistory: string[];
  addEntry: (entry: CliEntry) => void;
  addCmd: (cmd: string) => void;
  clear: () => void;
};

export const useCliStore = create<CliStore>((set) => ({
  history: [
    { type: "system", text: "RedisVision CLI — connect to a Redis server to start." },
  ],
  cmdHistory: [],

  addEntry: (entry) =>
    set((s) => ({ history: [...s.history, entry] })),

  addCmd: (cmd) =>
    set((s) => ({ cmdHistory: [...s.cmdHistory, cmd] })),

  clear: () =>
    set({ history: [{ type: "system", text: "Screen cleared." }] }),
}));
