import mongoose from 'mongoose';
import { env, isProductionEnvironment, validateProductionSecurityEnv } from './env.js';
import { ensureCloudSeeded } from '../services/dataStore.js';

export type DatabaseMode = 'mongodb' | 'local-store';
export type DatabaseConnectionState = 'connected' | 'connecting' | 'disconnecting' | 'disconnected';
export type DatabaseErrorReason =
  | 'none'
  | 'not_configured'
  | 'invalid_uri_format'
  | 'auth_failed'
  | 'network_or_ip_blocked'
  | 'timeout'
  | 'connection_error';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  seedPromise: Promise<void> | null;
  seeded: boolean;
  listenersAttached: boolean;
  lastFailureAt: number;
  lastErrorReason: DatabaseErrorReason;
}

const RECONNECT_COOLDOWN_MS = 10_000;
const CONNECT_TIMEOUT_MS = 10_000;
const SERVER_SELECTION_TIMEOUT_MS = 5_000;
const SOCKET_TIMEOUT_MS = 20_000;

const globalForMongoose = globalThis as typeof globalThis & {
  __webzMongooseCache?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose.__webzMongooseCache || {
  conn: null,
  promise: null,
  seedPromise: null,
  seeded: false,
  listenersAttached: false,
  lastFailureAt: 0,
  lastErrorReason: env.mongodbUri ? 'none' : 'not_configured',
};
globalForMongoose.__webzMongooseCache = cache;

function classifySafeErrorReason(error: unknown): DatabaseErrorReason {
  const err = error as { name?: unknown; code?: unknown } | null | undefined;
  const name = typeof err?.name === 'string' ? err.name : '';
  const code = err?.code;
  if (name === 'MongoParseError') return 'invalid_uri_format';
  if (code === 18 || code === 8000 || name === 'MongoServerError' && (code === 18 || code === 8000)) {
    return 'auth_failed';
  }
  if (name === 'MongoTimeoutError') return 'timeout';
  if (
    name === 'MongooseServerSelectionError' ||
    name === 'MongoNetworkError' ||
    name === 'MongoNetworkTimeoutError' ||
    name === 'MongoServerSelectionError'
  ) {
    return 'network_or_ip_blocked';
  }
  return 'connection_error';
}

function formatSafeErrorTag(error: unknown): string {
  const err = error as { name?: unknown; code?: unknown } | null | undefined;
  const name = typeof err?.name === 'string' && err.name.trim() ? err.name.trim() : 'DatabaseError';
  const code =
    typeof err?.code === 'number' || typeof err?.code === 'string' ? ` (code=${String(err.code)})` : '';
  return `${name}${code}`;
}

function attachConnectionListeners(): void {
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;

  mongoose.connection.on('connected', () => {
    cache.lastFailureAt = 0;
    cache.lastErrorReason = 'none';
  });

  mongoose.connection.on('disconnected', () => {
    cache.conn = null;
    cache.promise = null;
  });

  mongoose.connection.on('error', (error: unknown) => {
    cache.lastErrorReason = classifySafeErrorReason(error);
    console.error('[DB] MongoDB connection error:', formatSafeErrorTag(error));
  });
}

async function ensureSeededOnce(): Promise<void> {
  if (cache.seeded) return;
  if (!cache.seedPromise) {
    cache.seedPromise = ensureCloudSeeded()
      .then(() => {
        cache.seeded = true;
      })
      .finally(() => {
        cache.seedPromise = null;
      });
  }
  await cache.seedPromise;
}

async function openMongoConnection(): Promise<typeof mongoose> {
  if (!cache.promise) {
    const connectPromise = mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      connectTimeoutMS: CONNECT_TIMEOUT_MS,
      socketTimeoutMS: SOCKET_TIMEOUT_MS,
      maxPoolSize: 10,
      minPoolSize: 1,
      retryWrites: true,
    });

    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      const timer = setTimeout(() => {
        reject(Object.assign(new Error('MongoDB connection timed out.'), { name: 'MongoTimeoutError' }));
      }, CONNECT_TIMEOUT_MS + 1_000);
      if (typeof timer.unref === 'function') timer.unref();
      connectPromise.then(
        () => clearTimeout(timer),
        () => clearTimeout(timer)
      );
    });

    cache.promise = Promise.race([connectPromise, timeoutPromise]).catch((err) => {
      cache.promise = null;
      cache.conn = null;
      cache.lastFailureAt = Date.now();
      cache.lastErrorReason = classifySafeErrorReason(err);
      throw err;
    });
  }

  const conn = await cache.promise;
  cache.conn = conn;
  cache.lastFailureAt = 0;
  cache.lastErrorReason = 'none';
  return conn;
}

export function getDatabaseHealthStatus(): {
  database: DatabaseMode;
  connected: boolean;
  state: DatabaseConnectionState;
  reason: DatabaseErrorReason;
} {
  const readyState = mongoose.connection.readyState;
  const stateMap: Record<number, DatabaseConnectionState> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const state = stateMap[readyState] || 'disconnected';
  const connected = readyState === 1;
  const reason: DatabaseErrorReason = connected
    ? 'none'
    : !env.mongodbUri
      ? 'not_configured'
      : cache.lastErrorReason;
  return {
    database: connected ? 'mongodb' : 'local-store',
    connected,
    state,
    reason,
  };
}

export async function connectDatabase(): Promise<{ mode: DatabaseMode }> {
  mongoose.set('bufferCommands', false);
  attachConnectionListeners();
  validateProductionSecurityEnv();

  if (env.mongodbUri) {
    if (mongoose.connection.readyState === 1) {
      try {
        await ensureSeededOnce();
      } catch (err) {
        console.warn('[DB] Seed check deferred:', formatSafeErrorTag(err));
      }
      return { mode: 'mongodb' };
    }

    try {
      await openMongoConnection();
      try {
        await ensureSeededOnce();
      } catch (err) {
        console.warn('[DB] Initial seed deferred:', formatSafeErrorTag(err));
      }
      return { mode: 'mongodb' };
    } catch (error) {
      const safeTag = formatSafeErrorTag(error);
      if (isProductionEnvironment()) {
        throw new Error(`MongoDB connection failed in production: ${safeTag}`);
      }
      console.error(`[DB] MongoDB connection failed in development, falling back to local store: ${safeTag}`);
    }
  } else if (isProductionEnvironment()) {
    throw new Error('MONGODB_URI is required in production.');
  }

  await ensureSeededOnce();
  return { mode: 'local-store' };
}

export async function ensureDatabaseConnected(): Promise<boolean> {
  if (!env.mongodbUri) return false;
  if (mongoose.connection.readyState === 1) return true;

  mongoose.set('bufferCommands', false);
  attachConnectionListeners();

  // Avoid reconnect storms during sustained MongoDB outages
  if (!cache.promise && cache.lastFailureAt > 0 && Date.now() - cache.lastFailureAt < RECONNECT_COOLDOWN_MS) {
    return false;
  }

  try {
    const conn = await openMongoConnection();
    ensureSeededOnce().catch((err) => {
      console.warn('[DB] Reconnect seed deferred:', formatSafeErrorTag(err));
    });
    return Number(conn.connection.readyState) === 1;
  } catch (error) {
    console.warn('[DB] Reconnect attempt failed:', formatSafeErrorTag(error));
    return false;
  }
}
