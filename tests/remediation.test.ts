import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { execFileSync } from 'node:child_process';
import { createCaptchaChallenge, verifyCaptchaToken } from '../server/services/captchaService.js';
import { storeUploadedImage } from '../server/services/mediaService.js';
import {
  isSafeMediaOrLinkUrl,
  parseOptionalIsoDate,
  sanitizeHeaderValue,
  sanitizeRichText,
  validatePasswordStrength,
} from '../server/validators/input.js';
import { db } from '../server/services/dataStore.js';
import { isSameOriginMutationAllowed, uploadLimiter } from '../server/middleware/auth.js';
import { createApiRouter } from '../server/routes/apiRoutes.js';
import { resolveBaseUrl } from '../server/services/seoRenderer.js';
import type { Request } from 'express';

// Valid 1x1 PNG buffer (magic bytes + minimal IHDR/IDAT/IEND)
const VALID_PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63f80f00000101000518d84e0000000049454e44ae426082',
  'hex'
);

function parseMathAnswer(question: string): string {
  const m = question.match(/(\d+)\s*\+\s*(\d+)/);
  assert.ok(m, `Expected math question, got: ${question}`);
  return String(Number(m[1]) + Number(m[2]));
}

describe('CAPTCHA hardening', () => {
  it('never leaks the answer in token and consumes token once', async () => {
    const challenge = await createCaptchaChallenge();
    const answer = parseMathAnswer(challenge.question);

    // Token must be an opaque UUID with no base64 payload or delimiter
    assert.match(challenge.token, /^[0-9a-f-]{36}$/i);
    assert.equal(challenge.token.includes('.'), false);

    // Wrong answer rejected
    const wrong = await verifyCaptchaToken(challenge.token, String(Number(answer) + 1));
    assert.equal(wrong, false);

    // Right answer accepted once
    const ok = await verifyCaptchaToken(challenge.token, answer);
    assert.equal(ok, true);

    // Replay rejected
    const replay = await verifyCaptchaToken(challenge.token, answer);
    assert.equal(replay, false);
  });

  it('locks out a challenge after 5 failed attempts', async () => {
    const challenge = await createCaptchaChallenge();
    const answer = parseMathAnswer(challenge.question);
    const wrongAnswer = String(Number(answer) + 9);

    for (let i = 0; i < 5; i++) {
      const result = await verifyCaptchaToken(challenge.token, wrongAnswer);
      assert.equal(result, false);
    }

    // 6th attempt even with right answer must fail
    const afterLock = await verifyCaptchaToken(challenge.token, answer);
    assert.equal(afterLock, false);
  });
});

describe('Input validation & sanitization', () => {
  it('strips dangerous HTML blocks and URI schemes from rich text', () => {
    const dirty =
      'Hello <script>alert(1)</script><img src=x onerror=alert(2)><svg onload=alert(3)>javascript:evil() vbscript:bad() data:text/html,x World';
    const clean = sanitizeRichText(dirty);
    assert.equal(/<script|<img|<svg|onerror|onload|javascript:|vbscript:|data:/i.test(clean), false);
    assert.ok(clean.includes('Hello'));
    assert.ok(clean.includes('World'));
  });

  it('strips CR/LF from email header values', () => {
    const clean = sanitizeHeaderValue('Re: Quote\r\nBcc: attacker@evil.com\nNext');
    assert.equal(clean.includes('\r'), false);
    assert.equal(clean.includes('\n'), false);
  });

  it('validates optional ISO dates strictly', () => {
    assert.deepEqual(parseOptionalIsoDate(undefined), { ok: true });
    assert.deepEqual(parseOptionalIsoDate(''), { ok: true });
    const bad = parseOptionalIsoDate('not-a-date');
    assert.equal(bad.ok, false);
    const good = parseOptionalIsoDate('2026-12-20T00:00:00Z');
    assert.equal(good.ok, true);
    if (good.ok) assert.ok(good.iso?.startsWith('2026-12-20'));
  });

  it('enforces password min 8 non-space chars and max 72 UTF-8 bytes', () => {
    assert.ok(validatePasswordStrength('short'));
    assert.ok(validatePasswordStrength('        '));
    assert.ok(validatePasswordStrength('a'.repeat(73)));
    assert.ok(validatePasswordStrength('😀'.repeat(19))); // 76 bytes
    assert.equal(validatePasswordStrength('StrongPass123!'), null);
  });

  it('blocks directory traversal and javascript: URLs', () => {
    assert.equal(isSafeMediaOrLinkUrl('/uploads/../../etc/passwd'), false);
    assert.equal(isSafeMediaOrLinkUrl('//evil.com/x.png'), false);
    assert.equal(isSafeMediaOrLinkUrl('javascript:alert(1)'), false);
    assert.equal(isSafeMediaOrLinkUrl('/uploads/photo.webp'), true);
    assert.equal(isSafeMediaOrLinkUrl('https://res.cloudinary.com/demo/image/upload/sample.webp'), true);
  });
});

