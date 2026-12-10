import mongoose from 'mongoose';
import { env } from './env.js';
import { ensureCloudSeeded } from '../services/dataStore.js';

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  if (env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
      });
      await ensureCloudSeeded();
      return { mode: 'mongodb' };
    } catch (error) {
      console.error('[DB] MongoDB connection failed, falling back to local store:', (error as Error).message);
    }
  }

  await ensureCloudSeeded();
  return { mode: 'local-store' };
}
