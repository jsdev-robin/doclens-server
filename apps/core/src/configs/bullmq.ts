import { createNodeRedisClient } from 'bullmq';
import { createClient } from 'redis';
import { env } from './env';

const rawClient = createClient({
  url: env.REDIS_URL,
  pingInterval: 30000,
  socket: {
    connectTimeout: 10000,
    keepAlive: true,
    reconnectStrategy: (retries) => Math.min(retries * 200, 5000),
  },
});

export const bullmqConnection = createNodeRedisClient(rawClient);
