import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ensureDatabaseConnected } from '../config/db.js';
import { env, getCanonicalBaseUrl, isProductionEnvironment, JWT_AUDIENCE, JWT_ISSUER } from '../config/env.js';
import {
  AuthenticatedRequest,
  clearAccountAttempts,
  isAccountThrottled,
  isSameOriginMutationAllowed,
  parseCookieValue,
  recordAccountAttempt,
  SESSION_COOKIE_NAME,
  setNoStoreHeaders,
  verifyAdminSessionFromRequest,
} from '../middleware/auth.js';
import { db } from '../services/dataStore.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { isValidEmail, sanitizeString, validatePasswordStrength } from '../validators/input.js';

function isHttpsRequest(req: Request): boolean {
  if (isProductionEnvironment()) return true;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || forwardedProto === 'https';
}

function appendSessionCookie(req: Request, res: Response, token: string, maxAgeSeconds: number): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/api',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/api',
    'HttpOnly',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function issueToken(admin: { id: string; email: string; name: string; role: string; tokenVersion?: number }): string {
  if (!env.jwtSecret) {
    throw new Error('JWT signing secret is not configured.');
  }
  return jwt.sign(
    {
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      ver: admin.tokenVersion ?? 0,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: '8h',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
}

export async function getAuthStatus(_req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const adminCount = await db.countAdmins();
  res.json({
    adminConfigured: adminCount > 0,
    cloudAdminExists: adminCount > 0,
    storage: mongoose.connection.readyState === 1 ? 'mongodb' : 'local-store',
  });
}

export async function activateCloudAdmin(req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const adminCount = await db.countAdmins();
  if (adminCount > 0) {
    res.status(403).json({ message: 'Single cloud admin is already registered. Please sign in.' });
    return;
  }

  const name = sanitizeString(req.body.name, 80) || 'Administrator';
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid admin email address.' });
    return;
  }
  const passwordErr = validatePasswordStrength(password);
  if (passwordErr) {
    res.status(400).json({ message: passwordErr });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await db.createAdmin({
      name,
      email,
      password: passwordHash,
      role: 'super_admin',
      seededTag: 'webzmedia-seed-v1',
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    const token = issueToken(created);
    appendSessionCookie(req, res, token, 8 * 60 * 60);
    res.status(201).json({
      token,
      admin: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
      },
    });
  } catch (err) {
    const e = err as { code?: number; status?: number; message?: string };
    if (e?.status === 503) {
      res.status(503).json({ message: e.message || 'MongoDB is temporarily unavailable. Please try again shortly.' });
      return;
    }
    if (e?.code === 11000 || e?.status === 409 || /only one administrator/i.test(e?.message || '')) {
      res.status(403).json({ message: 'Single cloud admin is already registered. Please sign in.' });
      return;
    }
    throw err;
  }
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ message: 'Email and password are required.' });
    return;
  }

  const loginThrottle = isAccountThrottled('login', email, 10);
  if (loginThrottle.throttled) {
    res.setHeader('Retry-After', String(loginThrottle.retryAfterSec));
    res.status(429).json({ message: 'Too many failed sign-in attempts for this account. Please try again later.' });
    return;
  }

  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }

  const primaryAdmin = await db.findPrimaryAdmin();
  if (!primaryAdmin) {
    res.status(404).json({
      message: 'No cloud admin account exists yet. Activate your single MongoDB admin below.',
    });
    return;
  }

  if (primaryAdmin.email.toLowerCase() !== email) {
    recordAccountAttempt('login', email, 15 * 60 * 1000);
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const isMatch = await bcrypt.compare(password, primaryAdmin.password);
  if (!isMatch) {
    recordAccountAttempt('login', email, 15 * 60 * 1000);
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  clearAccountAttempts('login', email);

  if (primaryAdmin.role !== 'admin' && primaryAdmin.role !== 'super_admin') {
    res.status(403).json({ message: 'Administrator access required.' });
    return;
  }

  const token = issueToken(primaryAdmin);
  appendSessionCookie(req, res, token, 8 * 60 * 60);
  res.json({
    token,
    admin: {
      id: primaryAdmin.id,
      name: primaryAdmin.name,
      email: primaryAdmin.email,
      role: primaryAdmin.role,
    },
  });
}

export async function logoutAdmin(req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  const hasSessionCookie = Boolean(parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME));
  if (!hasBearer && hasSessionCookie && !isSameOriginMutationAllowed(req)) {
    res.status(403).json({ message: 'CSRF validation failed for cookie-authenticated logout.' });
    return;
  }

  const session = await verifyAdminSessionFromRequest(req);
  if (session.ok && session.admin) {
    const admin = await db.findAdminById(session.admin.id);
    if (admin) {
      await db.updateAdmin(admin.id, { tokenVersion: (admin.tokenVersion ?? 0) + 1 });
    }
  }

  clearSessionCookie(req, res);
  res.json({ message: 'Signed out successfully.' });
}

