import crypto from 'crypto';
import mongoose from 'mongoose';
import { env, isProductionEnvironment } from '../config/env.js';
import { CaptchaChallengeModel } from '../models/mongooseModels.js';

interface MemoryChallenge {
  answerHash: string;
  nonce: string;
  attempts: number;
  expiresAt: number;
}

const CAPTCHA_TTL_MS = 10 * 60 * 1000;
const MAX_CAPTCHA_ATTEMPTS = 5;
const devMemoryChallenges = new Map<string, MemoryChallenge>();

function isMongoReady(): boolean {
  return mongoose.connection.readyState === 1;
}

function hashAnswer(challengeId: string, nonce: string, answer: string): string {
  return crypto
    .createHmac('sha256', env.captchaSecret)
    .update(`${challengeId}:${nonce}:${answer}`)
    .digest('hex');
}

function pruneDevChallenges(now: number): void {
  for (const [id, entry] of devMemoryChallenges.entries()) {
    if (now > entry.expiresAt) {
      devMemoryChallenges.delete(id);
    }
  }
  if (devMemoryChallenges.size > 5000) {
    const oldestKey = devMemoryChallenges.keys().next().value;
    if (oldestKey) devMemoryChallenges.delete(oldestKey);
  }
}

export async function createCaptchaChallenge(): Promise<{ question: string; token: string }> {
  const a = crypto.randomInt(2, 15);
  const b = crypto.randomInt(1, 12);
  const answer = String(a + b);
  const challengeId = crypto.randomUUID();
  const nonce = crypto.randomBytes(16).toString('hex');
  const answerHash = hashAnswer(challengeId, nonce, answer);
  const expiresAtDate = new Date(Date.now() + CAPTCHA_TTL_MS);

  if (isMongoReady()) {
    await CaptchaChallengeModel.create({
      challengeId,
      answerHash,
      nonce,
      attempts: 0,
      expiresAt: expiresAtDate,
    });
  } else if (!isProductionEnvironment()) {
    pruneDevChallenges(Date.now());
    devMemoryChallenges.set(challengeId, {
      answerHash,
      nonce,
      attempts: 0,
      expiresAt: expiresAtDate.getTime(),
    });
  } else {
    throw new Error('Verification service is temporarily unavailable.');
  }

  // Never include the answer or its hash in the client token
  return {
    question: `What is ${a} + ${b}?`,
    token: challengeId,
  };
}

export async function verifyCaptchaToken(challengeId: string, userAnswer: string): Promise<boolean> {
  if (!challengeId || !userAnswer || typeof challengeId !== 'string' || typeof userAnswer !== 'string') {
    return false;
  }
  const cleanId = challengeId.trim();
  const cleanAnswer = userAnswer.trim();
  if (!/^[0-9a-f-]{36}$/i.test(cleanId) || !/^\d{1,3}$/.test(cleanAnswer)) {
    return false;
  }

  const now = new Date();

  if (isMongoReady()) {
    // Atomically increment attempt count only if still active and below max attempts
    const doc = (await CaptchaChallengeModel.findOneAndUpdate(
      {
        challengeId: cleanId,
        expiresAt: { $gt: now },
        attempts: { $lt: MAX_CAPTCHA_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { new: true }
    ).lean()) as { answerHash: string; nonce: string; attempts: number } | null;

    if (!doc) return false;

    const expectedBuf = Buffer.from(doc.answerHash, 'hex');
    const providedBuf = Buffer.from(hashAnswer(cleanId, doc.nonce, cleanAnswer), 'hex');
    const matches =
      expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!matches) {
      if (doc.attempts >= MAX_CAPTCHA_ATTEMPTS) {
        await CaptchaChallengeModel.deleteOne({ challengeId: cleanId });
      }
      return false;
    }

    // Atomically consume challenge once to prevent replay attacks across concurrent Lambda instances
    const consumed = await CaptchaChallengeModel.findOneAndDelete({
      challengeId: cleanId,
      expiresAt: { $gt: now },
    });
    return Boolean(consumed);
  }

  if (isProductionEnvironment()) {
    return false;
  }

  const entry = devMemoryChallenges.get(cleanId);
  if (!entry || Date.now() > entry.expiresAt || entry.attempts >= MAX_CAPTCHA_ATTEMPTS) {
    devMemoryChallenges.delete(cleanId);
    return false;
  }

  entry.attempts += 1;
  const expectedBuf = Buffer.from(entry.answerHash, 'hex');
  const providedBuf = Buffer.from(hashAnswer(cleanId, entry.nonce, cleanAnswer), 'hex');
  const matches =
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!matches) {
    if (entry.attempts >= MAX_CAPTCHA_ATTEMPTS) {
      devMemoryChallenges.delete(cleanId);
    }
    return false;
  }

  devMemoryChallenges.delete(cleanId);
  return true;
}
