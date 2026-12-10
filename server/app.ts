import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { sanitizeBodyMiddleware } from './middleware/auth.js';
import { createApiRouter } from './routes/apiRoutes.js';
import { db } from './services/dataStore.js';
import { UPLOADS_DIR } from './services/mediaService.js';

export async function createApp(): Promise<{ app: Express; dbMode: 'mongodb' | 'local-store' }> {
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
    [
      env.appUrl,
      env.frontendUrl,
      env.vercelUrl,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ].filter(Boolean)
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.has(origin) ||
          env.nodeEnv !== 'production' ||
          /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
        ) {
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

  return { app, dbMode };
}

export function attachErrorHandler(app: Express): void {
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]:', err.message);
    res.status(500).json({ message: 'An unexpected server error occurred.' });
  });
}
