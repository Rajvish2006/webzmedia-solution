import { NextFunction, Request, RequestHandler, Response } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { env, JWT_AUDIENCE, JWT_ISSUER } from '../config/env.js';
import { db } from '../services/dataStore.js';
import { stripDangerousKeys } from '../validators/input.js';

export const SESSION_COOKIE_NAME = 'webz_admin_session';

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
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string' && forwarded.trim()
      ? forwarded.split(',')[0].trim()
      : Array.isArray(forwarded) && forwarded[0]
        ? forwarded[0].split(',')[0].trim()
        : req.ip || req.socket?.remoteAddress || '0.0.0.0';
  return ipKeyGenerator(rawIp);
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: resolveClientIp,
  validate: { ip: false, xForwardedForHeader: false, keyGeneratorIpFallback: false },
  message: { message: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

export const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: resolveClientIp,
  validate: { ip: false, xForwardedForHeader: false, keyGeneratorIpFallback: false },
  message: { message: 'Too many enquiries submitted from this address. Please try again shortly.' },
});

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
  const candidate = typeof rawOrigin === 'string' ? rawOrigin : typeof rawReferer === 'string' ? rawReferer : '';
  if (!candidate) return false;
  let parsedOriginHost = '';
  try {
    parsedOriginHost = new URL(candidate).host.toLowerCase();
  } catch {
    return false;
  }

  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
  const host = String(req.headers.host || '').trim().toLowerCase();
  const allowedHosts = new Set([forwardedHost, host].filter(Boolean));
  for (const configuredUrl of env.allowedOrigins) {
    try {
      allowedHosts.add(new URL(configuredUrl).host.toLowerCase());
    } catch {
      // ignore invalid URL
    }
  }

  return allowedHosts.has(parsedOriginHost);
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
  } catch {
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
