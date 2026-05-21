import { useEffect, useRef, useState } from "react";
import { useConnectionStore } from "../../stores/connectionStore";
import { getServerInfo, getSlowlog } from "../../lib/tauri";
import type { ServerInfo, SlowLogEntry } from "../../lib/tauri";
import { StatsCards } from "./StatsCards";
import { MetricChart } from "./MetricChart";
import { SlowLog } from "./SlowLog";

type MetricPoint = {
  t: number;
  ops: number;
  connections: number;
  hitRate: number;
};

const MAX_POINTS = 60;

export function Dashboard() {
  const { connections, activeId } = useConnectionStore();
  const [info, setInfo] = useState<ServerInfo | null>(null);
  const [slowlog, setSlowlog] = useState<SlowLogEntry[]>([]);
  const [metrics, setMetrics] = useState<MetricPoint[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const active = activeId ? connections[activeId] : null;

  const fetchData = async () => {
    if (!activeId) return;
    try {
      const [si, sl] = await Promise.all([
        getServerInfo(activeId),
        getSlowlog(activeId, 20),
      ]);
      setInfo(si);
      setSlowlog(sl);
      setMetrics(prev => {
        const point: MetricPoint = {
          t: Date.now(),
          ops: si.instantaneous_ops_per_sec,
          connections: si.connected_clients,
          hitRate: si.keyspace_hits + si.keyspace_misses > 0
            ? (si.keyspace_hits / (si.keyspace_hits + si.keyspace_misses)) * 100
            : 0,
        };
        const next = [...prev, point];
        return next.slice(-MAX_POINTS);
      });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!activeId) return;
    fetchData();
    intervalRef.current = setInterval(fetchData, 2000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeId]);

  if (!activeId || !active) {
    return (
      <div style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        color: "var(--color-text-muted)", fontSize: 14,
      }}>
        Connect to a Redis server to view metrics.
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
      {info && <StatsCards info={info} />}

      {metrics.length > 1 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12, marginBottom: 20 }}>
          <MetricChart data={metrics} dataKey="ops" color="var(--color-accent)" label="Commands/sec" />
          <MetricChart data={metrics} dataKey="connections" color="var(--color-info)" label="Clients" />
          <MetricChart data={metrics} dataKey="hitRate" color="var(--color-success-bright)" label="Hit Rate" unit="%" />
        </div>
      )}

      <SlowLog entries={slowlog} />
    </div>
  );
}
