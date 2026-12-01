import { pingCloudinary } from './cloudinary';
import { db } from './db';
import { RedisClient } from './redis';

async function initializeDB() {
  try {
    await db();
  } catch {
    process.exit(1);
  }
}

async function initializeRedis() {
  try {
    await RedisClient.connect();
  } catch {
    process.exit(1);
  }
}

async function initializeCloudinary() {
  try {
    await pingCloudinary();
  } catch {
    process.exit(1);
  }
}

export { initializeCloudinary, initializeDB, initializeRedis };
