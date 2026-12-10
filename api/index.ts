import type { Request, Response } from 'express';
import { attachErrorHandler, createApp } from '../server/app.js';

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
  return cachedAppPromise;
}

function normalizeVercelRewriteUrl(req: Request): void {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');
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
  const { app } = await getApp();
  return app(req, res);
}