describe('API route hardening', () => {
  it('rate limits the authenticated media upload route', () => {
    const router = createApiRouter('local-store');
    const uploadRoute = (
      router as unknown as {
        stack: Array<{ route?: { path?: string; stack?: Array<{ handle: unknown }> } }>;
      }
    ).stack.find((layer) => layer.route?.path === '/upload');

    assert.ok(uploadRoute?.route);
    assert.equal(uploadRoute.route.stack?.[0]?.handle, uploadLimiter);
  });
});

describe('Media upload hardening', () => {
  it('rejects SVG uploads outright', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    await assert.rejects(
      () =>
        storeUploadedImage({
          buffer: svg,
          mimetype: 'image/svg+xml',
          originalname: 'logo.svg',
          size: svg.length,
        }),
      /Unsupported/i
    );
  });

  it('rejects fake PNG with invalid magic bytes', async () => {
    const fake = Buffer.from('not really a png file contents here');
    await assert.rejects(
      () =>
        storeUploadedImage({
          buffer: fake,
          mimetype: 'image/png',
          originalname: 'fake.png',
          size: fake.length,
        }),
      /Unsupported|invalid/i
    );
  });

  it('accepts valid PNG magic bytes in dev mode', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const result = await storeUploadedImage({
      buffer: VALID_PNG_BYTES,
      mimetype: 'application/octet-stream', // ignored; magic bytes win
      originalname: 'valid.png',
      size: VALID_PNG_BYTES.length,
    });
    assert.equal(result.storage, 'local');
    assert.match(result.url, /^\/uploads\/[0-9a-f-]+\.png$/i);
    // Clean up test file
    const filePath = path.resolve(process.cwd(), result.url.slice(1));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  });
});

