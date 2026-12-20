import { Request } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getCanonicalBaseUrl, env, isHostAllowed, isProductionEnvironment } from '../config/env.js';
import { db } from './dataStore.js';
import { escapeHtml } from '../validators/input.js';

let cachedShellHtml: string | null = null;
const __moduleDir = path.dirname(fileURLToPath(import.meta.url));

export function resolveBaseUrl(req: Request): string {
  const canonical = getCanonicalBaseUrl();
  if (isProductionEnvironment()) {
    // Never trust arbitrary Host / X-Forwarded-Host headers in production
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const requestHost = forwardedHost || String(req.get('host') || '').trim();
    if (requestHost && isHostAllowed(requestHost)) {
      return `https://${requestHost}`;
    }
    return canonical || 'https://webzmedia.co.in';
  }

  // Development: allow local preview hosts safely
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : typeof forwardedProto === 'string'
      ? forwardedProto.split(',')[0].trim()
      : req.protocol || 'http';
  const safeProto = proto === 'https' ? 'https' : 'http';
  const host = String(req.get('host') || '').trim();
  if (host && /^[a-z0-9.\-:]+$/i.test(host)) {
    return `${safeProto}://${host}`;
  }
  return canonical || `http://localhost:${env.port}`;
}

export function readBuiltHtmlShell(): string | null {
  if (isProductionEnvironment() && cachedShellHtml) {
    return cachedShellHtml;
  }
  const candidates = [
    path.resolve(process.cwd(), 'api', '_index.html'),
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(__moduleDir, '..', '..', 'api', '_index.html'),
    path.resolve(__moduleDir, '..', '..', 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      if (isProductionEnvironment()) {
        cachedShellHtml = content;
      }
      return content;
    }
  }
  return null;
}

function safeJsonLd(payload: unknown): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}

function normalizeRoutePath(req: Request): string {
  const queryPath = typeof req.query.__path === 'string' ? req.query.__path : '';
  const raw = queryPath || req.path || '/';
  const clean = raw.startsWith('/') ? raw : `/${raw}`;
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

function safeDecodeSlug(rawSlug: string): string | null {
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return null;
  }
}

const STATIC_ROUTE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Webz Media Solution — Digital Marketing & Web Agency',
    description:
      'Webz Media Solution delivers SEO, Meta & WhatsApp marketing, custom website design, and business email services in Kolkata.',
  },
  '/about': {
    title: 'About Us — Webz Media Solution | Kolkata Digital Agency',
    description:
      'Learn about Webz Media Solution in Baguiati, Kolkata—our web engineering, SEO, Meta & WhatsApp automation, and creative team.',
  },
  '/services': {
    title: 'Digital Marketing, Meta, Email & Creative Services | Webz Media Solution',
    description:
      'Explore 16+ services: custom website design, e-commerce, SEO, Meta Click-to-WhatsApp funnels, WhatsApp Business API, and email marketing.',
  },
  '/pricing': {
    title: 'Pricing & Packages | Webz Media Solution',
    description:
      'Compare flexible digital marketing, website development, SEO, Meta & WhatsApp, and business email automation packages.',
  },
  '/portfolio': {
    title: 'Portfolio & Client Case Studies | Webz Media Solution',
    description:
      'Explore client websites, e-commerce storefronts, local SEO campaigns, and paid acquisition results delivered by Webz Media Solution.',
  },
  '/blog': {
    title: 'Digital Marketing & Web Strategy Blog | Webz Media Solution',
    description:
      'Practical guides on local SEO, Google Ads conversion rates, Meta & WhatsApp funnels, email deliverability, and web engineering.',
  },
  '/contact': {
    title: 'Contact Us — Baguiati, Kolkata Studio | Webz Media Solution',
    description:
      'Contact Webz Media Solution at CD-279, Narayantala East, Baguiati, Kolkata. Call +91 9330187707 or send an online enquiry.',
  },
  '/enquiry': {
    title: 'Request a Free Quote & Consultation | Webz Media Solution',
    description:
      'Book a free digital consultation for website development, SEO, Meta & WhatsApp marketing, or business email automation.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Webz Media Solution',
    description: 'How Webz Media Solution collects, protects, and processes client enquiry data.',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions | Webz Media Solution',
    description: 'Service terms, project scope, and payment conditions for Webz Media Solution engagements.',
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy | Webz Media Solution',
    description: 'Milestone billing, cancellation, and refund terms for Webz Media Solution services.',
  },
};

