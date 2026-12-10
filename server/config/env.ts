import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral fallback ensures tokens remain valid for the running process without hardcoding secrets
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');
const ephemeralCaptchaSecret = crypto.randomBytes(32).toString('hex');

const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  appUrl: process.env.APP_URL || process.env.FRONTEND_URL || vercelUrl || 'http://localhost:3000',
  frontendUrl: process.env.FRONTEND_URL || process.env.APP_URL || vercelUrl || '',
  vercelUrl,
  isVercel: Boolean(process.env.VERCEL),
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || ephemeralJwtSecret,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET?.trim() || ephemeralRefreshSecret,
  captchaSecret: process.env.JWT_SECRET?.trim() || ephemeralCaptchaSecret,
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
