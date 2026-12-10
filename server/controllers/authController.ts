import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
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
    adminConfigured: hasEnvAdmin || adminCount > 0,
  });
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ message: 'Email and password are required.' });
    return;
  }

  const hasEnvAdmin = Boolean(env.adminEmail && env.adminBootstrapPassword);

  if (hasEnvAdmin) {
    if (email !== env.adminEmail) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    let admin = await db.findAdminByEmail(email);
    const matchesEnvPassword = timingSafeEquals(password, env.adminBootstrapPassword);
    const matchesStoredPassword = admin ? await bcrypt.compare(password, admin.password) : false;

    if (!matchesEnvPassword && !matchesStoredPassword) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    if (!admin) {
      const existingCount = await db.countAdmins();
      if (existingCount === 0) {
        const passwordHash = await bcrypt.hash(env.adminBootstrapPassword, 12);
        admin = await db.createAdmin({
          name: 'Webz Administrator',
          email,
          password: passwordHash,
          role: 'super_admin',
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        });
      } else {
        admin = {
          id: 'env-bootstrap-admin',
          name: 'Webz Administrator',
          email,
          password: '',
          role: 'super_admin',
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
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
    return;
  }

  const adminCount = await db.countAdmins();
  if (adminCount === 0) {
    res.status(503).json({
      message:
        'Single admin credentials are not configured. Set ADMIN_EMAIL and ADMIN_BOOTSTRAP_PASSWORD in your environment variables.',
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

  if (req.admin.id === 'env-bootstrap-admin') {
    res.json({
      admin: {
        id: req.admin.id,
        name,
        email: req.admin.email,
        role: req.admin.role,
      },
    });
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
