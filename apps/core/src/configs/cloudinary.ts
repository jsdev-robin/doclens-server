import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

cloudinary.config({
  cloud_name: env.CLOUD_NAME,
  api_key: env.CLOUD_API_KEY,
  api_secret: env.CLOUD_API_SECRET,
  secure: true,
  timeout: 10_000,
});

export const pingCloudinary = async (): Promise<void> => {
  console.log('Cloudinary connecting...');
  await cloudinary.api.ping();
  console.log(`Cloudinary ready (cloud: ${env.CLOUD_NAME})`);
};

export { cloudinary };
