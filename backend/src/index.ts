import http from 'http';
import app from './app';
import { config } from './utils/env';
import { startWebsocketServer } from './events/websocket';
import { prisma } from './utils/prisma';

const server = http.createServer(app);
const wss = startWebsocketServer();

server.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`HTTP server running on port ${config.port}`);
  // eslint-disable-next-line no-console
  console.log(`WebSocket server running on port ${config.websocketPort}`);
});

const shutdown = async () => {
  // eslint-disable-next-line no-console
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  server.close();
  wss.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
