import crypto from 'crypto';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ensureDatabaseConnected } from '../config/db.js';
import {
  env,
  isHostAllowed,
  isOriginAllowed,
  isProductionEnvironment,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '../config/env.js';
import { RateLimitBucketModel } from '../models/mongooseModels.js';
import { db } from '../services/dataStore.js';
import { stripDangerousKeys } from '../validators/input.js';

export const SESSION_COOKIE_NAME = 'webz_admin_session';

const MAX_FALLBACK_RATE_BUCKETS = 5000;

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function resolveClientIp(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || '0.0.0.0';
  return String(ip).replace(/^::ffff:/, '').trim().slice(0, 64) || '0.0.0.0';
}

const fallbackRateBuckets = new Map<string, { count: number; resetAt: number }>();

function incrementFallbackBucket(key: string, nowMs: number, resetAtMs: number): number {
  if (fallbackRateBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
    for (const [k, v] of fallbackRateBuckets.entries()) {
      if (v.resetAt <= nowMs) fallbackRateBuckets.delete(k);
    }
    while (fallbackRateBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
      const oldestKey = fallbackRateBuckets.keys().next().value;
      if (!oldestKey) break;
      fallbackRateBuckets.delete(oldestKey);
    }
  }
  const existing = fallbackRateBuckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    fallbackRateBuckets.set(key, { count: 1, resetAt: resetAtMs });
    return 1;
  }
  existing.count += 1;
  return existing.count;
}

function isDuplicateKeyError(err: unknown): boolean {
  const candidate = err as { code?: unknown; cause?: { code?: unknown } } | null | undefined;
  return candidate?.code === 11000 || candidate?.cause?.code === 11000;
}

function createDistributedRateLimiter(options: {
  prefix: string;
  windowMs: number;
  max: number;
  message: string;
}): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const clientIp = resolveClientIp(req);
    const nowMs = Date.now();
    const windowSlot = Math.floor(nowMs / options.windowMs);
    const resetAtMs = (windowSlot + 1) * options.windowMs;
    const resetAtDate = new Date(resetAtMs);
    const key = `${options.prefix}:${windowSlot}:${clientIp}`;

    res.setHeader('RateLimit-Limit', String(options.max));

    try {
      let count = 0;

      if (env.mongodbUri && mongoose.connection.readyState !== 1) {
        await ensureDatabaseConnected();
      }

      if (mongoose.connection.readyState === 1) {
        try {
          const doc = (await RateLimitBucketModel.findOneAndUpdate(
            { key },
            {
              $inc: { count: 1 },
              $setOnInsert: { resetAt: resetAtDate },
            },
            { upsert: true, new: true }
          ).lean()) as { count?: number } | null;
          count = typeof doc?.count === 'number' ? doc.count : incrementFallbackBucket(key, nowMs, resetAtMs);
        } catch (mongoErr) {
          if (isDuplicateKeyError(mongoErr)) {
            try {
              const retried = (await RateLimitBucketModel.findOneAndUpdate(
                { key },
                { $inc: { count: 1 } },
                { new: true }
              ).lean()) as { count?: number } | null;
              count =
                typeof retried?.count === 'number'
                  ? retried.count
                  : incrementFallbackBucket(key, nowMs, resetAtMs);
            } catch (retryErr) {
              console.warn(
                '[RateLimiter] Retry failed, using in-memory fallback:',
                (retryErr as Error)?.name || 'StorageError'
              );
              count = incrementFallbackBucket(key, nowMs, resetAtMs);
            }
          } else {
            console.warn(
              '[RateLimiter] MongoDB bucket unavailable, using in-memory fallback:',
              (mongoErr as Error)?.name || 'StorageError'
            );
            count = incrementFallbackBucket(key, nowMs, resetAtMs);
          }
        }
      } else {
        count = incrementFallbackBucket(key, nowMs, resetAtMs);
      }

      const remaining = Math.max(0, options.max - count);
      const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
      res.setHeader('RateLimit-Remaining', String(remaining));
      res.setHeader('RateLimit-Reset', String(retryAfterSec));

      if (count > options.max) {
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({ message: options.message });
        return;
      }
      next();
    } catch (err) {
      console.error('[RateLimiter Error]:', (err as Error)?.name || 'StorageError');
      const count = incrementFallbackBucket(key, nowMs, resetAtMs);
      if (count > options.max) {
        const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({ message: options.message });
        return;
      }
      next();
    }
  };
}

export const authLimiter = createDistributedRateLimiter({
  prefix: 'auth',
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

export const forgotPasswordLimiter = createDistributedRateLimiter({
  prefix: 'forgot',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset requests. Please try again in 15 minutes.',
});

export const enquiryLimiter = createDistributedRateLimiter({
  prefix: 'enquiry',
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many enquiries submitted from this address. Please try again shortly.',
});

export const captchaLimiter = createDistributedRateLimiter({
  prefix: 'captcha',
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many verification challenges requested. Please try again shortly.',
});

export const uploadLimiter = createDistributedRateLimiter({
  prefix: 'upload',
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many file uploads. Please try again shortly.',
});

export const publicApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down and try again shortly.' },
});