describe('Production host & CSRF hardening', () => {
  it('rejects spoofed Host/X-Forwarded-Host and Origin in production mode', () => {
    const code = `
      import assert from 'node:assert/strict';
      import { resolveBaseUrl } from './server/services/seoRenderer.js';
      import { isSameOriginMutationAllowed } from './server/middleware/auth.js';
      import { validateProductionSecurityEnv } from './server/config/env.js';

      validateProductionSecurityEnv();

      const spoofedReq = {
        protocol: 'https',
        headers: {
          host: 'evil.example.com',
          'x-forwarded-host': 'phish.example.com',
          'x-forwarded-proto': 'https',
          origin: 'https://evil.example.com',
        },
        get(name) { return this.headers[name.toLowerCase()]; },
      };

      assert.equal(resolveBaseUrl(spoofedReq), 'https://webzmedia.co.in');
      assert.equal(isSameOriginMutationAllowed(spoofedReq), false);

      const validReq = {
        protocol: 'https',
        headers: {
          host: 'evil.example.com',
          origin: 'https://webzmedia.co.in',
        },
        get(name) { return this.headers[name.toLowerCase()]; },
      };
      assert.equal(isSameOriginMutationAllowed(validReq), true);
      console.log('PROD_SECURITY_OK');
    `;
    const out = execFileSync('npx', ['tsx', '-e', code], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/dummy-check',
        JWT_SECRET: 'A9xK2mP7qR4tW8yZ1bC5dF3gH6jL0nV2',
        APP_URL: 'https://webzmedia.co.in',
        FRONTEND_URL: 'https://webzmedia.co.in',
      },
      encoding: 'utf-8',
    });
    assert.ok(out.includes('PROD_SECURITY_OK'));
  });

  it('blocks production startup when JWT_SECRET is missing', () => {
    assert.throws(() => {
      execFileSync(
        'npx',
        ['tsx', '-e', "import { validateProductionSecurityEnv } from './server/config/env.js'; validateProductionSecurityEnv();"],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            NODE_ENV: 'production',
            MONGODB_URI: 'mongodb://127.0.0.1:27017/dummy-check',
            JWT_SECRET: '',
            APP_URL: 'https://webzmedia.co.in',
          },
          stdio: 'pipe',
        }
      );
    });
  });

  it('allows matching local origin in dev and rejects cross-origin', () => {
    const crossOriginReq = {
      headers: {
        host: 'localhost:3000',
        origin: 'https://attacker.example',
      },
    } as unknown as Request;
    assert.equal(isSameOriginMutationAllowed(crossOriginReq), false);

    const sameOriginReq = {
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
      },
    } as unknown as Request;
    assert.equal(isSameOriginMutationAllowed(sameOriginReq), true);
  });

  it('resolves base URL cleanly in dev', () => {
    const devReq = {
      protocol: 'http',
      headers: { host: 'localhost:3000' },
      get(name: string) {
        return name.toLowerCase() === 'host' ? 'localhost:3000' : undefined;
      },
    } as unknown as Request;
    assert.equal(resolveBaseUrl(devReq), 'http://localhost:3000');
  });
});

describe('DataStore aggregation & pagination (local fallback)', () => {
  it('returns exact dashboard stats keys without throwing', async () => {
    const stats = await db.getDashboardStats();
    for (const key of [
      'totalEnquiries',
      'newEnquiries',
      'totalServices',
      'totalBlogs',
      'totalPortfolio',
      'totalTestimonials',
      'totalPricingPackages',
      'recentEnquiries',
    ] as const) {
      assert.ok(key in stats, `Missing key ${key}`);
    }
    assert.ok(Array.isArray(stats.recentEnquiries));
    assert.ok(stats.recentEnquiries.length <= 5);
  });

  it('supports paginated queries for services and blogs', async () => {
    const svcPage = await db.listServicesPaginated(false, { page: 1, limit: 3 });
    assert.equal(svcPage.page, 1);
    assert.equal(svcPage.limit, 3);
    assert.ok(svcPage.items.length <= 3);
    assert.ok(svcPage.total >= svcPage.items.length);
    assert.ok(svcPage.totalPages >= 1);

    const blogPage = await db.listBlogsPaginated(false, { page: 1, limit: 2 });
    assert.equal(blogPage.page, 1);
    assert.equal(blogPage.limit, 2);
    assert.ok(blogPage.items.length <= 2);
  });
});

