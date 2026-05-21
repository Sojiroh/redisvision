import { create } from "zustand";
import type { KeyInfo, KeyValue } from "../lib/tauri";

type BrowserStore = {
  keys: KeyInfo[];
  cursor: number;
  hasMore: boolean;
  selectedKey: KeyInfo | null;
  selectedValue: KeyValue | null;
  search: string;
  typeFilter: string;
  loading: boolean;
  loadingValue: boolean;
  setKeys: (keys: KeyInfo[], cursor: number, hasMore: boolean) => void;
  appendKeys: (keys: KeyInfo[], cursor: number, hasMore: boolean) => void;
  selectKey: (key: KeyInfo | null) => void;
  setSelectedValue: (value: KeyValue | null) => void;
  setSearch: (s: string) => void;
  setTypeFilter: (t: string) => void;
  setLoading: (b: boolean) => void;
  setLoadingValue: (b: boolean) => void;
  removeKey: (key: string) => void;
};

export const useBrowserStore = create<BrowserStore>((set) => ({
  keys: [],
  cursor: 0,
  hasMore: false,
  selectedKey: null,
  selectedValue: null,
  search: "",
  typeFilter: "all",
  loading: false,
  loadingValue: false,

  setKeys: (keys, cursor, hasMore) => set({ keys, cursor, hasMore }),
  appendKeys: (keys, cursor, hasMore) =>
    set((s) => ({ keys: [...s.keys, ...keys], cursor, hasMore })),
  selectKey: (key) => set({ selectedKey: key, selectedValue: null }),
  setSelectedValue: (value) => set({ selectedValue: value }),
  setSearch: (search) => set({ search }),
  setTypeFilter: (typeFilter) => set({ typeFilter }),
  setLoading: (loading) => set({ loading }),
  setLoadingValue: (loadingValue) => set({ loadingValue }),
  removeKey: (key) =>
    set((s) => ({
      keys: s.keys.filter((k) => k.key !== key),
      selectedKey: s.selectedKey?.key === key ? null : s.selectedKey,
    })),
}));