export async function getCurrentAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.admin) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }
  res.json({ admin: req.admin });
}

export async function updateAdminProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.admin) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }

  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();

  if (name.length < 2 || !isValidEmail(email)) {
    res.status(400).json({ message: 'Valid name (2+ chars) and email are required.' });
    return;
  }

  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }

  let updated;
  try {
    updated = await db.updateAdmin(req.admin.id, { name, email });
  } catch (err) {
    const e = err as { code?: number; status?: number; message?: string };
    if (e?.status === 503) {
      res.status(503).json({ message: 'Database connection unavailable. Please try again shortly.' });
      return;
    }
    if (e?.code === 11000 || e?.status === 409) {
      res.status(409).json({ message: 'That email address is already in use.' });
      return;
    }
    throw err;
  }
  if (!updated) {
    res.status(404).json({ message: 'Admin profile not found.' });
    return;
  }

  const refreshedToken = issueToken(updated);
  appendSessionCookie(req, res, refreshedToken, 8 * 60 * 60);

  res.json({
    token: refreshedToken,
    admin: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    },
  });
}

export async function changeAdminPassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  if (!req.admin) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }

  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  const passwordErr = validatePasswordStrength(newPassword);
  if (passwordErr) {
    res.status(400).json({ message: passwordErr });
    return;
  }

  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }

  const admin = await db.findAdminById(req.admin.id);
  if (!admin) {
    res.status(404).json({ message: 'Admin record not found.' });
    return;
  }

  const matches = await bcrypt.compare(currentPassword, admin.password);
  if (!matches) {
    res.status(400).json({ message: 'Current password is incorrect.' });
    return;
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  const updated = await db.updateAdmin(admin.id, {
    password: newHash,
    tokenVersion: (admin.tokenVersion ?? 0) + 1,
  });
  const refreshedToken = updated ? issueToken(updated) : undefined;
  if (refreshedToken) {
    appendSessionCookie(req, res, refreshedToken, 8 * 60 * 60);
  }
  res.json({
    message: 'Password updated in MongoDB successfully.',
    token: refreshedToken,
    admin: updated
      ? {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
        }
      : undefined,
  });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please provide a valid email address.' });
    return;
  }

  const baseUrl = getCanonicalBaseUrl();
  if (!baseUrl) {
    res.status(503).json({ message: 'Password reset service is not configured. Contact the site administrator.' });
    return;
  }

  const resetThrottle = isAccountThrottled('forgot', email, 3);
  if (resetThrottle.throttled) {
    res.json({
      message:
        'If an account matches that email, a password reset link has been sent. Ensure email settings (Resend or SMTP) are configured.',
    });
    return;
  }

  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }

  const admin = await db.findAdminByEmail(email);
  if (admin) {
    recordAccountAttempt('forgot', email, 15 * 60 * 1000);
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await db.updateAdmin(admin.id, {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: expiresAt,
    });

    const settings = await db.getSettings();
    const resetUrl = `${baseUrl.replace(/\/$/, '')}/admin?resetToken=${rawToken}`;
    await sendPasswordResetEmail(admin.email, resetUrl, settings.companyName);
  }

  res.json({
    message:
      'If an account matches that email, a password reset link has been sent. Ensure email settings (Resend or SMTP) are configured.',
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  const passwordErr = validatePasswordStrength(newPassword);
  if (!token || passwordErr) {
    res.status(400).json({ message: passwordErr || 'Valid reset token is required.' });
    return;
  }

  if (env.mongodbUri && mongoose.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const admin = await db.findAdminByResetTokenHash(tokenHash);

  if (!admin || !admin.resetTokenExpiresAt || new Date(admin.resetTokenExpiresAt).getTime() < Date.now()) {
    res.status(400).json({ message: 'Password reset link is invalid or has expired.' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.updateAdmin(admin.id, {
    password: passwordHash,
    tokenVersion: (admin.tokenVersion ?? 0) + 1,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });

  res.json({ message: 'Your cloud admin password has been reset. You can now sign in.' });
}
