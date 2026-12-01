import mongoose from 'mongoose';
import { env } from './env';

export const db = async (): Promise<void> => {
  await mongoose.connect(env.DB, {
    appName: 'core-service',
    serverSelectionTimeoutMS: 30_000,
    connectTimeoutMS: 10_000,
    socketTimeoutMS: 45_000,
    heartbeatFrequencyMS: 10_000,
    maxPoolSize: 20,
    minPoolSize: 2,
    maxIdleTimeMS: 60_000,
    retryWrites: true,
    retryReads: true,
    w: 'majority',
    bufferCommands: false,
    autoIndex: env.NODE_ENV !== 'production',
    family: 4,
  });
};

mongoose.connection.on('connecting', () =>
  console.log('MongoDB connecting...'),
);
mongoose.connection.on('connected', () =>
  console.log(
    `MongoDB ready (app: ${mongoose.connection.getClient().options.appName})`,
  ),
);
mongoose.connection.on('reconnected', () =>
  console.warn('MongoDB reconnected'),
);
mongoose.connection.on('disconnected', () =>
  console.warn('MongoDB disconnected'),
);
mongoose.connection.on('close', () =>
  console.warn('MongoDB connection closed'),
);
mongoose.connection.on('error', (err) =>
  console.error('MongoDB Client Error:', err.message),
);

const shutdownDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  } catch {
    await mongoose.connection.close(true);
  }
};

process.once('SIGINT', shutdownDB);
process.once('SIGTERM', shutdownDB);