describe('MongoDB health, rate limiter & CAPTCHA fallback resilience', () => {
  it('reports live database status without exposing URIs or credentials', async () => {
    const { getDatabaseHealthStatus } = await import('../server/config/db.js');
    const health = getDatabaseHealthStatus();
    assert.ok(['mongodb', 'local-store'].includes(health.database));
    assert.equal(typeof health.connected, 'boolean');
    assert.ok(['connected', 'connecting', 'disconnecting', 'disconnected'].includes(health.state));
    const serialized = JSON.stringify(health);
    assert.equal(/mongodb(\+srv)?:\/\//i.test(serialized), false);
    assert.equal(/password|secret|token|uri/i.test(serialized), false);
  });

  it('enforces 429 rate limits (not 503) in production mode when MongoDB is offline', () => {
    const code = `
      import assert from 'node:assert/strict';
      import { forgotPasswordLimiter } from './server/middleware/auth.js';
      import { createCaptchaChallenge, verifyCaptchaToken } from './server/services/captchaService.js';

      async function main() {
        // Verify CAPTCHA works cleanly in production mode without MongoDB
        const challenge = await createCaptchaChallenge();
        const match = challenge.question.match(/(\\d+)\\s*\\+\\s*(\\d+)/);
        assert.ok(match);
        const ans = String(Number(match[1]) + Number(match[2]));
        assert.equal(await verifyCaptchaToken(challenge.token, ans), true);
        assert.equal(await verifyCaptchaToken(challenge.token, ans), false);

        // Verify forgotPasswordLimiter enforces max=10 then returns 429, never 503
        const makeRes = () => ({
          statusCode: 200,
          headers: {},
          body: null,
          setHeader(k, v) { this.headers[k] = v; },
          status(c) { this.statusCode = c; return this; },
          json(b) { this.body = b; return this; },
        });

        const req = { ip: '198.51.100.42', headers: {}, socket: { remoteAddress: '198.51.100.42' } };
        for (let i = 0; i < 10; i++) {
          const res = makeRes();
          let nextCalled = false;
          await forgotPasswordLimiter(req, res, () => { nextCalled = true; });
          assert.equal(nextCalled, true, 'Request ' + (i + 1) + ' should pass');
          assert.notEqual(res.statusCode, 503);
        }
        const blockedRes = makeRes();
        let blockedNext = false;
        await forgotPasswordLimiter(req, blockedRes, () => { blockedNext = true; });
        assert.equal(blockedNext, false);
        assert.equal(blockedRes.statusCode, 429);
        console.log('FALLBACK_OK');
      }
      main().catch((err) => { console.error(err); process.exit(1); });
    `;
    const out = execFileSync('npx', ['tsx', '-e', code], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'production',
        MONGODB_URI: '',
        JWT_SECRET: 'A9xK2mP7qR4tW8yZ1bC5dF3gH6jL0nV2',
        APP_URL: 'https://webzmedia.co.in',
      },
      encoding: 'utf-8',
    });
    assert.ok(out.includes('FALLBACK_OK'));
  });

  it('keeps admin fetch, create, and update strictly on MongoDB when configured or in production', () => {
    const code = `
      import assert from 'node:assert/strict';
      import { db } from './server/services/dataStore.js';

      async function main() {
        await assert.rejects(() => db.countAdmins(), (err) => err?.status === 503);
        await assert.rejects(() => db.findPrimaryAdmin(), (err) => err?.status === 503);
        await assert.rejects(() => db.findAdminByEmail('admin@example.com'), (err) => err?.status === 503);
        await assert.rejects(
          () => db.createAdmin({
            name: 'Test Admin',
            email: 'admin@example.com',
            password: 'hashed-password',
            role: 'super_admin',
            seededTag: 'test',
            resetTokenHash: null,
            resetTokenExpiresAt: null,
          }),
          (err) => err?.status === 503
        );
        await assert.rejects(() => db.updateAdmin('adm-1', { name: 'Updated' }), (err) => err?.status === 503);
        console.log('ADMIN_MONGO_ONLY_OK');
      }
      main().catch((err) => { console.error(err); process.exit(1); });
    `;
    const out = execFileSync('npx', ['tsx', '-e', code], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/dummy-check',
        JWT_SECRET: 'A9xK2mP7qR4tW8yZ1bC5dF3gH6jL0nV2',
        APP_URL: 'https://webzmedia.co.in',
      },
      encoding: 'utf-8',
    });
    assert.ok(out.includes('ADMIN_MONGO_ONLY_OK'));
  });
});

