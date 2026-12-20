import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { PricingModel, ServiceModel } from '../server/models/mongooseModels.js';

dotenv.config();

async function main() {
  const apply = process.argv.includes('--apply');
  const mongoUri = process.env.MONGODB_URI?.trim() || '';
  if (!mongoUri) {
    console.error('Error: MONGODB_URI environment variable is required.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
  try {
    const serviceFilter = { slug: 'video-editing-colour-grading' };
    const pricingFilter = { category: 'Video & Colour Grading' };

    const matchingServices = await ServiceModel.countDocuments(serviceFilter);
    const matchingPricing = await PricingModel.countDocuments(pricingFilter);

    console.info(
      `Found ${matchingServices} legacy service record(s) and ${matchingPricing} legacy pricing record(s).`
    );

    if (!apply) {
      console.info('Dry run complete. Re-run with --apply to remove these legacy records.');
      return;
    }

    const svcResult = await ServiceModel.deleteMany(serviceFilter);
    const prcResult = await PricingModel.deleteMany(pricingFilter);
    console.info(
      `Removed ${svcResult.deletedCount} legacy service record(s) and ${prcResult.deletedCount} legacy pricing record(s).`
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Migration script failed:', (err as Error).message || 'Unknown error');
  process.exit(1);
});
