import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import {
  AdminModel,
  BlogModel,
  EnquiryModel,
  PortfolioModel,
  PricingModel,
  ServiceModel,
  TestimonialModel,
  WebsiteSettingsModel,
} from '../models/mongooseModels.js';
import {
  AdminRecord,
  BlogRecord,
  EnquiryRecord,
  PortfolioRecord,
  PricingRecord,
  ServiceRecord,
  TestimonialRecord,
  WebsiteSettingsRecord,
} from '../types.js';
import {
  initialBlogs,
  initialPortfolio,
  initialPricing,
  initialServices,
  initialSettings,
  initialTestimonials,
} from './seedData.js';

interface LocalStoreData {
  admins: AdminRecord[];
  services: ServiceRecord[];
  pricing: PricingRecord[];
  enquiries: EnquiryRecord[];
  blogs: BlogRecord[];
  portfolio: PortfolioRecord[];
  testimonials: TestimonialRecord[];
  settings: WebsiteSettingsRecord;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'webz-media-data')
  : path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function readLocalStore(): LocalStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const seeded: LocalStoreData = {
      admins: [],
      services: initialServices,
      pricing: initialPricing,
      enquiries: [],
      blogs: initialBlogs,
      portfolio: initialPortfolio,
      testimonials: initialTestimonials,
      settings: initialSettings,
    };
    writeLocalStore(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(STORE_FILE, 'utf-8');
  return JSON.parse(raw) as LocalStoreData;
}

function writeLocalStore(data: LocalStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

function mapDoc<T extends { id: string }>(doc: unknown): T {
  const obj = typeof (doc as { toObject?: () => Record<string, unknown> }).toObject === 'function'
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : (doc as Record<string, unknown>);
  const id = String(obj._id || obj.id || '');
  const mapped: Record<string, unknown> = { ...obj, id };
  delete mapped._id;
  delete mapped.__v;
  return mapped as T;
}

export async function ensureSeeded(): Promise<void> {
  if (isMongoConnected()) {
    const settingsCount = await WebsiteSettingsModel.countDocuments();
    if (settingsCount === 0) {
      const { id: _ignored, updatedAt: _u, ...settingsPayload } = initialSettings;
      await WebsiteSettingsModel.create(settingsPayload);
    }

    await ServiceModel.deleteMany({ slug: 'video-editing-colour-grading' });
    await PricingModel.deleteMany({ category: 'Video & Colour Grading' });

    const existingServices = await ServiceModel.find({}, { slug: 1 }).lean();
    const existingSlugs = new Set(existingServices.map((s) => String((s as { slug?: string }).slug || '').toLowerCase()));
    const missingServices = initialServices.filter((s) => !existingSlugs.has(s.slug.toLowerCase()));
    if (missingServices.length > 0) {
      await ServiceModel.insertMany(
        missingServices.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest)
      );
    }

    const existingPricing = await PricingModel.find({}, { title: 1, category: 1 }).lean();
    const existingPricingKeys = new Set(
      existingPricing.map((p) => `${(p as { category?: string }).category}::${(p as { title?: string }).title}`)
    );
    const missingPricing = initialPricing.filter(
      (p) => !existingPricingKeys.has(`${p.category}::${p.title}`)
    );
    if (missingPricing.length > 0) {
      await PricingModel.insertMany(
        missingPricing.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest)
      );
    }

    const blogCount = await BlogModel.countDocuments();
    if (blogCount === 0) {
      await BlogModel.insertMany(initialBlogs.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest));
    }
    const portfolioCount = await PortfolioModel.countDocuments();
    if (portfolioCount === 0) {
      await PortfolioModel.insertMany(initialPortfolio.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest));
    }
    const testimonialCount = await TestimonialModel.countDocuments();
    if (testimonialCount === 0) {
      await TestimonialModel.insertMany(
        initialTestimonials.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest)
      );
    }
    return;
  }

  const store = readLocalStore();
  let changed = false;
  const filteredServices = store.services.filter((s) => s.slug !== 'video-editing-colour-grading');
  if (filteredServices.length !== store.services.length) {
    store.services = filteredServices;
    changed = true;
  }
  const filteredPricing = store.pricing.filter((p) => p.category !== 'Video & Colour Grading');
  if (filteredPricing.length !== store.pricing.length) {
    store.pricing = filteredPricing;
    changed = true;
  }
  const localSlugs = new Set(store.services.map((s) => s.slug.toLowerCase()));
  for (const srv of initialServices) {
    if (!localSlugs.has(srv.slug.toLowerCase())) {
      store.services.push(srv);
      changed = true;
    }
  }
  const localPricingKeys = new Set(store.pricing.map((p) => `${p.category}::${p.title}`));
  for (const prc of initialPricing) {
    if (!localPricingKeys.has(`${prc.category}::${prc.title}`)) {
      store.pricing.push(prc);
      changed = true;
    }
  }
  if (changed) {
    writeLocalStore(store);
  }
}

