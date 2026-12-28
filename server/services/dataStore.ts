import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { env, isProductionEnvironment } from '../config/env.js';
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

function assertLocalStoreAllowed(): void {
  if (isProductionEnvironment()) {
    const err = new Error(
      'Database connection unavailable. Local JSON storage fallback is disabled in production.'
    ) as Error & { status: number };
    err.status = 503;
    throw err;
  }
}

function readLocalStore(): LocalStoreData {
  assertLocalStoreAllowed();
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
  assertLocalStoreAllowed();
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

  if (isProductionEnvironment()) {
    const err = new Error('MongoDB connection unavailable for seeding in production.') as Error & { status: number };
    err.status = 503;
    throw err;
  }

  const store = readLocalStore();
  let changed = false;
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

export interface PaginationOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizePagination(opts: PaginationOptions): { page: number; limit: number; skip: number } {
  const page = Math.max(1, Math.floor(Number(opts.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(opts.limit) || 20)));
  return { page, limit, skip: (page - 1) * limit };
}

function paginateArray<T>(items: T[], opts: PaginationOptions): PaginatedResult<T> {
  const { page, limit, skip } = normalizePagination(opts);
  const total = items.length;
  return {
    items: items.slice(skip, skip + limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

function createConflictError(message: string): Error & { code: number; status: number } {
  const err = new Error(message) as Error & { code: number; status: number };
  err.code = 11000;
  err.status = 409;
  return err;
}

export async function ensureCloudSeeded(): Promise<void> {
  await ensureSeeded();
}

export const db = {
  // ---------------- Admins (MongoDB-authoritative whenever configured or in production) ----------------
  async countAdmins(): Promise<number> {
    if (isMongoConnected()) {
      return AdminModel.countDocuments();
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin records are fetched from MongoDB only.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.length;
  },

  async findAdminByEmail(email: string): Promise<AdminRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ email: normalized });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin records are fetched from MongoDB only.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.find((a) => a.email.toLowerCase() === normalized) || null;
  },

  async findAdminById(id: string): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await AdminModel.findById(id);
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin records are fetched from MongoDB only.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.find((a) => a.id === id) || null;
  },

  async findAdminByResetTokenHash(tokenHash: string): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ resetTokenHash: tokenHash });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin records are fetched from MongoDB only.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.find((a) => a.resetTokenHash === tokenHash) || null;
  },

  async findPrimaryAdmin(): Promise<AdminRecord | null> {
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne().sort({ createdAt: 1 });
      return doc ? mapDoc<AdminRecord>(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin records are fetched from MongoDB only.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins[0] || null;
  },

  async createAdmin(payload: Omit<AdminRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<AdminRecord> {
    if (isMongoConnected()) {
      const existingCount = await AdminModel.countDocuments();
      if (existingCount > 0) {
        throw createConflictError('Only one administrator account is permitted.');
      }
      const doc = await AdminModel.create({ ...payload, singletonKey: 'primary-admin' });
      return mapDoc<AdminRecord>(doc);
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin account must be created and stored in MongoDB.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    const store = readLocalStore();
    if (store.admins.length > 0) {
      throw createConflictError('Only one administrator account is permitted.');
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
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error('MongoDB connection unavailable. Admin updates must be saved to MongoDB.') as Error & { status: number };
      err.status = 503;
      throw err;
    }
    const store = readLocalStore();
    const index = store.admins.findIndex((a) => a.id === id);
    if (index === -1) return null;
    store.admins[index] = { ...store.admins[index], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.admins[index];
  },

  // ---------------- Dashboard Stats ----------------
  async getDashboardStats(): Promise<{
    totalEnquiries: number;
    newEnquiries: number;
    totalServices: number;
    totalBlogs: number;
    totalPortfolio: number;
    totalTestimonials: number;
    totalPricingPackages: number;
    recentEnquiries: EnquiryRecord[];
  }> {
    if (isMongoConnected()) {
      const [
        totalEnquiries,
        newEnquiries,
        totalServices,
        totalBlogs,
        totalPortfolio,
        totalTestimonials,
        totalPricingPackages,
        recentDocs,
      ] = await Promise.all([
        EnquiryModel.countDocuments(),
        EnquiryModel.countDocuments({ status: 'New' }),
        ServiceModel.countDocuments(),
        BlogModel.countDocuments(),
        PortfolioModel.countDocuments(),
        TestimonialModel.countDocuments(),
        PricingModel.countDocuments(),
        EnquiryModel.find().sort({ createdAt: -1 }).limit(5).lean(),
      ]);

      return {
        totalEnquiries,
        newEnquiries,
        totalServices,
        totalBlogs,
        totalPortfolio,
        totalTestimonials,
        totalPricingPackages,
        recentEnquiries: recentDocs.map((d) => mapDoc<EnquiryRecord>(d)),
      };
    }

    const store = readLocalStore();
    const sortedEnquiries = [...store.enquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      totalEnquiries: sortedEnquiries.length,
      newEnquiries: sortedEnquiries.filter((e) => e.status === 'New').length,
      totalServices: store.services.length,
      totalBlogs: store.blogs.length,
      totalPortfolio: store.portfolio.length,
      totalTestimonials: store.testimonials.length,
      totalPricingPackages: store.pricing.length,
      recentEnquiries: sortedEnquiries.slice(0, 5),
    };
  },

  // ---------------- Services ----------------
  async listServices(includeInactive = false): Promise<ServiceRecord[]> {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: 'active' };
      const docs = await ServiceModel.find(filter).sort({ order: 1, createdAt: 1 }).lean();
      return docs.map((d) => mapDoc<ServiceRecord>(d));
    }
    const items = readLocalStore().services;
    return items
      .filter((s) => includeInactive || s.status === 'active')
      .sort((a, b) => a.order - b.order);
  },

  async listServicesPaginated(
    includeInactive: boolean,
    opts: PaginationOptions
  ): Promise<PaginatedResult<ServiceRecord>> {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || '').trim();
    const statusFilter = (opts.status || '').trim();
    if (isMongoConnected()) {
      const filter: Record<string, unknown> = {};
      if (!includeInactive) {
        filter.status = 'active';
      } else if (statusFilter === 'active' || statusFilter === 'inactive') {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ title: re }, { slug: re }, { shortDescription: re }];
      }
      const [total, docs] = await Promise.all([
        ServiceModel.countDocuments(filter),
        ServiceModel.find(filter).sort({ order: 1, createdAt: 1 }).skip(skip).limit(limit).lean(),
      ]);
      return {
        items: docs.map((d) => mapDoc<ServiceRecord>(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore()
      .services.filter((s) => {
        if (!includeInactive && s.status !== 'active') return false;
        if (includeInactive && (statusFilter === 'active' || statusFilter === 'inactive') && s.status !== statusFilter) {
          return false;
        }
        if (q) {
          return (
            s.title.toLowerCase().includes(q) ||
            s.slug.toLowerCase().includes(q) ||
            s.shortDescription.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.order - b.order);
    return paginateArray(filtered, opts);
  },

  async findServiceBySlug(slug: string): Promise<ServiceRecord | null> {
    if (isMongoConnected()) {
      const doc = await ServiceModel.findOne({ slug: slug.toLowerCase() }).lean();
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
      throw createConflictError('A service with this slug already exists.');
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
      throw createConflictError('A service with this slug already exists.');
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
      const docs = await PricingModel.find(filter).sort({ order: 1, createdAt: 1 }).lean();
      return docs.map((d) => mapDoc<PricingRecord>(d));
    }
    return readLocalStore()
      .pricing.filter((p) => includeInactive || p.status === 'active')
      .sort((a, b) => a.order - b.order);
  },

  async listPricingPaginated(
    includeInactive: boolean,
    opts: PaginationOptions
  ): Promise<PaginatedResult<PricingRecord>> {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || '').trim();
    const statusFilter = (opts.status || '').trim();
    if (isMongoConnected()) {
      const filter: Record<string, unknown> = {};
      if (!includeInactive) {
        filter.status = 'active';
      } else if (statusFilter === 'active' || statusFilter === 'inactive') {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ title: re }, { category: re }, { description: re }];
      }
      const [total, docs] = await Promise.all([
        PricingModel.countDocuments(filter),
        PricingModel.find(filter).sort({ order: 1, createdAt: 1 }).skip(skip).limit(limit).lean(),
      ]);
      return {
        items: docs.map((d) => mapDoc<PricingRecord>(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore()
      .pricing.filter((p) => {
        if (!includeInactive && p.status !== 'active') return false;
        if (includeInactive && (statusFilter === 'active' || statusFilter === 'inactive') && p.status !== statusFilter) {
          return false;
        }
        if (q) {
          return (
            p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.order - b.order);
    return paginateArray(filtered, opts);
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
      const docs = await EnquiryModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => mapDoc<EnquiryRecord>(d));
    }
    return [...readLocalStore().enquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async listEnquiriesPaginated(opts: PaginationOptions): Promise<PaginatedResult<EnquiryRecord>> {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || '').trim();
    const statusFilter = (opts.status || '').trim();
    if (isMongoConnected()) {
      const filter: Record<string, unknown> = {};
      if (statusFilter && ['New', 'Contacted', 'In Progress', 'Converted', 'Rejected'].includes(statusFilter)) {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ name: re }, { email: re }, { service: re }, { enquiryCode: re }, { company: re }];
      }
      const [total, docs] = await Promise.all([
        EnquiryModel.countDocuments(filter),
        EnquiryModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ]);
      return {
        items: docs.map((d) => mapDoc<EnquiryRecord>(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const q = search.toLowerCase();
    const filtered = [...readLocalStore().enquiries]
      .filter((e) => {
        if (statusFilter && e.status !== statusFilter) return false;
        if (q) {
          return (
            e.name.toLowerCase().includes(q) ||
            e.email.toLowerCase().includes(q) ||
            e.service.toLowerCase().includes(q) ||
            e.enquiryCode.toLowerCase().includes(q) ||
            (e.company || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return paginateArray(filtered, opts);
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
      const docs = await BlogModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).lean();
      return docs.map((d) => mapDoc<BlogRecord>(d));
    }
    return readLocalStore()
      .blogs.filter((b) => includeDrafts || b.status === 'published')
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  },

  async listBlogsPaginated(
    includeDrafts: boolean,
    opts: PaginationOptions
  ): Promise<PaginatedResult<BlogRecord>> {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || '').trim();
    const statusFilter = (opts.status || '').trim();
    if (isMongoConnected()) {
      const filter: Record<string, unknown> = {};
      if (!includeDrafts) {
        filter.status = 'published';
      } else if (statusFilter === 'published' || statusFilter === 'draft') {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ title: re }, { slug: re }, { category: re }, { excerpt: re }];
      }
      const [total, docs] = await Promise.all([
        BlogModel.countDocuments(filter),
        BlogModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      ]);
      return {
        items: docs.map((d) => mapDoc<BlogRecord>(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore()
      .blogs.filter((b) => {
        if (!includeDrafts && b.status !== 'published') return false;
        if (includeDrafts && (statusFilter === 'published' || statusFilter === 'draft') && b.status !== statusFilter) {
          return false;
        }
        if (q) {
          return (
            b.title.toLowerCase().includes(q) ||
            b.slug.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q) ||
            b.excerpt.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    return paginateArray(filtered, opts);
  },

  async findBlogBySlug(slug: string): Promise<BlogRecord | null> {
    if (isMongoConnected()) {
      const doc = await BlogModel.findOne({ slug: slug.toLowerCase() }).lean();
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
      throw createConflictError('A blog article with this slug already exists.');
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
      throw createConflictError('A blog article with this slug already exists.');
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
      const docs = await PortfolioModel.find(filter).sort({ createdAt: -1 }).lean();
      return docs.map((d) => mapDoc<PortfolioRecord>(d));
    }
    return readLocalStore().portfolio.filter((p) => includeInactive || p.status === 'active');
  },

  async listPortfolioPaginated(
    includeInactive: boolean,
    opts: PaginationOptions
  ): Promise<PaginatedResult<PortfolioRecord>> {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || '').trim();
    const statusFilter = (opts.status || '').trim();
    if (isMongoConnected()) {
      const filter: Record<string, unknown> = {};
      if (!includeInactive) {
        filter.status = 'active';
      } else if (statusFilter === 'active' || statusFilter === 'inactive') {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ title: re }, { slug: re }, { category: re }, { clientName: re }];
      }
      const [total, docs] = await Promise.all([
        PortfolioModel.countDocuments(filter),
        PortfolioModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ]);
      return {
        items: docs.map((d) => mapDoc<PortfolioRecord>(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().portfolio.filter((p) => {
      if (!includeInactive && p.status !== 'active') return false;
      if (includeInactive && (statusFilter === 'active' || statusFilter === 'inactive') && p.status !== statusFilter) {
        return false;
      }
      if (q) {
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.clientName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
    return paginateArray(filtered, opts);
  },

  async findPortfolioBySlug(slug: string): Promise<PortfolioRecord | null> {
    if (isMongoConnected()) {
      const doc = await PortfolioModel.findOne({ slug: slug.toLowerCase() }).lean();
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
      throw createConflictError('A portfolio project with this slug already exists.');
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
      throw createConflictError('A portfolio project with this slug already exists.');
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
      const docs = await TestimonialModel.find(filter).sort({ createdAt: -1 }).lean();
      return docs.map((d) => mapDoc<TestimonialRecord>(d));
    }
    return readLocalStore().testimonials.filter((t) => includeInactive || t.status === 'active');
  },

  async listTestimonialsPaginated(
    includeInactive: boolean,
    opts: PaginationOptions
  ): Promise<PaginatedResult<TestimonialRecord>> {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || '').trim();
    const statusFilter = (opts.status || '').trim();
    if (isMongoConnected()) {
      const filter: Record<string, unknown> = {};
      if (!includeInactive) {
        filter.status = 'active';
      } else if (statusFilter === 'active' || statusFilter === 'inactive') {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ customerName: re }, { companyName: re }, { review: re }];
      }
      const [total, docs] = await Promise.all([
        TestimonialModel.countDocuments(filter),
        TestimonialModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ]);
      return {
        items: docs.map((d) => mapDoc<TestimonialRecord>(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().testimonials.filter((t) => {
      if (!includeInactive && t.status !== 'active') return false;
      if (includeInactive && (statusFilter === 'active' || statusFilter === 'inactive') && t.status !== statusFilter) {
        return false;
      }
      if (q) {
        return (
          t.customerName.toLowerCase().includes(q) ||
          t.companyName.toLowerCase().includes(q) ||
          t.review.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return paginateArray(filtered, opts);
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

  async updateSettings(patch: Record<string, unknown>): Promise<WebsiteSettingsRecord> {
    if (isMongoConnected()) {
      const current = await WebsiteSettingsModel.findOne();
      if (!current) {
        const { id: _i, updatedAt: _u, ...base } = initialSettings;
        const created = await WebsiteSettingsModel.create({
          ...base,
          ...patch,
          socialLinks: {
            ...base.socialLinks,
            ...((patch.socialLinks as Record<string, unknown>) || {}),
          },
          homepageContent: {
            ...base.homepageContent,
            ...((patch.homepageContent as Record<string, unknown>) || {}),
          },
          seoSettings: {
            ...base.seoSettings,
            ...((patch.seoSettings as Record<string, unknown>) || {}),
          },
        });
        return mapDoc<WebsiteSettingsRecord>(created);
      }

      const $set: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(patch)) {
        if (val === undefined) continue;
        if (
          (key === 'socialLinks' || key === 'homepageContent' || key === 'seoSettings') &&
          val &&
          typeof val === 'object' &&
          !Array.isArray(val)
        ) {
          for (const [subKey, subVal] of Object.entries(val as Record<string, unknown>)) {
            if (subVal !== undefined) {
              $set[`${key}.${subKey}`] = subVal;
            }
          }
        } else {
          $set[key] = val;
        }
      }

      const updated = await WebsiteSettingsModel.findByIdAndUpdate(
        current._id,
        { $set },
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
        ...((patch.socialLinks as Partial<WebsiteSettingsRecord['socialLinks']>) || {}),
      },
      homepageContent: {
        ...store.settings.homepageContent,
        ...((patch.homepageContent as Partial<WebsiteSettingsRecord['homepageContent']>) || {}),
      },
      seoSettings: {
        ...store.settings.seoSettings,
        ...((patch.seoSettings as Partial<WebsiteSettingsRecord['seoSettings']>) || {}),
      },
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.settings;
  },
};
