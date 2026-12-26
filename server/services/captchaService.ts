import crypto from 'crypto';
import mongoose from 'mongoose';
import { ensureDatabaseConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { CaptchaChallengeModel } from '../models/mongooseModels.js';

interface MemoryChallenge {
  answerHash: string;
  nonce: string;
  attempts: number;
  expiresAt: number;
}

const CAPTCHA_TTL_MS = 10 * 60 * 1000;
const MAX_CAPTCHA_ATTEMPTS = 5;
const MAX_MEMORY_CHALLENGES = 5000;
const memoryChallenges = new Map<string, MemoryChallenge>();

function isMongoReady(): boolean {
  return mongoose.connection.readyState === 1;
}

function hashAnswer(challengeId: string, nonce: string, answer: string): string {
  return crypto
    .createHmac('sha256', env.captchaSecret)
    .update(`${challengeId}:${nonce}:${answer}`)
    .digest('hex');
}

function pruneMemoryChallenges(now: number): void {
  for (const [id, entry] of memoryChallenges.entries()) {
    if (now > entry.expiresAt) {
      memoryChallenges.delete(id);
    }
  }
  while (memoryChallenges.size >= MAX_MEMORY_CHALLENGES) {
    const oldestKey = memoryChallenges.keys().next().value;
    if (!oldestKey) break;
    memoryChallenges.delete(oldestKey);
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

  if (env.mongodbUri && !isMongoReady()) {
    await ensureDatabaseConnected();
  }

  let savedToMongo = false;
  if (isMongoReady()) {
    try {
      await CaptchaChallengeModel.create({
        challengeId,
        answerHash,
        nonce,
        attempts: 0,
        expiresAt: expiresAtDate,
      });
      savedToMongo = true;
    } catch (err) {
      console.warn(
        '[CAPTCHA] MongoDB unavailable, using in-memory challenge store:',
        (err as Error)?.name || 'StorageError'
      );
    }
  }

  if (!savedToMongo) {
    pruneMemoryChallenges(Date.now());
    memoryChallenges.set(challengeId, {
      answerHash,
      nonce,
      attempts: 0,
      expiresAt: expiresAtDate.getTime(),
    });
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

  if (env.mongodbUri && !isMongoReady()) {
    await ensureDatabaseConnected();
  }

  if (isMongoReady()) {
    try {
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

      if (doc) {
        const expectedBuf = Buffer.from(doc.answerHash, 'hex');
        const providedBuf = Buffer.from(hashAnswer(cleanId, doc.nonce, cleanAnswer), 'hex');
        const matches =
          expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

        if (!matches) {
          if (doc.attempts >= MAX_CAPTCHA_ATTEMPTS) {
            await CaptchaChallengeModel.deleteOne({ challengeId: cleanId }).catch(() => {});
          }
          return false;
        }

        // Atomically consume challenge once to prevent replay attacks across concurrent instances
        const consumed = await CaptchaChallengeModel.findOneAndDelete({
          challengeId: cleanId,
          expiresAt: { $gt: now },
        });
        return Boolean(consumed);
      }

      // Challenge was not found in MongoDB; only check memory if created during an outage
      if (!memoryChallenges.has(cleanId)) {
        return false;
      }
    } catch (err) {
      console.warn(
        '[CAPTCHA] MongoDB verify unavailable, checking in-memory store:',
        (err as Error)?.name || 'StorageError'
      );
    }
  }

  const entry = memoryChallenges.get(cleanId);
  if (!entry || Date.now() > entry.expiresAt || entry.attempts >= MAX_CAPTCHA_ATTEMPTS) {
    memoryChallenges.delete(cleanId);
    return false;
  }

  entry.attempts += 1;
  const expectedBuf = Buffer.from(entry.answerHash, 'hex');
  const providedBuf = Buffer.from(hashAnswer(cleanId, entry.nonce, cleanAnswer), 'hex');
  const matches =
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!matches) {
    if (entry.attempts >= MAX_CAPTCHA_ATTEMPTS) {
      memoryChallenges.delete(cleanId);
    }
    return false;
  }

  memoryChallenges.delete(cleanId);
  return true;
}
