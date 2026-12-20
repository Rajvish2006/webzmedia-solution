import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { env, isProductionEnvironment } from '../config/env.js';

export const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'webz-media-uploads')
  : path.resolve(process.cwd(), 'uploads');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function detectRasterImageFormat(buffer: Buffer): { ext: '.jpg' | '.png' | '.webp'; mime: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}

export async function storeUploadedImage(file: {
  buffer: Buffer;
  mimetype?: string;
  originalname?: string;
  size: number;
}): Promise<{ url: string; storage: 'cloudinary' | 'local' }> {
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image size must be between 1 byte and 5 MB.');
  }

  // Validate original file extension if provided (explicitly rejects .svg, .html, executables)
  if (file.originalname) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
      throw new Error('Unsupported file extension. Only JPG, PNG, and WebP images are allowed.');
    }
  }

  // Never trust client-declared MIME alone; derive true format strictly from file magic bytes
  const detected = detectRasterImageFormat(file.buffer);
  if (!detected) {
    throw new Error('Unsupported or invalid image format. Only valid JPG, PNG, and WebP raster images are allowed.');
  }

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });

    const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'webz-media-solution',
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
          format: detected.ext.slice(1),
        },
        (err, result) => {
          if (err || !result?.secure_url) return reject(err || new Error('Cloudinary upload failed.'));
          resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    return { url: uploadResult.secure_url, storage: 'cloudinary' };
  }

  if (isProductionEnvironment() || env.isVercel) {
    throw new Error(
      'Persistent media storage is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const safeFilename = `${crypto.randomUUID()}${detected.ext}`;
  const resolvedDest = path.resolve(UPLOADS_DIR, safeFilename);
  if (!resolvedDest.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid destination path.');
  }

  fs.writeFileSync(resolvedDest, file.buffer, { mode: 0o644 });
  return { url: `/uploads/${safeFilename}`, storage: 'local' };
}
