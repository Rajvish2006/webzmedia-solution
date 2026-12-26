import fs from 'fs';
import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
import { createServer as createViteServer } from 'vite';
import { attachErrorHandler, createApp } from './server/app.js';
import { env } from './server/config/env.js';
import { renderSeoHtml } from './server/services/seoRenderer.js';

async function startServer() {
  const { app, dbMode } = await createApp();

  // Vite middleware in dev, crawler-ready SSR + static build in production
  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get('*', async (req, res, next) => {
      const accept = req.headers.accept || '';
      if (
        req.path.startsWith('/api') ||
        req.path.startsWith('/src') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/node_modules') ||
        req.path.includes('.') ||
        !accept.includes('text/html')
      ) {
        return next();
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const { statusCode, html } = await renderSeoHtml(req, transformed);
        res.status(statusCode).type('text/html').end(html);
      } catch (e) {
        next(e);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req, res) => {
      const { statusCode, html } = await renderSeoHtml(req);
      res.status(statusCode).type('text/html').send(html);
    });
  }

  attachErrorHandler(app);

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.info(`Webz Media Solution server listening on port ${env.port} (${dbMode})`);
  });

  const shutdown = (signal: string) => {
    console.info(`Received ${signal}; shutting down gracefully...`);
    server.close(async () => {
      try {
        if (mongoose.connection.readyState !== 0) {
          await mongoose.disconnect();
        }
      } catch (err) {
        console.error('Error during MongoDB disconnect:', (err as Error).name);
      } finally {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  const errName = err instanceof Error ? err.name : 'StartupError';
  const safeMsg =
    err instanceof Error
      ? err.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted-mongodb-uri]')
      : 'Unexpected startup error';
  console.error(`Failed to start server: ${errName} — ${safeMsg}`);
  process.exit(1);
});
