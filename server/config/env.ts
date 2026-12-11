import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');
const ephemeralCaptchaSecret = crypto.randomBytes(32).toString('hex');

const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
const vercelBranchUrl = process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '';
const vercelProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : '';

export const JWT_ISSUER = 'webz-media-solution';
export const JWT_AUDIENCE = 'webz-media-admin';

export function isProductionEnvironment(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
}

const rawJwtSecret = process.env.JWT_SECRET?.trim() || '';
const rawRefreshSecret = process.env.JWT_REFRESH_SECRET?.trim() || '';

const devFallbackAppUrl = isProductionEnvironment() ? '' : 'http://localhost:3000';
const configuredAppUrl =
  process.env.APP_URL?.trim() ||
  process.env.FRONTEND_URL?.trim() ||
  vercelProductionUrl ||
  vercelUrl ||
  devFallbackAppUrl;

const allowedOrigins = Array.from(
  new Set(
    [
      process.env.APP_URL?.trim() || '',
      process.env.FRONTEND_URL?.trim() || '',
      vercelProductionUrl,
      vercelUrl,
      vercelBranchUrl,
      ...(isProductionEnvironment() ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000']),
    ].filter(Boolean)
  )
);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  appUrl: configuredAppUrl,
  frontendUrl: process.env.FRONTEND_URL?.trim() || process.env.APP_URL?.trim() || vercelProductionUrl || vercelUrl || '',
  vercelUrl,
  vercelProductionUrl,
  vercelBranchUrl,
  allowedOrigins,
  isVercel: Boolean(process.env.VERCEL),
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: isProductionEnvironment() ? rawJwtSecret : rawJwtSecret || ephemeralJwtSecret,
  jwtRefreshSecret: isProductionEnvironment()
    ? rawRefreshSecret || rawJwtSecret
    : rawRefreshSecret || rawJwtSecret || ephemeralRefreshSecret,
  captchaSecret: isProductionEnvironment() ? rawJwtSecret : rawJwtSecret || ephemeralCaptchaSecret,
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
  adminBootstrapPassword:
    process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim() || process.env.ADMIN_PASSWORD?.trim() || '',
  googleSiteVerification: process.env.GOOGLE_SITE_VERIFICATION?.trim() || '',
  email: {
    resendApiKey: process.env.RESEND_API_KEY?.trim() || '',
    host: process.env.EMAIL_HOST?.trim() || '',
    port: Number(process.env.EMAIL_PORT) || 587,
    user: process.env.EMAIL_USER?.trim() || '',
    password: process.env.EMAIL_PASSWORD?.trim() || '',
    from: process.env.EMAIL_FROM?.trim() || 'info@webzmedia.co.in',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
  },
};

export function validateProductionSecurityEnv(): void {
  if (!isProductionEnvironment()) {
    return;
  }

  if (!env.mongodbUri) {
    throw new Error('Startup blocked: MONGODB_URI environment variable is required in production.');
  }

  if (!rawJwtSecret) {
    throw new Error('Startup blocked: JWT_SECRET environment variable is required in production.');
  }

  if (rawJwtSecret.length < 32) {
    throw new Error('Startup blocked: JWT_SECRET must be at least 32 characters long in production.');
  }

  if (new Set(rawJwtSecret).size < 12) {
    throw new Error('Startup blocked: JWT_SECRET does not have sufficient cryptographic entropy.');
  }

  if (/^(secret|changeme|default|password|jwt_secret|123456|admin)/i.test(rawJwtSecret)) {
    throw new Error('Startup blocked: JWT_SECRET uses a weak placeholder value.');
  }

  if (rawJwtSecret === env.mongodbUri) {
    throw new Error('Startup blocked: JWT_SECRET must never match MONGODB_URI.');
  }
}
