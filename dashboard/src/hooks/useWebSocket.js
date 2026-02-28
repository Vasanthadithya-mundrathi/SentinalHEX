/**
 * useWebSocket.js — Custom React hook for real-time WS connection
 */
import { useEffect, useRef, useState, useCallback } from "react";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:5001";
const RECONNECT_DELAY = 3000;

export function useWebSocket({ onAlert } = {}) {
    const wsRef = useRef(null);
    const [connected, setConnected] = useState(false);
    const [reconnects, setReconnects] = useState(0);
    const reconnectTimer = useRef(null);

    const connect = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) return;

        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
            setConnected(true);
            setReconnects(0);
        };

        ws.onmessage = (e) => {
            try {
                const msg = JSON.parse(e.data);
                if (msg.type === "NEW_ALERT" && onAlert) {
                    onAlert(msg.data);
                }
            } catch { }
        };

        ws.onerror = () => { };

        ws.onclose = () => {
            setConnected(false);
            reconnectTimer.current = setTimeout(() => {
                setReconnects((n) => n + 1);
                connect();
            }, RECONNECT_DELAY);
        };
    }, [onAlert]);

    useEffect(() => {
        connect();
        return () => {
            clearTimeout(reconnectTimer.current);
            wsRef.current?.close();
        };
    }, [connect]);

    return { connected, reconnects };
}
