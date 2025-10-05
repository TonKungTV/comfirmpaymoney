import { useEffect } from 'react';
import type { PaymentEventMessage } from '../types/api';

const resolveWsUrl = () => {
  const { protocol, hostname } = window.location;
  const wsProtocol = protocol === 'https:' ? 'wss:' : 'ws:';
  const port = import.meta.env.VITE_WS_PORT ?? '4001';
  return `${wsProtocol}//${hostname}:${port}`;
};

export const usePaymentEvents = (onMessage: (event: PaymentEventMessage) => void) => {
  useEffect(() => {
    const wsUrl = resolveWsUrl();
    const ws = new WebSocket(wsUrl);

    ws.onmessage = event => {
      try {
        const data: PaymentEventMessage = JSON.parse(event.data);
        onMessage(data);
      } catch (error) {
        console.error('Failed to parse WebSocket message', error);
      }
    };

    ws.onerror = error => {
      console.error('WebSocket error', error);
    };

    return () => {
      ws.close();
    };
  }, [onMessage]);
};
