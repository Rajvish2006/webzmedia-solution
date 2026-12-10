import { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../services/dataStore.js';
import { stripDangerousKeys } from '../validators/input.js';

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

export const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many enquiries submitted from this address. Please try again shortly.' },
});

export function sanitizeBodyMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }
  next();
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ message: 'Invalid authorization header.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as {
      sub: string;
      email: string;
      role: string;
      name: string;
    };

    if (decoded.sub === 'env-bootstrap-admin' && env.adminEmail && decoded.email === env.adminEmail) {
      req.admin = {
        id: decoded.sub,
        email: decoded.email,
        name: decoded.name || 'Administrator',
        role: 'super_admin',
      };
      next();
      return;
    }

    const admin = await db.findAdminById(decoded.sub);
    if (!admin) {
      res.status(401).json({ message: 'Admin session is no longer valid.' });
      return;
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };
    next();
  } catch {
    res.status(401).json({ message: 'Session expired or invalid. Please sign in again.' });
  }
}
