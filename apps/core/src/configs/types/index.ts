export interface ProcessEnv {
  // Server
  NODE_ENV: 'development' | 'production';
  DOMAIN: string;
  PORT: string;

  // Database
  DATABASE_ONLINE: string;
  DATABASE_PASSWORD_ONLINE: string;

  // Redis / Upstash
  REDIS_URL: string;
  UPSTASH_REDIS_REST_URL: string;
  UPSTASH_REDIS_REST_TOKEN: string;

  // Cloudinary
  CLOUD_NAME: string;
  CLOUD_API_KEY: string;
  CLOUD_API_SECRET: string;
  CLOUDINARY_URL: string;

  GEMINI_API_KEY: string;
  OPENROUTER_API_KEY: string;

  // Firebase
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;

  // Telegram
  BOT_USERNAME: string;
  TELEGRAM_TOKEN: string;
  TELEGRAM_ADMIN_TOKEN: string;

  // IP Request
  IPINFO_KEY: string;

  // Email
  EMAIL_USERNAME: string;
  EMAIL_PASSWORD: string;
  EMAIL_HOST: string;
  EMAIL_PORT: string;
  EMAIL_FROM: string;

  // Client URL
  WEB_CLIENT_URL: string;
  ADMIN_CLIENT_URL: string;
  ACCOUNTS_CLIENT_URL: string;
  FINANCE_CLIENT_URL: string;
  MANAGER_CLIENT_URL: string;
  DOCS_CLIENT_URL: string;

  // Secrets & Encryption
  CRYPTO_SECRET: string;
  ACCESS_TOKEN: string;
  REFRESH_TOKEN: string;
}
