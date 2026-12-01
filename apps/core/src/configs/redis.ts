import { createClient, type RedisClientType } from 'redis';
import { env } from './env';

export const RedisClient: RedisClientType = createClient({
  url: env.REDIS_URL,
  name: 'core-service',
  pingInterval: 30_000,
  disableOfflineQueue: false,
  socket: {
    connectTimeout: 10_000,
    keepAlive: true,
    keepAliveInitialDelay: 5_000,
    noDelay: true,
    reconnectStrategy: (retries) => {
      if (retries > 20) {
        return false;
      }
      const jitter = Math.floor(Math.random() * 200);
      return Math.min(2 ** retries * 50, 5_000) + jitter;
    },
  },
});

RedisClient.on('connect', () => console.log('Redis connecting...'));
RedisClient.on('ready', () =>
  console.log(`Redis ready (name: ${RedisClient.options?.name})`),
);
RedisClient.on('reconnecting', () => console.warn('Redis reconnecting...'));
RedisClient.on('end', () => console.warn('Redis connection closed'));
RedisClient.on('error', (err) =>
  console.error('Redis Client Error:', err.message),
);

const shutdownRedis = async () => {
  try {
    if (RedisClient.isOpen) {
      await RedisClient.quit();
    }
  } catch {
    RedisClient.destroy();
  }
};

process.once('SIGINT', shutdownRedis);
process.once('SIGTERM', shutdownRedis);
