import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

export const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'webz-media-uploads')
  : path.resolve(process.cwd(), 'uploads');

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'image/svg+xml') {
    const snippet = buffer.subarray(0, 512).toString('utf8').toLowerCase();
    return snippet.includes('<svg') && !snippet.includes('<script');
  }
  return false;
}

function isCloudinaryConfigured(): boolean {
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}

export async function storeUploadedImage(file: {
  buffer: Buffer;
  mimetype: string;
  size: number;
}): Promise<{ url: string; storage: 'cloudinary' | 'local' }> {
  const ext = ALLOWED_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new Error('Unsupported image format. Please upload JPG, PNG, WebP, or SVG.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be 5 MB or smaller.');
  }
  if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
    throw new Error('Uploaded file contents do not match the declared image format.');
  }

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
    });

    const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'webz-media-solution', resource_type: 'image' },
        (err, result) => {
          if (err || !result) return reject(err || new Error('Cloudinary upload failed.'));
          resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    return { url: uploadResult.secure_url, storage: 'cloudinary' };
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const safeFilename = `${crypto.randomUUID()}${ext}`;
  const resolvedDest = path.resolve(UPLOADS_DIR, safeFilename);
  if (!resolvedDest.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid destination path.');
  }

  fs.writeFileSync(resolvedDest, file.buffer);
  return { url: `/uploads/${safeFilename}`, storage: 'local' };
}
