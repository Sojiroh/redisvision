import { invoke } from "@tauri-apps/api/core";

export type ConnectionConfig = {
  id: string;
  name: string;
  host: string;
  port: number;
  username?: string;
  password?: string;
  db: number;
  tls: boolean;
};

export type ServerInfo = {
  redis_version: string;
  uptime_in_seconds: number;
  connected_clients: number;
  used_memory_human: string;
  total_commands_processed: number;
  instantaneous_ops_per_sec: number;
  keyspace_hits: number;
  keyspace_misses: number;
  role: string;
};

export type KeyInfo = {
  key: string;
  key_type: string;
  ttl: number;
  size: number;
  encoding: string;
};

export type ScanResult = {
  cursor: number;
  keys: KeyInfo[];
  total_returned: number;
};

export type StreamEntry = {
  id: string;
  fields: [string, string][];
};

export type KeyValue =
  | { type: "String"; data: string }
  | { type: "Hash"; data: [string, string][] }
  | { type: "List"; data: string[] }
  | { type: "Set"; data: string[] }
  | { type: "ZSet"; data: [string, number][] }
  | { type: "Stream"; data: StreamEntry[] }
  | { type: "Json"; data: string };

export type SlowLogEntry = {
  id: number;
  timestamp: number;
  duration_micros: number;
  command: string[];
  client_addr: string;
  client_name: string;
};

// ── Connection commands ──────────────────────────────────────────────────
export const testConnection = (config: ConnectionConfig) =>
  invoke<ServerInfo>("test_connection", { config });

export const connectRedis = (config: ConnectionConfig) =>
  invoke<string>("connect", { config });

export const disconnectRedis = (connectionId: string) =>
  invoke<void>("disconnect", { connectionId });

export const getSavedConfigs = () =>
  invoke<ConnectionConfig[]>("get_saved_configs");

export const deleteSavedConfig = (connectionId: string) =>
  invoke<void>("delete_saved_config", { connectionId });

export const listConnections = () =>
  invoke<ConnectionConfig[]>("list_connections");

export const selectDb = (connectionId: string, db: number) =>
  invoke<void>("select_db", { connectionId, db });

// ── Key commands ─────────────────────────────────────────────────────────
export const scanKeys = (params: {
  connectionId: string;
  pattern?: string;
  count?: number;
  cursor?: number;
  typeFilter?: string;
}) => invoke<ScanResult>("scan_keys", params);

export const getKeyInfo = (connectionId: string, key: string) =>
  invoke<KeyInfo>("get_key_info", { connectionId, key });

export const getKeyValue = (connectionId: string, key: string) =>
  invoke<KeyValue>("get_key_value", { connectionId, key });

export const setKeyValue = (
  connectionId: string,
  key: string,
  value: string,
  ttl?: number
) => invoke<void>("set_key_value", { connectionId, key, value, ttl });

export const deleteKeys = (connectionId: string, keys: string[]) =>
  invoke<number>("delete_keys", { connectionId, keys });

export const renameKey = (connectionId: string, oldKey: string, newKey: string) =>
  invoke<void>("rename_key", { connectionId, oldKey, newKey });

export const setTtl = (connectionId: string, key: string, ttl: number) =>
  invoke<void>("set_ttl", { connectionId, key, ttl });

// ── CLI ──────────────────────────────────────────────────────────────────
export const executeCommand = (connectionId: string, rawCommand: string) =>
  invoke<string>("execute_command", { connectionId, rawCommand });

// ── Monitor ──────────────────────────────────────────────────────────────
export const getServerInfo = (connectionId: string) =>
  invoke<ServerInfo>("get_server_info", { connectionId });

export const getSlowlog = (connectionId: string, count?: number) =>
  invoke<SlowLogEntry[]>("get_slowlog", { connectionId, count });
