#!/usr/bin/env tsx
// @nx-target-name: serve
import { logger } from 'express-global-guard';
import dns from 'node:dns/promises';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import app from './app';
import {
  initializeCloudinary,
  initializeDB,
  initializeRedis,
} from './configs/connect';
import { env } from './configs/env';
import { wsAuth } from './socket/handshake/wsAuth';

// Use public DNS servers (Cloudflare, Google) for resolving hostnames such as the MongoDB SRV record
dns.setServers(['1.1.1.1', '8.8.8.8']);

// Wrap the Express app in an HTTP server so Socket.IO can share the same port
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: [
      env.WEB_CLIENT_URL,
      env.ADMIN_CLIENT_URL,
      env.ACCOUNTS_CLIENT_URL,
      env.FINANCE_CLIENT_URL,
      env.MANAGER_CLIENT_URL,
      env.DOCS_CLIENT_URL,
    ],
    methods: ['GET', 'POST'],
    credentials: true,
  },
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: true,
  },
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 1e6,
  transports: ['websocket', 'polling'],
});

async function bootstrap() {
  // Connect to MongoDB and Redis on startup, exit the process if either fails
  try {
    await initializeDB();
    await initializeRedis();
    await initializeCloudinary();
  } catch {
    process.exit(1);
  }

  io.use(wsAuth);
  io.on('connection', (socket) => {
    console.log(`[ socket ] connected: ${socket.data}`);
    socket.on('disconnect', (reason) => {
      console.log(`[ socket ] disconnected: ${socket.data} (${reason})`);
    });
  });

  const server = httpServer.listen(
    Number(env.PORT),
    env.DOMAIN,
    async (error?: Error) => {
      if (error) {
        throw error;
      }

      // await seed();

      console.log(`[ ready ] http://${env.DOMAIN}:${env.PORT}`);
      // Set when Nx waits for this server to be ready
      if (process.env.NX_READY_SIGNAL_SOCKET) {
        try {
          // Function keeps TypeScript and bundlers from rewriting or bundling the import
          const load = new Function('s', 'return import(s)') as (
            s: string,
          ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
          (await load('@nx/js/ready-signal')).emitReadySignal(server);
        } catch {
          // @nx/js isn't installed
        }
      }
    },
  );

  server.on('error', (error) => {
    logger.error({ err: error });
    process.exit(1);
  });

  process.on('SIGTERM', () => {
    server.close(() => process.exit(0));
  });
}

bootstrap();

export { io };
