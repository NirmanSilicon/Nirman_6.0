import { useEffect, useRef } from 'react';
import { useMechGuardStore } from '../store/useMechGuardStore';
import { UnifiedState } from '../types';

export function useWebSocket(url: string = "ws://localhost:8000/ws/unified") {
  const setState = useMechGuardStore((s) => s.setState);
  const setWsConnected = useMechGuardStore((s) => s.setWsConnected);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);

  useEffect(() => {
    let isMounted = true;

    function connect() {
      try {
        const ws = new WebSocket(url);
        socketRef.current = ws;

        ws.onopen = () => {
          if (isMounted) {
            setWsConnected(true);
            console.log("[WS] Connected to MechGuard Unified Stream");
          }
        };

        ws.onmessage = (event) => {
          try {
            const data: UnifiedState = JSON.parse(event.data);
            if (isMounted && data.machine_id) {
              setState(data);
            }
          } catch (e) {
            console.error("[WS] Error parsing JSON payload", e);
          }
        };

        ws.onclose = () => {
          if (isMounted) {
            setWsConnected(false);
            console.warn("[WS] Connection lost. Attempting reconnect in 2s...");
            reconnectTimeoutRef.current = setTimeout(connect, 2000);
          }
        };

        ws.onerror = (err) => {
          console.warn("[WS] Socket error", err);
          ws.close();
        };
      } catch (err) {
        console.error("[WS] Connection attempt failed", err);
        reconnectTimeoutRef.current = setTimeout(connect, 2000);
      }
    }

    connect();

    return () => {
      isMounted = false;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) socketRef.current.close();
    };
  }, [url, setState, setWsConnected]);
}
