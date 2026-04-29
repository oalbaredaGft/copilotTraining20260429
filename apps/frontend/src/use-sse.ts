import { useEffect, useRef, useState } from 'react';

export type SseStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface SseHandlers {
  onAlert?: (data: unknown) => void;
  onMetric?: (data: unknown) => void;
  onStatus?: (data: unknown) => void;
}

export function useSse(token: string | null, channels: string[], handlers: SseHandlers): SseStatus {
  const [status, setStatus] = useState<SseStatus>('disconnected');
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!token) {
      setStatus('disconnected');
      return;
    }
    let es: EventSource | null = null;
    let retry = 0;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const connect = (): void => {
      setStatus(retry === 0 ? 'connecting' : 'reconnecting');
      const url = `/api/sse?channels=${encodeURIComponent(channels.join(','))}&token=${encodeURIComponent(token)}`;
      es = new EventSource(url);

      es.addEventListener('open', () => {
        retry = 0;
        setStatus('connected');
      });
      es.addEventListener('status', (e) => {
        try {
          handlersRef.current.onStatus?.(JSON.parse((e as MessageEvent).data));
        } catch { /* ignore */ }
      });
      es.addEventListener('alerts', (e) => {
        try {
          handlersRef.current.onAlert?.(JSON.parse((e as MessageEvent).data));
        } catch { /* ignore */ }
      });
      es.addEventListener('metrics', (e) => {
        try {
          handlersRef.current.onMetric?.(JSON.parse((e as MessageEvent).data));
        } catch { /* ignore */ }
      });
      es.addEventListener('error', () => {
        if (cancelled) return;
        es?.close();
        es = null;
        setStatus('reconnecting');
        retry += 1;
        const delay = Math.min(15_000, 500 * 2 ** Math.min(retry, 5));
        timer = setTimeout(connect, delay);
      });
    };

    connect();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      es?.close();
      setStatus('disconnected');
    };
  }, [token, channels.join(',')]);

  return status;
}
