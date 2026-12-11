import type { Request, Response } from 'express';
import { attachErrorHandler, createApp } from '../server/app.js';
import { ensureDatabaseConnected } from '../server/config/db.js';

let cachedAppPromise: ReturnType<typeof createApp> | null = null;

async function getApp() {
  if (!cachedAppPromise) {
    cachedAppPromise = createApp()
      .then((ctx) => {
        attachErrorHandler(ctx.app);
        return ctx;
      })
      .catch((err) => {
        cachedAppPromise = null;
        throw err;
      });
  }
  const ctx = await cachedAppPromise;
  await ensureDatabaseConnected();
  return ctx;
}

function normalizeVercelRewriteUrl(req: Request): void {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'https://vercel-internal.invalid');
  const vercelPath = parsed.searchParams.get('__vercel_path');
  if (vercelPath) {
    parsed.searchParams.delete('__vercel_path');
    const cleanPath = vercelPath.startsWith('/') ? vercelPath : `/${vercelPath}`;
    const qs = parsed.searchParams.toString();
    req.url = qs ? `${cleanPath}?${qs}` : cleanPath;
  }
}

export default async function handler(req: Request, res: Response) {
  normalizeVercelRewriteUrl(req);
  try {
    const { app } = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel Startup/DB Error]:', (err as Error).name || 'StartupError');
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        message: 'Service initialization failed. Verify JWT_SECRET and MONGODB_URI environment configuration.',
      })
    );
  }
}
