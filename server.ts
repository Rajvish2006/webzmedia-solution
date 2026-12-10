import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/config/db.js';
import { env } from './server/config/env.js';
import { sanitizeBodyMiddleware } from './server/middleware/auth.js';
import { createApiRouter } from './server/routes/apiRoutes.js';
import { db } from './server/services/dataStore.js';
import { UPLOADS_DIR } from './server/services/mediaService.js';

async function startServer() {
  const { mode: dbMode } = await connectDatabase();
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  const allowedOrigins = new Set(
    [env.appUrl, env.frontendUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'].filter(Boolean)
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin) || env.nodeEnv !== 'production') {
          callback(null, true);
        } else {
          callback(new Error('CORS policy blocked this origin.'));
        }
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeBodyMiddleware);

  // Uploaded media directory
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));

  // REST API
  app.use('/api', createApiRouter(dbMode));

  // Dynamic robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  // Dynamic XML Sitemap
  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const [services, blogs, portfolio] = await Promise.all([
      db.listServices(false),
      db.listBlogs(false),
      db.listPortfolio(false),
    ]);

    const staticPaths = [
      '/',
      '/about',
      '/services',
      '/pricing',
      '/portfolio',
      '/blog',
      '/contact',
      '/enquiry',
      '/privacy-policy',
      '/terms-and-conditions',
      '/refund-policy',
    ];

    const urls = [
      ...staticPaths.map((p) => ({ loc: `${baseUrl}${p}`, lastmod: new Date().toISOString() })),
      ...services.map((s) => ({ loc: `${baseUrl}/services/${s.slug}`, lastmod: s.updatedAt })),
      ...blogs.map((b) => ({ loc: `${baseUrl}/blog/${b.slug}`, lastmod: b.updatedAt })),
      ...portfolio.map((p) => ({ loc: `${baseUrl}/portfolio/${p.slug}`, lastmod: p.updatedAt })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${new Date(u.lastmod).toISOString().split('T')[0]}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.type('application/xml').send(xml);
  });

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

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]:', err.message);
    res.status(500).json({ message: 'An unexpected server error occurred.' });
  });

  app.listen(env.port, '0.0.0.0', () => {
    console.info(`Webz Media Solution server listening on port ${env.port} (${dbMode})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
