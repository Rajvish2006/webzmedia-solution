import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { attachErrorHandler, createApp } from './server/app.js';
import { env } from './server/config/env.js';

async function startServer() {
  const { app, dbMode } = await createApp();

  // Vite middleware in dev, static build in production
  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  attachErrorHandler(app);

  app.listen(env.port, '0.0.0.0', () => {
    console.info(`Webz Media Solution server listening on port ${env.port} (${dbMode})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
