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

  const allowedOrigins = new Set(env.allowedOrigins);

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

  app.use((req, _res, next) => {
    const reqAny = req as Request & { _body?: boolean };
    if (req.body && typeof req.body === 'object' && !reqAny._body) {
      reqAny._body = true;
    }
    next();
  });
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
  app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const isDbError =
      err.name === 'MongooseServerSelectionError' ||
      err.name === 'MongoNetworkError' ||
      /mongodb|topology|buffering timed out/i.test(err.message || '');
    console.error('[Server Error]:', err.name || 'Error');
    if (isDbError) {
      res.status(503).json({ message: 'Database connection unavailable. Please try again shortly.' });
      return;
    }
    const status = typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({ message: status === 500 ? 'An unexpected server error occurred.' : err.message });
  });
}
