import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/dataStore.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { isValidEmail, sanitizeString } from '../validators/input.js';

function timingSafeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function issueToken(admin: { id: string; email: string; name: string; role: string }): string {
  return jwt.sign(
    {
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    env.jwtSecret,
    { expiresIn: '8h' }
  );
}

export async function getAuthStatus(_req: Request, res: Response): Promise<void> {
  const adminCount = await db.countAdmins();
  const hasEnvAdmin = Boolean(env.adminEmail && env.adminBootstrapPassword);
  res.json({
    adminConfigured: adminCount > 0 || hasEnvAdmin,
    cloudAdminExists: adminCount > 0,
    databaseMode: mongoose.connection.readyState === 1 ? 'mongodb' : 'local-store',
  });
}

export async function activateCloudAdmin(req: Request, res: Response): Promise<void> {
  const adminCount = await db.countAdmins();
  if (adminCount > 0) {
    res.status(403).json({ message: 'Single cloud admin is already registered. Please sign in.' });
    return;
  }

  const name = sanitizeString(req.body.name, 80) || 'Webz Administrator';
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid admin email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await db.createAdmin({
      name,
      email,
      password: passwordHash,
      role: 'super_admin',
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    const token = issueToken(created);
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
    res.status(403).json({ message: (err as Error).message || 'Single admin is already active.' });
  }
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ message: 'Email and password are required.' });
    return;
  }

  // Primary path: authenticate against the single cloud admin stored in MongoDB / store
  const primaryAdmin = await db.findPrimaryAdmin();
  if (primaryAdmin) {
    if (primaryAdmin.email.toLowerCase() !== email) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, primaryAdmin.password);
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const token = issueToken(primaryAdmin);
    res.json({
      token,
      admin: {
        id: primaryAdmin.id,
        name: primaryAdmin.name,
        email: primaryAdmin.email,
        role: primaryAdmin.role,
      },
    });
    return;
  }

  // Fallback path if database has 0 admins yet and optional env credentials exist
  if (env.adminEmail && env.adminBootstrapPassword) {
    if (email !== env.adminEmail || !timingSafeEquals(password, env.adminBootstrapPassword)) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await db.createAdmin({
      name: 'Webz Administrator',
      email,
      password: passwordHash,
      role: 'super_admin',
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    const token = issueToken(created);
    res.json({
      token,
      admin: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
      },
    });
    return;
  }

  res.status(404).json({
    message: 'No cloud admin account exists yet. Activate your single MongoDB admin below.',
  });
}

export async function logoutAdmin(_req: Request, res: Response): Promise<void> {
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

  if (!name || !isValidEmail(email)) {
    res.status(400).json({ message: 'Valid name and email are required.' });
    return;
  }

  const updated = await db.updateAdmin(req.admin.id, { name, email });
  if (!updated) {
    res.status(404).json({ message: 'Admin profile not found.' });
    return;
  }

  res.json({
    admin: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    },
  });
}

export async function changeAdminPassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.admin) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }

  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (newPassword.length < 8) {
    res.status(400).json({ message: 'New password must be at least 8 characters long.' });
    return;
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
  await db.updateAdmin(admin.id, { password: newHash });
  res.json({ message: 'Password updated in MongoDB successfully.' });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please provide a valid email address.' });
    return;
  }

  const admin = await db.findAdminByEmail(email);
  if (admin) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await db.updateAdmin(admin.id, {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: expiresAt,
    });

    const settings = await db.getSettings();
    const baseUrl = env.frontendUrl || env.appUrl;
    const resetUrl = `${baseUrl.replace(/\/$/, '')}/admin?resetToken=${rawToken}`;
    await sendPasswordResetEmail(admin.email, resetUrl, settings.companyName);
  }

  res.json({
    message:
      'If an account matches that email, a password reset link has been sent. Ensure email settings (Resend or SMTP) are configured.',
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!token || newPassword.length < 8) {
    res.status(400).json({ message: 'Valid reset token and password (8+ characters) are required.' });
    return;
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
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });

  res.json({ message: 'Your cloud admin password has been reset. You can now sign in.' });
}