// Account-scoped throttling (hashed keys so raw emails are never held in memory)
const accountAttemptBuckets = new Map<string, { count: number; resetAt: number }>();

function hashAccountKey(scope: string, identifier: string): string {
  const digest = crypto.createHash('sha256').update(`${scope}:${identifier.trim().toLowerCase()}`).digest('hex');
  return `${scope}:${digest}`;
}

export function isAccountThrottled(scope: string, identifier: string, max: number): { throttled: boolean; retryAfterSec: number } {
  const key = hashAccountKey(scope, identifier);
  const now = Date.now();
  const entry = accountAttemptBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    if (entry) accountAttemptBuckets.delete(key);
    return { throttled: false, retryAfterSec: 0 };
  }
  if (entry.count >= max) {
    return { throttled: true, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { throttled: false, retryAfterSec: 0 };
}

export function recordAccountAttempt(scope: string, identifier: string, windowMs: number): number {
  const key = hashAccountKey(scope, identifier);
  const now = Date.now();
  if (accountAttemptBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
    for (const [k, v] of accountAttemptBuckets.entries()) {
      if (v.resetAt <= now) accountAttemptBuckets.delete(k);
    }
    while (accountAttemptBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
      const oldestKey = accountAttemptBuckets.keys().next().value;
      if (!oldestKey) break;
      accountAttemptBuckets.delete(oldestKey);
    }
  }
  const existing = accountAttemptBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    accountAttemptBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }
  existing.count += 1;
  return existing.count;
}

export function clearAccountAttempts(scope: string, identifier: string): void {
  accountAttemptBuckets.delete(hashAccountKey(scope, identifier));
}

export function sanitizeBodyMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }
  next();
}

export function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      const val = part.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

export function isSameOriginMutationAllowed(req: Request): boolean {
  const rawOrigin = req.headers.origin;
  const rawReferer = req.headers.referer;
  const candidate =
    typeof rawOrigin === 'string' && rawOrigin.trim()
      ? rawOrigin.trim()
      : typeof rawReferer === 'string' && rawReferer.trim()
        ? rawReferer.trim()
        : '';
  if (!candidate) return false;

  // Always allow explicitly configured trusted origins (env.allowedOrigins)
  if (isOriginAllowed(candidate)) {
    return true;
  }

  let parsedOriginHost = '';
  try {
    parsedOriginHost = new URL(candidate).host.toLowerCase();
  } catch {
    return false;
  }

  // Strictly reject untrusted Host / X-Forwarded-Host headers in production
  if (isProductionEnvironment()) {
    return isHostAllowed(parsedOriginHost);
  }

  // In local development, also allow matching local host
  const devHost = String(req.headers.host || '').trim().toLowerCase();
  return Boolean(devHost && parsedOriginHost === devHost);
}

export function setNoStoreHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
}

export async function verifyAdminSessionFromRequest(req: Request): Promise<{
  ok: boolean;
  status: number;
  message: string;
  admin?: { id: string; email: string; name: string; role: string };
}> {
  const authHeader = req.headers.authorization;
  let token = '';
  let usedCookieAuth = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
    if (cookieToken) {
      token = cookieToken;
      usedCookieAuth = true;
    }
  }

  if (!token) {
    return { ok: false, status: 401, message: 'Authentication required.' };
  }

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
  if (usedCookieAuth && isMutation && !isSameOriginMutationAllowed(req)) {
    return { ok: false, status: 403, message: 'CSRF validation failed for cookie-authenticated request.' };
  }

  if (!env.jwtSecret) {
    return { ok: false, status: 500, message: 'Authentication service is not configured.' };
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as {
      sub: string;
      email: string;
      role: string;
      name: string;
      ver?: number;
    };

    if (env.mongodbUri && mongoose.connection.readyState !== 1) {
      await ensureDatabaseConnected();
    }

    const admin = await db.findAdminById(decoded.sub);
    if (!admin) {
      return { ok: false, status: 401, message: 'Admin session is no longer valid.' };
    }

    if (admin.email.toLowerCase() !== String(decoded.email || '').toLowerCase()) {
      return { ok: false, status: 401, message: 'Admin credentials changed. Please sign in again.' };
    }

    if ((decoded.ver ?? 0) !== (admin.tokenVersion ?? 0)) {
      return { ok: false, status: 401, message: 'Session has been revoked. Please sign in again.' };
    }

    if (admin.role !== 'admin' && admin.role !== 'super_admin') {
      return { ok: false, status: 403, message: 'Administrator role required.' };
    }

    return {
      ok: true,
      status: 200,
      message: 'OK',
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    };
  } catch (err) {
    if ((err as { status?: number })?.status === 503) {
      return {
        ok: false,
        status: 503,
        message: 'Database connection unavailable. Please try again shortly.',
      };
    }
    return { ok: false, status: 401, message: 'Session expired or invalid. Please sign in again.' };
  }
}

export async function isVerifiedAdminRequest(req: Request): Promise<boolean> {
  const result = await verifyAdminSessionFromRequest(req);
  return result.ok;
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    setNoStoreHeaders(res);
    const result = await verifyAdminSessionFromRequest(req);
    if (!result.ok || !result.admin) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    req.admin = result.admin;
    next();
  } catch (err) {
    next(err);
  }
}
