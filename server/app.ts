import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { sanitizeBodyMiddleware } from './middleware/auth.js';
import { createApiRouter } from './routes/apiRoutes.js';
import { UPLOADS_DIR } from './services/mediaService.js';
import { renderRobotsTxt, renderSeoHtml, renderSitemapXml } from './services/seoRenderer.js';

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
  app.use(['/uploads', '/api/uploads'], express.static(UPLOADS_DIR));

  // Dynamic robots.txt (available directly and via Vercel /api/robots.txt rewrite)
  app.get(['/robots.txt', '/api/robots.txt'], async (req, res) => {
    const content = await renderRobotsTxt(req);
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.type('text/plain').send(content);
  });

  // Dynamic XML Sitemap (available directly and via Vercel /api/sitemap.xml rewrite)
  app.get(['/sitemap.xml', '/api/sitemap.xml'], async (req, res) => {
    const xml = await renderSitemapXml(req);
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    res.type('application/xml').send(xml);
  });

  // Vercel SSR crawler-ready HTML route
  app.get('/api/ssr', async (req, res) => {
    const { statusCode, html, isNoIndex } = await renderSeoHtml(req);
    if (isNoIndex) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    } else {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    }
    res.status(statusCode).type('text/html').send(html);
  });

  // REST API
  app.use('/api', createApiRouter(dbMode));

  return { app, dbMode };
}

export function attachErrorHandler(app: Express): void {
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]:', err.message);
    res.status(500).json({ message: 'An unexpected server error occurred.' });
  });
}
