import mongoose from 'mongoose';
import { env, isProductionEnvironment, validateProductionSecurityEnv } from './env.js';
import { ensureCloudSeeded } from '../services/dataStore.js';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  seeded: boolean;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __webzMongooseCache?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose.__webzMongooseCache || {
  conn: null,
  promise: null,
  seeded: false,
};
globalForMongoose.__webzMongooseCache = cache;

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  validateProductionSecurityEnv();

  if (env.mongodbUri) {
    if (mongoose.connection.readyState === 1) {
      if (!cache.seeded) {
        await ensureCloudSeeded();
        cache.seeded = true;
      }
      return { mode: 'mongodb' };
    }

    try {
      if (!cache.promise) {
        cache.promise = mongoose.connect(env.mongodbUri, {
          serverSelectionTimeoutMS: 5000,
          connectTimeoutMS: 10000,
          socketTimeoutMS: 20000,
          maxPoolSize: 10,
          minPoolSize: 1,
          retryWrites: true,
        });
      }
      cache.conn = await cache.promise;
      if (!cache.seeded) {
        await ensureCloudSeeded();
        cache.seeded = true;
      }
      return { mode: 'mongodb' };
    } catch (error) {
      cache.promise = null;
      cache.conn = null;
      if (isProductionEnvironment()) {
        throw new Error(`MongoDB connection failed in production: ${(error as Error).message}`);
      }
      console.error('[DB] MongoDB connection failed in development, falling back to local store:', (error as Error).message);
    }
  } else if (isProductionEnvironment()) {
    throw new Error('MONGODB_URI is required in production.');
  }

  await ensureCloudSeeded();
  return { mode: 'local-store' };
}

export async function ensureDatabaseConnected(): Promise<void> {
  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await connectDatabase();
  }
}
