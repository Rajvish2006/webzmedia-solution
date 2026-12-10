import mongoose from 'mongoose';
import { env } from './env.js';
import { ensureSeeded } from '../services/dataStore.js';

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  if (env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
      });
      await ensureSeeded();
      return { mode: 'mongodb' };
    } catch (error) {
      console.error('[DB] MongoDB connection failed, falling back to local store:', (error as Error).message);
    }
  }

  await ensureSeeded();
  return { mode: 'local-store' };
}
