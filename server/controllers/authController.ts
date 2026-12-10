import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/dataStore.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { isValidEmail, sanitizeString } from '../validators/input.js';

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
  const hasBootstrapEnv = Boolean(env.adminEmail && env.adminBootstrapPassword);
  res.json({
    needsSetup: adminCount === 0 && !hasBootstrapEnv,
    bootstrapConfigured: hasBootstrapEnv,
  });
}

export async function setupInitialAdmin(req: Request, res: Response): Promise<void> {
  const adminCount = await db.countAdmins();
  const hasBootstrapEnv = Boolean(env.adminEmail && env.adminBootstrapPassword);

  if (adminCount > 0 || hasBootstrapEnv) {
    res.status(403).json({ message: 'Admin account setup is already completed and locked.' });
    return;
  }

  const name = sanitizeString(req.body.name, 80) || 'Admin';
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
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ message: 'Email and password are required.' });
    return;
  }

  // Env-configured bootstrap admin always works as an authoritative override when configured
  if (
    env.adminEmail &&
    env.adminBootstrapPassword &&
    email === env.adminEmail &&
    password === env.adminBootstrapPassword
  ) {
    let existing = await db.findAdminByEmail(email);
    if (!existing) {
      const passwordHash = await bcrypt.hash(password, 12);
      existing = await db.createAdmin({
        name: 'Webz Administrator',
        email,
        password: passwordHash,
        role: 'super_admin',
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      });
    }
    const token = issueToken(existing);
    res.json({
      token,
      admin: {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        role: existing.role,
      },
    });
    return;
  }

  const admin = await db.findAdminByEmail(email);
  if (!admin) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const token = issueToken(admin);
  res.json({
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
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
  res.json({ message: 'Password updated successfully.' });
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
      'If an account matches that email, a password reset link has been sent. Ensure SMTP settings are configured in your environment.',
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

  res.json({ message: 'Your password has been reset. You can now sign in.' });
}
