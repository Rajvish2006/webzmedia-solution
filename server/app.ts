import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import { connectDatabase } from './config/db.js';
import { env, isOriginAllowed, isProductionEnvironment } from './config/env.js';
import { sanitizeBodyMiddleware } from './middleware/auth.js';
import { createApiRouter } from './routes/apiRoutes.js';
import { UPLOADS_DIR } from './services/mediaService.js';
import { renderRobotsTxt, renderSeoHtml, renderSitemapXml } from './services/seoRenderer.js';

export async function createApp(): Promise<{ app: Express; dbMode: 'mongodb' | 'local-store' }> {
  const { mode: dbMode } = await connectDatabase();
  const app = express();

  app.set('trust proxy', 1);

  const imgOrigins = [
    "'self'",
    'data:',
    'blob:',
    'https://res.cloudinary.com',
    'https://*.google-analytics.com',
    'https://*.googletagmanager.com',
  ];
  const connectOrigins = [
    "'self'",
    'https://www.google-analytics.com',
    'https://region1.google-analytics.com',
    'https://www.googletagmanager.com',
    ...env.allowedOrigins,
  ];

  app.use(
    helmet({
      contentSecurityPolicy: isProductionEnvironment()
        ? {
            useDefaults: true,
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://www.googletagmanager.com'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: imgOrigins,
              connectSrc: connectOrigins,
              frameSrc: ["'none'"],
              frameAncestors: ["'self'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (isOriginAllowed(origin)) {
          callback(null, true);
          return;
        }
        if (!isProductionEnvironment() && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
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

  // Uploaded media directory with hardened headers (raster images only; sandboxed CSP)
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use(
    ['/uploads', '/api/uploads'],
    (req, res, next) => {
      const rawUrl = String(req.originalUrl || req.url || '');
      if (rawUrl.includes('..') || rawUrl.includes('\\') || /%2e/i.test(rawUrl) || /%5c/i.test(rawUrl)) {
        res.status(400).json({ message: 'Invalid file path.' });
        return;
      }
      next();
    },
    express.static(UPLOADS_DIR, {
      dotfiles: 'deny',
      index: false,
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        res.setHeader('Cache-Control', 'public, max-age=86400');
        if (!/\.(jpg|jpeg|png|webp)$/i.test(filePath)) {
          res.setHeader('Content-Disposition', 'attachment');
        }
      },
    }),
    (_req, res) => {
      res.status(404).json({ message: 'File not found.' });
    }
  );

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

  // REST API (never indexed by search engines)
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  }, createApiRouter(dbMode));

  return { app, dbMode };
}

export function attachErrorHandler(app: Express): void {
  app.use(
    (
      err: Error & { status?: number; code?: number },
      _req: Request,
      res: Response,
      _next: NextFunction
    ) => {
      if (err instanceof URIError || err.name === 'URIError') {
        res.status(400).json({ message: 'Invalid URL encoding.' });
        return;
      }
      if (err.code === 11000) {
        res.status(409).json({ message: 'A record with this unique value already exists.' });
        return;
      }
      if (err.name === 'ValidationError' || err.name === 'CastError') {
        res.status(400).json({ message: 'Invalid request data provided.' });
        return;
      }
      const isDbError =
        err.name === 'MongooseServerSelectionError' ||
        err.name === 'MongoNetworkError' ||
        /mongodb|topology|buffering timed out/i.test(err.message || '');
      console.error('[Server Error]:', err.name || 'Error', err.code || '');
      if (isDbError) {
        res.status(503).json({ message: 'Database connection unavailable. Please try again shortly.' });
        return;
      }
      const status =
        typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
      res
        .status(status)
        .json({ message: status === 500 ? 'An unexpected server error occurred.' : err.message });
    }
  );
}
