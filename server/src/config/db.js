import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongoUri;
  if (!uri) {
    throw new Error(
      'MongoDB connection string is not configured. Set MONGI_URI or MONGO_URI in server/.env.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: !env.isProd,
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