const DEFAULT_ADMIN_SEED = {
  name: 'Webz Administrator',
  email: 'webzmedia@gmail.com',
  passwordHash: '$2b$12$cywiPMOFslDf4NGfm9mPKulPoRUFFY7E8QdzW1OgBrP4pjcCDol5a',
  seedTag: 'webzmedia-seed-v1',
};

async function seedPrimaryCloudAdmin(): Promise<void> {
  const existing = await db.findPrimaryAdmin();

  if (!existing) {
    await db.createAdmin({
      name: DEFAULT_ADMIN_SEED.name,
      email: DEFAULT_ADMIN_SEED.email,
      password: DEFAULT_ADMIN_SEED.passwordHash,
      role: 'super_admin',
      seededTag: DEFAULT_ADMIN_SEED.seedTag,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });
    return;
  }

  if (existing.seededTag !== DEFAULT_ADMIN_SEED.seedTag) {
    await db.updateAdmin(existing.id, {
      name: existing.name || DEFAULT_ADMIN_SEED.name,
      email: DEFAULT_ADMIN_SEED.email,
      password: DEFAULT_ADMIN_SEED.passwordHash,
      seededTag: DEFAULT_ADMIN_SEED.seedTag,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });
  }
}

export async function ensureCloudSeeded(): Promise<void> {
  await ensureSeeded();
  await seedPrimaryCloudAdmin();
}

