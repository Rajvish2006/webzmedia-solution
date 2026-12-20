import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { AdminModel } from '../server/models/mongooseModels.js';
import { isValidEmail, sanitizeString, validatePasswordStrength } from '../server/validators/input.js';

dotenv.config();

async function main() {
  const mongoUri = process.env.MONGODB_URI?.trim() || '';
  const name = sanitizeString(process.env.ADMIN_NAME || 'Webz Administrator', 80);
  const email = sanitizeString(process.env.ADMIN_EMAIL || '', 120).toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!mongoUri) {
    console.error('Error: MONGODB_URI environment variable is required.');
    process.exit(1);
  }
  if (!isValidEmail(email)) {
    console.error('Error: A valid ADMIN_EMAIL environment variable is required.');
    process.exit(1);
  }
  const passwordErr = validatePasswordStrength(password);
  if (passwordErr) {
    console.error(`Error: ADMIN_PASSWORD is invalid (${passwordErr})`);
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
  try {
    const existingCount = await AdminModel.countDocuments();
    if (existingCount > 0) {
      console.error('Refused: An administrator account already exists. No records were modified.');
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await AdminModel.create({
      name,
      email,
      password: passwordHash,
      role: 'super_admin',
      singletonKey: 'primary-admin',
      tokenVersion: 0,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    console.info('Success: Primary administrator account created.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Seed script failed:', (err as Error).message || 'Unknown error');
  process.exit(1);
});
