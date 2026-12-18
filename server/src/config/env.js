import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const mongoUri =
  process.env.MONGO_URI ||
  process.env.MONGI_URI ||
  process.env.MONGODB_URI ||
  '';

const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production') {
  if (!mongoUri) {
    throw new Error('MONGO_URI (or MONGI_URI / MONGODB_URI) is required in production.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('A strong JWT_SECRET (min 32 chars) is required in production.');
  }
}

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri,
  jwtSecret: process.env.JWT_SECRET || (nodeEnv === 'test' ? 'test_jwt_secret_key_for_automated_tests_only' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFromEmail: process.env.RESEND_FROM_EMAIL || 'Saajha <onboarding@resend.dev>',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  redisUrl: process.env.REDIS_URL || '',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@saajha.in',
};

