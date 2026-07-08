import type { MongoConnection } from "@/atoms/mongoConnectionsAtom";
import { useCallback, useEffect, useRef, useState } from "react";

export type HealthStatus = "connected" | "error" | "checking" | "unknown";

export function useConnectionHealth(connection: MongoConnection): {
  status: HealthStatus;
  latencyMs: number | null;
} {
  const [status, setStatus] = useState<HealthStatus>("unknown");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ping = useCallback(async () => {
    setStatus("checking");
    try {
      const result = await window.ipcRenderer.pingConnection(
        connection.uri,
        connection.type ?? "mongodb"
      );
      if (result.success) {
        setStatus("connected");
        setLatencyMs(result.latencyMs);
      } else {
        setStatus("error");
        setLatencyMs(result.latencyMs);
      }
    } catch {
      setStatus("error");
      setLatencyMs(null);
    }
  }, [connection.uri, connection.type]);

  useEffect(() => {
    ping();
    intervalRef.current = setInterval(ping, 60_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [ping]);

  return { status, latencyMs };
}
