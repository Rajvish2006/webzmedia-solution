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

export default async function handler(req: Request, res: Response) {
  const { app } = await getApp();
  return app(req, res);
}
