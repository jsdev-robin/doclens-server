import { validateEnv } from '@server/configs';
import dotenv from 'dotenv';
import { ProcessEnv } from './types';

dotenv.config({
  path: './.env',
  quiet: true,
  debug: process.env.DEBUG === 'true',
});

const defaults: Partial<ProcessEnv> = {
  NODE_ENV: 'development',
  PORT: '8001',
};

const value = {
  ...defaults,
  ...process.env,
} as ProcessEnv;

const requiredVars: Array<keyof ProcessEnv> = [
  // Server
  'NODE_ENV',
  'DOMAIN',
  'PORT',

  // Database
  'DATABASE_ONLINE',
  'DATABASE_PASSWORD_ONLINE',

  // Redis / Upstash
  'REDIS_URL',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',

  // Cloudinary
  'CLOUD_NAME',
  'CLOUD_API_KEY',
  'CLOUD_API_SECRET',
  'CLOUDINARY_URL',

  'GEMINI_API_KEY',
  'OPENROUTER_API_KEY',

  // Firebase
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',

  // Telegram
  'BOT_USERNAME',
  'TELEGRAM_TOKEN',
  'TELEGRAM_ADMIN_TOKEN',

  // IP Request
  'IPINFO_KEY',

  // Email
  'EMAIL_USERNAME',
  'EMAIL_PASSWORD',
  'EMAIL_HOST',
  'EMAIL_PORT',
  'EMAIL_FROM',

  // Client URL
  'WEB_CLIENT_URL',
  'ADMIN_CLIENT_URL',
  'ACCOUNTS_CLIENT_URL',
  'FINANCE_CLIENT_URL',
  'MANAGER_CLIENT_URL',
  'DOCS_CLIENT_URL',

  // Secrets & Encryption
  'CRYPTO_SECRET',
  'ACCESS_TOKEN',
  'REFRESH_TOKEN',
];

validateEnv(value, requiredVars);

export const env: ProcessEnv & {
  ISPRODUCTION: boolean;
  DB: string;
} = {
  ...value,
  ISPRODUCTION: value.NODE_ENV === 'production',
  DB: value.DATABASE_ONLINE.replace(
    '<db_password>',
    value.DATABASE_PASSWORD_ONLINE,
  ),
};