export const db = {
  // ---------------- Admins ----------------
  async countAdmins(): Promise<number> {
    if (isMongoConnected()) {
      return AdminModel.countDocuments();
    }
    return readLocalStore().admins.length;
  },

  async findAdminByEmail(email: string): Promise<AdminRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ email: normalized });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    return readLocalStore().admins.find((a) => a.email.toLowerCase() === normalized) || null;
  },

  async findAdminById(id: string): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await AdminModel.findById(id);
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    return readLocalStore().admins.find((a) => a.id === id) || null;
  },

  async findAdminByResetTokenHash(tokenHash: string): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ resetTokenHash: tokenHash });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    return readLocalStore().admins.find((a) => a.resetTokenHash === tokenHash) || null;
  },

  async findPrimaryAdmin(): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne().sort({ createdAt: 1 });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    return readLocalStore().admins[0] || null;
  },

  async createAdmin(payload: Omit<AdminRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<AdminRecord> {
    if (isMongoConnected()) {
      const existingCount = await AdminModel.countDocuments();
      if (existingCount > 0) {
        throw new Error('Only one administrator account is permitted.');
      }
      const doc = await AdminModel.create({ ...payload, singletonKey: 'primary-admin' });
      return mapDoc<AdminRecord>(doc);
    }
    const store = readLocalStore();
    if (store.admins.length > 0) {
      throw new Error('Only one administrator account is permitted.');
    }
    const now = new Date().toISOString();
    const record: AdminRecord = { ...payload, id: generateId('adm'), createdAt: now, updatedAt: now };
    store.admins.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateAdmin(id: string, patch: Partial<AdminRecord>): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await AdminModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.admins.findIndex((a) => a.id === id);
    if (index === -1) return null;
    store.admins[index] = { ...store.admins[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.admins[index];
  },

  // ---------------- Services ----------------
  async listServices(includeInactive = false): Promise<ServiceRecord[]> {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: 'active' };
      const docs = await ServiceModel.find(filter).sort({ order: 1, createdAt: 1 });
      return docs.map((d) => mapDoc<ServiceRecord>(d));
    }
    const items = readLocalStore().services;
    return items
      .filter((s) => includeInactive || s.status === 'active')
      .sort((a, b) => a.order - b.order);
  },

  async findServiceBySlug(slug: string): Promise<ServiceRecord | null> {
    if (isMongoConnected()) {
      const doc = await ServiceModel.findOne({ slug: slug.toLowerCase() });
      return doc ? mapDoc<ServiceRecord>(doc) : null;
    }
    return readLocalStore().services.find((s) => s.slug.toLowerCase() === slug.toLowerCase()) || null;
  },

  async createService(payload: Omit<ServiceRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ServiceRecord> {
    if (isMongoConnected()) {
      const doc = await ServiceModel.create(payload);
      return mapDoc<ServiceRecord>(doc);
    }
    const store = readLocalStore();
    if (store.services.some((s) => s.slug === payload.slug)) {
      throw new Error('A service with this slug already exists.');
    }
    const now = new Date().toISOString();
    const record: ServiceRecord = { ...payload, id: generateId('srv'), createdAt: now, updatedAt: now };
    store.services.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateService(id: string, patch: Partial<ServiceRecord>): Promise<ServiceRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await ServiceModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<ServiceRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.services.findIndex((s) => s.id === id);
    if (index === -1) return null;
    if (patch.slug && store.services.some((s) => s.slug === patch.slug && s.id !== id)) {
      throw new Error('A service with this slug already exists.');
    }
    store.services[index] = { ...store.services[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.services[index];
  },

  async deleteService(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await ServiceModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const before = store.services.length;
    store.services = store.services.filter((s) => s.id !== id);
    if (store.services.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // ---------------- Pricing ----------------
  async listPricing(includeInactive = false): Promise<PricingRecord[]> {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: 'active' };
      const docs = await PricingModel.find(filter).sort({ order: 1, createdAt: 1 });
      return docs.map((d) => mapDoc<PricingRecord>(d));
    }
    return readLocalStore()
      .pricing.filter((p) => includeInactive || p.status === 'active')
      .sort((a, b) => a.order - b.order);
  },

  async createPricing(payload: Omit<PricingRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<PricingRecord> {
    if (isMongoConnected()) {
      const doc = await PricingModel.create(payload);
      return mapDoc<PricingRecord>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: PricingRecord = { ...payload, id: generateId('prc'), createdAt: now, updatedAt: now };
    store.pricing.push(record);
    writeLocalStore(store);
    return record;
  },

  async updatePricing(id: string, patch: Partial<PricingRecord>): Promise<PricingRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await PricingModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<PricingRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.pricing.findIndex((p) => p.id === id);
    if (index === -1) return null;
    store.pricing[index] = { ...store.pricing[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.pricing[index];
  },

  async deletePricing(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await PricingModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const before = store.pricing.length;
    store.pricing = store.pricing.filter((p) => p.id !== id);
    if (store.pricing.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // ---------------- Enquiries ----------------
  async listEnquiries(): Promise<EnquiryRecord[]> {
    if (isMongoConnected()) {
      const docs = await EnquiryModel.find().sort({ createdAt: -1 });
      return docs.map((d) => mapDoc<EnquiryRecord>(d));
    }
    return [...readLocalStore().enquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async findEnquiryById(id: string): Promise<EnquiryRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await EnquiryModel.findById(id);
      return doc ? mapDoc<EnquiryRecord>(doc) : null;
    }
    return readLocalStore().enquiries.find((e) => e.id === id) || null;
  },

  async createEnquiry(payload: Omit<EnquiryRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<EnquiryRecord> {
    if (isMongoConnected()) {
      const doc = await EnquiryModel.create(payload);
      return mapDoc<EnquiryRecord>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: EnquiryRecord = { ...payload, id: generateId('enq'), createdAt: now, updatedAt: now };
    store.enquiries.unshift(record);
    writeLocalStore(store);
    return record;
  },

  async updateEnquiry(id: string, patch: Partial<EnquiryRecord>): Promise<EnquiryRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await EnquiryModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<EnquiryRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.enquiries.findIndex((e) => e.id === id);
    if (index === -1) return null;
    store.enquiries[index] = { ...store.enquiries[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.enquiries[index];
  },

  async deleteEnquiry(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await EnquiryModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const before = store.enquiries.length;
    store.enquiries = store.enquiries.filter((e) => e.id !== id);
    if (store.enquiries.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // ---------------- Blogs ----------------
  async listBlogs(includeDrafts = false): Promise<BlogRecord[]> {
    if (isMongoConnected()) {
      const filter = includeDrafts ? {} : { status: 'published' };
      const docs = await BlogModel.find(filter).sort({ publishedAt: -1, createdAt: -1 });
      return docs.map((d) => mapDoc<BlogRecord>(d));
    }
    return readLocalStore()
      .blogs.filter((b) => includeDrafts || b.status === 'published')
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  },

  async findBlogBySlug(slug: string): Promise<BlogRecord | null> {
    if (isMongoConnected()) {
      const doc = await BlogModel.findOne({ slug: slug.toLowerCase() });
      return doc ? mapDoc<BlogRecord>(doc) : null;
    }
    return readLocalStore().blogs.find((b) => b.slug.toLowerCase() === slug.toLowerCase()) || null;
  },

  async createBlog(payload: Omit<BlogRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<BlogRecord> {
    if (isMongoConnected()) {
      const doc = await BlogModel.create(payload);
      return mapDoc<BlogRecord>(doc);
    }
    const store = readLocalStore();
    if (store.blogs.some((b) => b.slug === payload.slug)) {
      throw new Error('A blog article with this slug already exists.');
    }
    const now = new Date().toISOString();
    const record: BlogRecord = { ...payload, id: generateId('blg'), createdAt: now, updatedAt: now };
    store.blogs.unshift(record);
    writeLocalStore(store);
    return record;
  },

  async updateBlog(id: string, patch: Partial<BlogRecord>): Promise<BlogRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await BlogModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<BlogRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.blogs.findIndex((b) => b.id === id);
    if (index === -1) return null;
    if (patch.slug && store.blogs.some((b) => b.slug === patch.slug && b.id !== id)) {
      throw new Error('A blog article with this slug already exists.');
    }
    store.blogs[index] = { ...store.blogs[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.blogs[index];
  },

  async deleteBlog(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await BlogModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const before = store.blogs.length;
    store.blogs = store.blogs.filter((b) => b.id !== id);
    if (store.blogs.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // ---------------- Portfolio ----------------
  async listPortfolio(includeInactive = false): Promise<PortfolioRecord[]> {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: 'active' };
      const docs = await PortfolioModel.find(filter).sort({ createdAt: -1 });
      return docs.map((d) => mapDoc<PortfolioRecord>(d));
    }
    return readLocalStore().portfolio.filter((p) => includeInactive || p.status === 'active');
  },

  async findPortfolioBySlug(slug: string): Promise<PortfolioRecord | null> {
    if (isMongoConnected()) {
      const doc = await PortfolioModel.findOne({ slug: slug.toLowerCase() });
      return doc ? mapDoc<PortfolioRecord>(doc) : null;
    }
    return readLocalStore().portfolio.find((p) => p.slug.toLowerCase() === slug.toLowerCase()) || null;
  },

  async createPortfolio(payload: Omit<PortfolioRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<PortfolioRecord> {
    if (isMongoConnected()) {
      const doc = await PortfolioModel.create(payload);
      return mapDoc<PortfolioRecord>(doc);
    }
    const store = readLocalStore();
    if (store.portfolio.some((p) => p.slug === payload.slug)) {
      throw new Error('A portfolio project with this slug already exists.');
    }
    const now = new Date().toISOString();
    const record: PortfolioRecord = { ...payload, id: generateId('pf'), createdAt: now, updatedAt: now };
    store.portfolio.unshift(record);
    writeLocalStore(store);
    return record;
  },

  async updatePortfolio(id: string, patch: Partial<PortfolioRecord>): Promise<PortfolioRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await PortfolioModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<PortfolioRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.portfolio.findIndex((p) => p.id === id);
    if (index === -1) return null;
    if (patch.slug && store.portfolio.some((p) => p.slug === patch.slug && p.id !== id)) {
      throw new Error('A portfolio project with this slug already exists.');
    }
    store.portfolio[index] = { ...store.portfolio[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.portfolio[index];
  },

  async deletePortfolio(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await PortfolioModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const before = store.portfolio.length;
    store.portfolio = store.portfolio.filter((p) => p.id !== id);
    if (store.portfolio.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // ---------------- Testimonials ----------------
  async listTestimonials(includeInactive = false): Promise<TestimonialRecord[]> {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: 'active' };
      const docs = await TestimonialModel.find(filter).sort({ createdAt: -1 });
      return docs.map((d) => mapDoc<TestimonialRecord>(d));
    }
    return readLocalStore().testimonials.filter((t) => includeInactive || t.status === 'active');
  },

  async createTestimonial(
    payload: Omit<TestimonialRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<TestimonialRecord> {
    if (isMongoConnected()) {
      const doc = await TestimonialModel.create(payload);
      return mapDoc<TestimonialRecord>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const record: TestimonialRecord = { ...payload, id: generateId('tst'), createdAt: now, updatedAt: now };
    store.testimonials.unshift(record);
    writeLocalStore(store);
    return record;
  },

  async updateTestimonial(id: string, patch: Partial<TestimonialRecord>): Promise<TestimonialRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await TestimonialModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc<TestimonialRecord>(doc) : null;
    }
    const store = readLocalStore();
    const index = store.testimonials.findIndex((t) => t.id === id);
    if (index === -1) return null;
    store.testimonials[index] = { ...store.testimonials[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.testimonials[index];
  },

  async deleteTestimonial(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await TestimonialModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const before = store.testimonials.length;
    store.testimonials = store.testimonials.filter((t) => t.id !== id);
    if (store.testimonials.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // ---------------- Website Settings ----------------
  async getSettings(): Promise<WebsiteSettingsRecord> {
    if (isMongoConnected()) {
      const doc = await WebsiteSettingsModel.findOne();
      if (doc) return mapDoc<WebsiteSettingsRecord>(doc);
      const { id: _i, updatedAt: _u, ...payload } = initialSettings;
      const created = await WebsiteSettingsModel.create(payload);
      return mapDoc<WebsiteSettingsRecord>(created);
    }
    return readLocalStore().settings;
  },

  async updateSettings(patch: Partial<WebsiteSettingsRecord>): Promise<WebsiteSettingsRecord> {
    if (isMongoConnected()) {
      const current = await WebsiteSettingsModel.findOne();
      if (!current) {
        const created = await WebsiteSettingsModel.create({ ...initialSettings, ...patch });
        return mapDoc<WebsiteSettingsRecord>(created);
      }
      const updated = await WebsiteSettingsModel.findByIdAndUpdate(
        current._id,
        { $set: patch },
        { new: true }
      );
      return mapDoc<WebsiteSettingsRecord>(updated);
    }
    const store = readLocalStore();
    store.settings = {
      ...store.settings,
      ...patch,
      socialLinks: {
        ...store.settings.socialLinks,
        ...(patch.socialLinks || {}),
      },
      homepageContent: {
        ...store.settings.homepageContent,
        ...(patch.homepageContent || {}),
      },
      seoSettings: {
        ...store.settings.seoSettings,
        ...(patch.seoSettings || {}),
      },
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.settings;
  },
};
