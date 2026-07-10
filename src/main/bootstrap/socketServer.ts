import { createServer } from 'http';
import { Server } from 'socket.io';
import log from 'electron-log';

import socketEvents from '../socket';

const server = createServer();

let io: Server | null = null;

export function initializeSocketServer() {
  io = new Server(server, {
    cors: {
      origin: process.env.ORIGIN || '*',
    },
  });

  const port = process.env.PORT || 8000;
  socketEvents(io);

  server.listen(port, () => {
    log.info(`Server is up on port ${port}`);
  });
}

export function shutdownSocketServer() {
  io?.close(() => {
    log.info('Socket server closed.');
    server.close();
  });
}
