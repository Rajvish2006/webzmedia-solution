import type { Request, Response } from 'express';
import { attachErrorHandler, createApp } from '../server/app.js';
import { ensureDatabaseConnected, getDatabaseHealthStatus } from '../server/config/db.js';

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

function normalizeVercelRewriteUrl(req: Request): boolean {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'https://vercel-internal.invalid');
  const vercelPath = parsed.searchParams.get('__vercel_path');
  if (vercelPath) {
    if (
      vercelPath.includes('..') ||
      vercelPath.includes('\\') ||
      /%2e/i.test(vercelPath) ||
      /%5c/i.test(vercelPath)
    ) {
      return false;
    }
    parsed.searchParams.delete('__vercel_path');
    const cleanPath = vercelPath.startsWith('/') ? vercelPath : `/${vercelPath}`;
    const qs = parsed.searchParams.toString();
    req.url = qs ? `${cleanPath}?${qs}` : cleanPath;
  }
  return true;
}

export default async function handler(req: Request, res: Response) {
  if (!normalizeVercelRewriteUrl(req)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Invalid request path.' }));
    return;
  }
  try {
    const { app } = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel Startup/DB Error]:', (err as Error).name || 'StartupError');
    const dbHealth = getDatabaseHealthStatus();
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.end(
      JSON.stringify({
        status: 'error',
        database: dbHealth.database,
        connected: dbHealth.connected,
        state: dbHealth.state,
        reason: dbHealth.reason,
        message: 'Service temporarily unavailable. Verify production environment and MongoDB configuration.',
      })
    );
  }
}
