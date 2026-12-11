import crypto from 'crypto';
import { env } from '../config/env.js';

const usedNonces = new Map<string, number>();

function pruneExpiredNonces(now: number): void {
  for (const [nonce, exp] of usedNonces.entries()) {
    if (now > exp) {
      usedNonces.delete(nonce);
    }
  }
  if (usedNonces.size > 5000) {
    const oldestKey = usedNonces.keys().next().value;
    if (oldestKey) {
      usedNonces.delete(oldestKey);
    }
  }
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', env.captchaSecret).update(payloadB64).digest('hex');
}

export function createCaptchaChallenge(): { question: string; token: string } {
  const a = crypto.randomInt(2, 12);
  const b = crypto.randomInt(1, 10);
  const answer = String(a + b);
  const exp = Date.now() + 15 * 60 * 1000;
  const nonce = crypto.randomBytes(8).toString('hex');

  const payloadB64 = Buffer.from(JSON.stringify({ answer, exp, nonce })).toString('base64url');
  const signature = signPayload(payloadB64);

  return {
    question: `What is ${a} + ${b}?`,
    token: `${payloadB64}.${signature}`,
  };
}

export function verifyCaptchaToken(token: string, userAnswer: string): boolean {
  if (!token || !userAnswer) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, providedSig] = parts;

  const expectedSig = signPayload(payloadB64);
  if (providedSig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(providedSig), Buffer.from(expectedSig))) {
    return false;
  }

  try {
    const now = Date.now();
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      answer: string;
      exp: number;
      nonce: string;
    };
    if (now > parsed.exp) return false;
    if (usedNonces.has(parsed.nonce)) return false;
    if (parsed.answer !== userAnswer.trim()) return false;

    pruneExpiredNonces(now);
    usedNonces.set(parsed.nonce, parsed.exp);
    return true;
  } catch {
    return false;
  }
}