export async function renderRobotsTxt(req: Request): Promise<string> {
  const baseUrl = resolveBaseUrl(req);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ].join('\n');
}

export async function renderSitemapXml(req: Request): Promise<string> {
  const baseUrl = resolveBaseUrl(req);
  const [services, blogs, portfolio] = await Promise.all([
    db.listServices(false),
    db.listBlogs(false),
    db.listPortfolio(false),
  ]);

  const staticPaths = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/services', priority: '0.9', changefreq: 'weekly' },
    { path: '/pricing', priority: '0.9', changefreq: 'weekly' },
    { path: '/portfolio', priority: '0.8', changefreq: 'weekly' },
    { path: '/blog', priority: '0.8', changefreq: 'weekly' },
    { path: '/about', priority: '0.7', changefreq: 'monthly' },
    { path: '/contact', priority: '0.8', changefreq: 'monthly' },
    { path: '/enquiry', priority: '0.8', changefreq: 'monthly' },
    { path: '/privacy-policy', priority: '0.3', changefreq: 'yearly' },
    { path: '/terms-and-conditions', priority: '0.3', changefreq: 'yearly' },
    { path: '/refund-policy', priority: '0.3', changefreq: 'yearly' },
  ];

  const today = new Date().toISOString().split('T')[0];
  const entries = [
    ...staticPaths.map((item) => ({
      loc: `${baseUrl}${item.path}`,
      lastmod: today,
      changefreq: item.changefreq,
      priority: item.priority,
    })),
    ...services.map((s) => ({
      loc: `${baseUrl}/services/${encodeURIComponent(s.slug)}`,
      lastmod: new Date(s.updatedAt).toISOString().split('T')[0],
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...blogs.map((b) => ({
      loc: `${baseUrl}/blog/${encodeURIComponent(b.slug)}`,
      lastmod: new Date(b.updatedAt).toISOString().split('T')[0],
      changefreq: 'monthly',
      priority: '0.7',
    })),
    ...portfolio.map((p) => ({
      loc: `${baseUrl}/portfolio/${encodeURIComponent(p.slug)}`,
      lastmod: new Date(p.updatedAt).toISOString().split('T')[0],
      changefreq: 'monthly',
      priority: '0.7',
    })),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
}

export async function renderSeoHtml(
  req: Request,
  templateHtml?: string
): Promise<{ statusCode: number; html: string; isNoIndex: boolean }> {
  const shell = templateHtml || readBuiltHtmlShell();
  if (!shell) {
    return {
      statusCode: 500,
      html: '<!doctype html><html><body>Webz Media Solution build output not found.</body></html>',
      isNoIndex: true,
    };
  }

  const baseUrl = resolveBaseUrl(req);
  const routePath = normalizeRoutePath(req);
  const isAdminRoute = routePath === '/admin' || routePath.startsWith('/admin/');

  const [settings, activeServices, publishedBlogs] = await Promise.all([
    db.getSettings(),
    db.listServices(false),
    db.listBlogs(false),
  ]);

  let statusCode = 200;
  let pageTitle = settings.seoSettings.defaultTitle || `${settings.companyName} — Digital Marketing & Web Agency`;
  let pageDescription =
    settings.seoSettings.defaultDescription ||
    'Webz Media Solution delivers SEO, Meta & WhatsApp marketing, custom website design, and business email services in Kolkata.';
  let pageKeywords = settings.seoSettings.keywords || '';
  let ogType: 'website' | 'article' = 'website';
  let ogImagePath = settings.homepageContent.heroImage || '/src/assets/images/hero_agency_workspace_1796722607358.webp';
  let pageHeading = settings.homepageContent.heroTitle || settings.companyName;
  let pageSummary = settings.homepageContent.heroSubtitle || pageDescription;
  const pageSchemas: Record<string, unknown>[] = [];

  if (isAdminRoute) {
    pageTitle = `Admin Sign In | ${settings.companyName}`;
    pageDescription = 'Administrator portal for Webz Media Solution.';
    pageHeading = 'Admin Portal';
  } else if (STATIC_ROUTE_META[routePath]) {
    if (routePath !== '/') {
      pageTitle = STATIC_ROUTE_META[routePath].title;
      pageDescription = STATIC_ROUTE_META[routePath].description;
      pageHeading = STATIC_ROUTE_META[routePath].title.split('|')[0].trim();
      pageSummary = STATIC_ROUTE_META[routePath].description;
    } else if (settings.seoSettings.defaultTitle) {
      pageTitle = settings.seoSettings.defaultTitle;
      pageDescription = settings.seoSettings.defaultDescription;
    }
  } else if (routePath.startsWith('/services/')) {
    const slug = safeDecodeSlug(routePath.replace('/services/', ''));
    const srv = slug ? await db.findServiceBySlug(slug) : null;
    if (srv && srv.status === 'active') {
      pageTitle = srv.seo?.metaTitle || `${srv.title} | ${settings.companyName}`;
      pageDescription = srv.seo?.metaDescription || srv.shortDescription;
      pageKeywords = srv.seo?.keywords || pageKeywords;
      if (srv.image) ogImagePath = srv.image;
      pageHeading = srv.title;
      pageSummary = srv.description;
      pageSchemas.push({
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: srv.title,
        description: srv.shortDescription,
        provider: {
          '@type': 'ProfessionalService',
          name: settings.companyName,
          url: baseUrl,
        },
        areaServed: 'India',
      });
    } else {
      statusCode = 404;
      pageTitle = `Service Not Found | ${settings.companyName}`;
      pageDescription = 'The requested service could not be found.';
      pageHeading = 'Service Not Found';
      pageSummary = 'The requested service could not be found.';
    }
  } else if (routePath.startsWith('/blog/')) {
    const slug = safeDecodeSlug(routePath.replace('/blog/', ''));
    const post = slug ? await db.findBlogBySlug(slug) : null;
    if (post && post.status === 'published') {
      ogType = 'article';
      pageTitle = post.seo?.metaTitle || `${post.title} | ${settings.companyName}`;
      pageDescription = post.seo?.metaDescription || post.excerpt;
      pageKeywords = post.seo?.keywords || post.tags.join(', ');
      if (post.featuredImage) ogImagePath = post.featuredImage;
      pageHeading = post.title;
      pageSummary = `${post.excerpt} — ${post.content.slice(0, 600)}`;
      pageSchemas.push({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt,
        author: { '@type': 'Person', name: post.author },
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        publisher: { '@type': 'Organization', name: settings.companyName },
      });
    } else {
      statusCode = 404;
      pageTitle = `Article Not Found | ${settings.companyName}`;
      pageDescription = 'The requested article could not be found.';
      pageHeading = 'Article Not Found';
      pageSummary = 'The requested article could not be found.';
    }
  } else if (routePath.startsWith('/portfolio/')) {
    const slug = safeDecodeSlug(routePath.replace('/portfolio/', ''));
    const project = slug ? await db.findPortfolioBySlug(slug) : null;
    if (project && project.status === 'active') {
      pageTitle = `${project.title} — Case Study | ${settings.companyName}`;
      pageDescription = project.description.slice(0, 160);
      if (project.thumbnail) ogImagePath = project.thumbnail;
      pageHeading = project.title;
      pageSummary = project.description;
      pageSchemas.push({
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: project.title,
        description: project.description,
        creator: { '@type': 'Organization', name: settings.companyName },
      });
    } else {
      statusCode = 404;
      pageTitle = `Project Not Found | ${settings.companyName}`;
      pageDescription = 'The requested project could not be found.';
      pageHeading = 'Project Not Found';
      pageSummary = 'The requested project could not be found.';
    }
  } else {
    statusCode = 404;
    pageTitle = `Page Not Found | ${settings.companyName}`;
    pageDescription = 'The requested page could not be found.';
    pageHeading = 'Page Not Found';
    pageSummary = 'The requested page could not be found.';
  }

  const canonicalUrl = `${baseUrl}${routePath}`;
  const fullOgImage = ogImagePath.startsWith('http')
    ? ogImagePath
    : `${baseUrl}${ogImagePath.startsWith('/') ? ogImagePath : `/${ogImagePath}`}`;
  const googleVerification =
    settings.seoSettings.googleSearchConsoleTag?.trim() || env.googleSiteVerification || '';
  const robotsContent =
    isAdminRoute || statusCode === 404
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1';

  const baseSchemas: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: settings.companyName,
      url: baseUrl,
      telephone: settings.phone,
      email: settings.email,
      description: pageDescription,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'CD-279, Narayantala East, Baguiati',
        addressLocality: 'Kolkata',
        addressRegion: 'West Bengal',
        postalCode: '700059',
        addressCountry: 'IN',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: settings.companyName,
      url: baseUrl,
    },
    ...pageSchemas,
  ];

  const extraHeadTags = [
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    pageKeywords ? `<meta name="keywords" content="${escapeHtml(pageKeywords)}" />` : '',
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(fullOgImage)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(fullOgImage)}" />`,
    googleVerification
      ? `<meta name="google-site-verification" content="${escapeHtml(googleVerification)}" />`
      : '',
    `<script id="webz-jsonld-ssr" type="application/ld+json">${safeJsonLd(baseSchemas)}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');

  const crawlerBody = isAdminRoute
    ? '<main style="padding:2rem;font-family:sans-serif"><h1>Admin Sign In</h1></main>'
    : `<main style="max-width:72rem;margin:0 auto;padding:2rem;font-family:sans-serif;color:#143B28">
      <header>
        <a href="/">${escapeHtml(settings.companyName)}</a>
        <nav aria-label="Primary">
          <a href="/about">About Us</a> |
          <a href="/services">Services</a> |
          <a href="/pricing">Pricing</a> |
          <a href="/portfolio">Portfolio</a> |
          <a href="/blog">Blog</a> |
          <a href="/contact">Contact Us</a> |
          <a href="/enquiry">Enquire Now</a>
        </nav>
      </header>
      <section>
        <h1>${escapeHtml(pageHeading)}</h1>
        <p>${escapeHtml(pageSummary)}</p>
      </section>
      <section>
        <h2>Our Digital Services</h2>
        <ul>
          ${activeServices
            .map(
              (s) =>
                `<li><a href="/services/${escapeHtml(s.slug)}">${escapeHtml(s.title)}</a> — ${escapeHtml(s.shortDescription)}</li>`
            )
            .join('\n          ')}
        </ul>
      </section>
      ${
        publishedBlogs.length > 0
          ? `<section>
        <h2>Latest Insights</h2>
        <ul>
          ${publishedBlogs
            .slice(0, 6)
            .map((b) => `<li><a href="/blog/${escapeHtml(b.slug)}">${escapeHtml(b.title)}</a></li>`)
            .join('\n          ')}
        </ul>
      </section>`
          : ''
      }
      <footer>
        <p>${escapeHtml(settings.address)} · ${escapeHtml(settings.phone)} · ${escapeHtml(settings.email)}</p>
      </footer>
    </main>`;

  let html = shell;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${robotsContent}" />`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(pageDescription)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(pageDescription)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(pageDescription)}" />`
  );
  html = html.replace('<!--WEBZ_SEO_HEAD-->', extraHeadTags);
  html = html.replace('<!--WEBZ_SEO_BODY-->', crawlerBody);

  return {
    statusCode,
    html,
    isNoIndex: isAdminRoute || statusCode === 404,
  };
}
