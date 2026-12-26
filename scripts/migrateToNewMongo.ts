import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import {
  AdminModel,
  BlogModel,
  EnquiryModel,
  PortfolioModel,
  PricingModel,
  ServiceModel,
  TestimonialModel,
  WebsiteSettingsModel,
} from '../server/models/mongooseModels.js';

dotenv.config();

interface PlainStore {
  admins?: Record<string, unknown>[];
  services?: Record<string, unknown>[];
  pricing?: Record<string, unknown>[];
  enquiries?: Record<string, unknown>[];
  blogs?: Record<string, unknown>[];
  portfolio?: Record<string, unknown>[];
  testimonials?: Record<string, unknown>[];
  settings?: Record<string, unknown> | null;
}

function stripMetaFields(doc: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...doc };
  delete copy._id;
  delete copy.id;
  delete copy.__v;
  return copy;
}

async function readSourceData(sourceUri: string, fromLocal: boolean): Promise<PlainStore> {
  if (fromLocal) {
    const storePath = path.resolve(process.cwd(), 'data', 'store.json');
    if (!fs.existsSync(storePath)) {
      throw new Error(`Local store file not found at ${storePath}`);
    }
    const raw = fs.readFileSync(storePath, 'utf-8');
    return JSON.parse(raw) as PlainStore;
  }

  const sourceConn = await mongoose.createConnection(sourceUri, {
    serverSelectionTimeoutMS: 8000,
  }).asPromise();

  try {
    const db = sourceConn.db;
    if (!db) {
      throw new Error('Failed to access source MongoDB database handle.');
    }

    const fetchAll = async (name: string): Promise<Record<string, unknown>[]> => {
      const exists = await db.listCollections({ name }).hasNext();
      if (!exists) return [];
      return (await db.collection(name).find({}).toArray()) as Record<string, unknown>[];
    };

    const settingsDocs = await fetchAll('websitesettings');
    return {
      admins: await fetchAll('admins'),
      services: await fetchAll('services'),
      pricing: await fetchAll('pricings'),
      enquiries: await fetchAll('enquiries'),
      blogs: await fetchAll('blogs'),
      portfolio: await fetchAll('portfolios'),
      testimonials: await fetchAll('testimonials'),
      settings: settingsDocs[0] ?? null,
    };
  } finally {
    await sourceConn.close();
  }
}

async function upsertCollection(
  label: string,
  model: mongoose.Model<mongoose.Document>,
  items: Record<string, unknown>[],
  filterFor: (item: Record<string, unknown>) => Record<string, unknown>,
  options: { apply: boolean; overwrite: boolean }
): Promise<void> {
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const raw of items) {
    const data = stripMetaFields(raw);
    const filter = filterFor(data);
    const existing = await model.findOne(filter).lean();

    if (existing) {
      if (options.overwrite) {
        if (options.apply) {
          await model.updateOne(filter, { $set: data });
        }
        updated += 1;
      } else {
        skipped += 1;
      }
      continue;
    }

    if (options.apply) {
      await model.create(data);
    }
    created += 1;
  }

  console.info(
    `[${label}] source=${items.length} create=${created} update=${updated} skip=${skipped}`
  );
}

async function main() {
  const apply = process.argv.includes('--apply');
  const overwrite = process.argv.includes('--overwrite');
  const fromLocal = process.argv.includes('--from-local');

  const sourceUri = process.env.SOURCE_MONGODB_URI?.trim() || '';
  const targetUri =
    process.env.TARGET_MONGODB_URI?.trim() || process.env.MONGODB_URI?.trim() || '';

  if (!targetUri) {
    console.error('Error: TARGET_MONGODB_URI (or MONGODB_URI) environment variable is required.');
    process.exit(1);
  }
  if (!fromLocal && !sourceUri) {
    console.error(
      'Error: Provide SOURCE_MONGODB_URI to copy from an old MongoDB database, or pass --from-local to migrate data/store.json.'
    );
    process.exit(1);
  }
  if (!fromLocal && sourceUri === targetUri) {
    console.error('Error: SOURCE_MONGODB_URI and TARGET_MONGODB_URI must be different databases.');
    process.exit(1);
  }

  console.info(
    `Starting MongoDB migration (${fromLocal ? 'data/store.json' : 'SOURCE_MONGODB_URI'} -> target, mode=${apply ? 'APPLY' : 'DRY-RUN'}, overwrite=${overwrite})...`
  );

  const source = await readSourceData(sourceUri, fromLocal);

  await mongoose.connect(targetUri, { serverSelectionTimeoutMS: 8000 });
  try {
    await Promise.all([
      AdminModel.syncIndexes(),
      ServiceModel.syncIndexes(),
      PricingModel.syncIndexes(),
      EnquiryModel.syncIndexes(),
      BlogModel.syncIndexes(),
      PortfolioModel.syncIndexes(),
      TestimonialModel.syncIndexes(),
      WebsiteSettingsModel.syncIndexes(),
    ]);

    await upsertCollection(
      'admins',
      AdminModel,
      source.admins || [],
      (d) => ({
        singletonKey: d.singletonKey || 'primary-admin',
      }),
      { apply, overwrite }
    );

    await upsertCollection(
      'services',
      ServiceModel,
      source.services || [],
      (d) => ({ slug: String(d.slug || '').toLowerCase() }),
      { apply, overwrite }
    );

    await upsertCollection(
      'pricing',
      PricingModel,
      source.pricing || [],
      (d) => ({ category: d.category, title: d.title }),
      { apply, overwrite }
    );

    await upsertCollection(
      'enquiries',
      EnquiryModel,
      source.enquiries || [],
      (d) => ({ enquiryCode: d.enquiryCode }),
      { apply, overwrite }
    );

    await upsertCollection(
      'blogs',
      BlogModel,
      source.blogs || [],
      (d) => ({ slug: String(d.slug || '').toLowerCase() }),
      { apply, overwrite }
    );

    await upsertCollection(
      'portfolio',
      PortfolioModel,
      source.portfolio || [],
      (d) => ({ slug: String(d.slug || '').toLowerCase() }),
      { apply, overwrite }
    );

    await upsertCollection(
      'testimonials',
      TestimonialModel,
      source.testimonials || [],
      (d) => ({
        customerName: d.customerName,
        companyName: d.companyName,
        review: d.review,
      }),
      { apply, overwrite }
    );

    if (source.settings) {
      const settingsData = stripMetaFields(source.settings);
      const existingSettings = await WebsiteSettingsModel.findOne().lean();
      if (existingSettings) {
        if (overwrite) {
          if (apply) {
            await WebsiteSettingsModel.updateOne({ _id: existingSettings._id }, { $set: settingsData });
          }
          console.info('[settings] source=1 create=0 update=1 skip=0');
        } else {
          console.info('[settings] source=1 create=0 update=0 skip=1');
        }
      } else {
        if (apply) {
          await WebsiteSettingsModel.create(settingsData);
        }
        console.info('[settings] source=1 create=1 update=0 skip=0');
      }
    } else {
      console.info('[settings] source=0 create=0 update=0 skip=0');
    }

    if (!apply) {
      console.info('Dry run complete. Re-run with --apply to write records to the target MongoDB database.');
    } else {
      console.info('Migration complete. Indexes synced and records written to the target MongoDB database.');
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('Migration failed:', (err as Error).message || 'Unknown error');
  process.exit(1);
});
