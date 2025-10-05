import { Server, WebSocket } from 'ws';
import { paymentEventBus } from './eventBus';
import { config } from '../utils/env';

export function startWebsocketServer() {
  const wss = new Server({ port: config.websocketPort });

  paymentEventBus.onPaymentEvent(payload => {
    const data = JSON.stringify({ event: payload.type, ...payload });
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  });

  return wss;
}
