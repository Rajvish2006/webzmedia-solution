import { Request, Response } from 'express';
import { AuthenticatedRequest, isVerifiedAdminRequest, setNoStoreHeaders } from '../middleware/auth.js';
import { db } from '../services/dataStore.js';
import { storeUploadedImage } from '../services/mediaService.js';
import {
  isSafeMediaOrLinkUrl,
  isValidEmail,
  parseOptionalIsoDate,
  sanitizeRichText,
  sanitizeString,
  slugify,
} from '../validators/input.js';

function cleanArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input.map((v) => sanitizeString(v, 300)).filter(Boolean);
}

function clampOrder(input: unknown): number {
  const num = Number(input);
  if (!Number.isFinite(num)) return 0;
  return Math.max(-10000, Math.min(10000, Math.trunc(num)));
}

function setPublicCacheHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
}

function wantsPagination(req: Request): boolean {
  return req.query.page !== undefined || req.query.limit !== undefined || req.query.paginated === 'true';
}

function sendMutationError(res: Response, error: unknown, duplicateMessage: string): void {
  const err = error as { code?: number; status?: number; name?: string };
  if (err?.status === 503 || err?.name === 'MongooseServerSelectionError' || err?.name === 'MongoNetworkError') {
    res.status(503).json({ message: 'Database connection unavailable. Please try again shortly.' });
    return;
  }
  if (err?.code === 11000 || err?.status === 409) {
    res.status(409).json({ message: duplicateMessage });
    return;
  }
  res.status(400).json({ message: 'Unable to save record. Please verify your input.' });
}

// ---------------- Dashboard Stats ----------------
export async function getDashboardStats(_req: Request, res: Response): Promise<void> {
  const stats = await db.getDashboardStats();
  res.json(stats);
}

// ---------------- Services ----------------
export async function listServices(req: AuthenticatedRequest, res: Response): Promise<void> {
  const includeInactive = req.query.all === 'true' && (await isVerifiedAdminRequest(req));
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listServicesPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
    });
    res.json(result);
    return;
  }
  const items = await db.listServices(includeInactive);
  res.json(items);
}

export async function getServiceBySlug(req: Request, res: Response): Promise<void> {
  const item = await db.findServiceBySlug(String(req.params.slug));
  if (!item || (item.status !== 'active' && !(await isVerifiedAdminRequest(req)))) {
    res.status(404).json({ message: 'Service not found.' });
    return;
  }
  res.json(item);
}

export async function createService(req: Request, res: Response): Promise<void> {
  const title = sanitizeString(req.body.title, 120);
  const rawSlug = sanitizeString(req.body.slug, 140) || title;
  const slug = slugify(rawSlug);
  const shortDescription = sanitizeString(req.body.shortDescription, 400);
  const description = sanitizeRichText(req.body.description, 15000);
  const icon = sanitizeString(req.body.icon, 40) || 'Globe';
  const image = sanitizeString(req.body.image, 500);

  if (!title || !slug || !shortDescription || !description) {
    res.status(400).json({ message: 'Title, short description, and full description are required.' });
    return;
  }
  if (!isSafeMediaOrLinkUrl(image)) {
    res.status(400).json({ message: 'Invalid image URL.' });
    return;
  }

  try {
    const created = await db.createService({
      title,
      slug,
      shortDescription,
      description,
      icon,
      image,
      features: cleanArray(req.body.features),
      deliverables: cleanArray(req.body.deliverables),
      status: req.body.status === 'inactive' ? 'inactive' : 'active',
      order: clampOrder(req.body.order),
      seo: {
        metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
        metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
        keywords: sanitizeString(req.body.seo?.keywords, 300),
      },
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, 'A service with this slug already exists.');
  }
}

export async function updateService(req: Request, res: Response): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (req.body.title !== undefined) patch.title = sanitizeString(req.body.title, 120);
  if (req.body.slug !== undefined) patch.slug = slugify(sanitizeString(req.body.slug, 140));
  if (req.body.shortDescription !== undefined)
    patch.shortDescription = sanitizeString(req.body.shortDescription, 400);
  if (req.body.description !== undefined) patch.description = sanitizeRichText(req.body.description, 15000);
  if (req.body.icon !== undefined) patch.icon = sanitizeString(req.body.icon, 40);
  if (req.body.image !== undefined) {
    const img = sanitizeString(req.body.image, 500);
    if (!isSafeMediaOrLinkUrl(img)) {
      res.status(400).json({ message: 'Invalid image URL.' });
      return;
    }
    patch.image = img;
  }
  if (req.body.features !== undefined) patch.features = cleanArray(req.body.features);
  if (req.body.deliverables !== undefined) patch.deliverables = cleanArray(req.body.deliverables);
  if (req.body.status !== undefined) patch.status = req.body.status === 'inactive' ? 'inactive' : 'active';
  if (req.body.order !== undefined) patch.order = clampOrder(req.body.order);
  if (req.body.seo !== undefined) {
    patch.seo = {
      metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
      metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
      keywords: sanitizeString(req.body.seo?.keywords, 300),
    };
  }

  try {
    const updated = await db.updateService(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: 'Service not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, 'A service with this slug already exists.');
  }
}

export async function deleteService(req: Request, res: Response): Promise<void> {
  const deleted = await db.deleteService(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Service not found.' });
    return;
  }
  res.json({ message: 'Service deleted.' });
}

// ---------------- Pricing ----------------
export async function listPricing(req: Request, res: Response): Promise<void> {
  const includeInactive = req.query.all === 'true' && (await isVerifiedAdminRequest(req));
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listPricingPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
    });
    res.json(result);
    return;
  }
  const items = await db.listPricing(includeInactive);
  res.json(items);
}

export async function createPricing(req: Request, res: Response): Promise<void> {
  const title = sanitizeString(req.body.title, 120);
  const category = sanitizeString(req.body.category, 80);
  const price = Number(req.body.price);
  const rawDiscount = req.body.discountedPrice;
  const discountedPrice =
    rawDiscount !== undefined && rawDiscount !== '' && rawDiscount !== null ? Number(rawDiscount) : null;
  const duration = sanitizeString(req.body.duration, 60) || 'Per Month';
  const description = sanitizeString(req.body.description, 400);

  if (!title || !category || !Number.isFinite(price) || price < 0) {
    res.status(400).json({ message: 'Package title, category, and valid non-negative price are required.' });
    return;
  }
  if (discountedPrice !== null && (!Number.isFinite(discountedPrice) || discountedPrice < 0 || discountedPrice > price)) {
    res.status(400).json({ message: 'Discounted price must be a finite number between 0 and the regular price.' });
    return;
  }

  try {
    const created = await db.createPricing({
      title,
      category,
      price,
      discountedPrice,
      currency: sanitizeString(req.body.currency, 10) || 'INR',
      duration,
      description,
      features: cleanArray(req.body.features),
      isPopular: Boolean(req.body.isPopular),
      status: req.body.status === 'inactive' ? 'inactive' : 'active',
      order: clampOrder(req.body.order),
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, 'A pricing package with these details already exists.');
  }
}

export async function updatePricing(req: Request, res: Response): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (req.body.title !== undefined) patch.title = sanitizeString(req.body.title, 120);
  if (req.body.category !== undefined) patch.category = sanitizeString(req.body.category, 80);
  if (req.body.price !== undefined) {
    const p = Number(req.body.price);
    if (!Number.isFinite(p) || p < 0) {
      res.status(400).json({ message: 'Price must be a valid non-negative number.' });
      return;
    }
    patch.price = p;
  }
  if (req.body.discountedPrice !== undefined) {
    if (req.body.discountedPrice === '' || req.body.discountedPrice === null) {
      patch.discountedPrice = null;
    } else {
      const dp = Number(req.body.discountedPrice);
      if (!Number.isFinite(dp) || dp < 0) {
        res.status(400).json({ message: 'Discounted price must be a valid non-negative number.' });
        return;
      }
      patch.discountedPrice = dp;
    }
  }
  if (req.body.currency !== undefined) patch.currency = sanitizeString(req.body.currency, 10) || 'INR';
  if (req.body.duration !== undefined) patch.duration = sanitizeString(req.body.duration, 60);
  if (req.body.description !== undefined) patch.description = sanitizeString(req.body.description, 400);
  if (req.body.features !== undefined) patch.features = cleanArray(req.body.features);
  if (req.body.isPopular !== undefined) patch.isPopular = Boolean(req.body.isPopular);
  if (req.body.status !== undefined) patch.status = req.body.status === 'inactive' ? 'inactive' : 'active';
  if (req.body.order !== undefined) patch.order = clampOrder(req.body.order);

  try {
    const updated = await db.updatePricing(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: 'Pricing package not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, 'Unable to update pricing package.');
  }
}

export async function deletePricing(req: Request, res: Response): Promise<void> {
  const deleted = await db.deletePricing(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Pricing package not found.' });
    return;
  }
  res.json({ message: 'Pricing package deleted.' });
}

// ---------------- Blogs ----------------
export async function listBlogs(req: Request, res: Response): Promise<void> {
  const includeDrafts = req.query.all === 'true' && (await isVerifiedAdminRequest(req));
  if (includeDrafts) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listBlogsPaginated(includeDrafts, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
    });
    res.json(result);
    return;
  }
  const items = await db.listBlogs(includeDrafts);
  res.json(items);
}

export async function getBlogBySlug(req: Request, res: Response): Promise<void> {
  const item = await db.findBlogBySlug(String(req.params.slug));
  if (!item || (item.status !== 'published' && !(await isVerifiedAdminRequest(req)))) {
    res.status(404).json({ message: 'Blog article not found.' });
    return;
  }
  res.json(item);
}

export async function createBlog(req: Request, res: Response): Promise<void> {
  const title = sanitizeString(req.body.title, 180);
  const slug = slugify(sanitizeString(req.body.slug, 180) || title);
  const excerpt = sanitizeString(req.body.excerpt, 500);
  const content = sanitizeRichText(req.body.content, 40000);
  const featuredImage = sanitizeString(req.body.featuredImage, 500);
  const author = sanitizeString(req.body.author, 80) || 'Webz Editorial Team';
  const category = sanitizeString(req.body.category, 60) || 'Digital Marketing';

  if (!title || !slug || !excerpt || !content) {
    res.status(400).json({ message: 'Title, excerpt, and article content are required.' });
    return;
  }
  if (!isSafeMediaOrLinkUrl(featuredImage)) {
    res.status(400).json({ message: 'Invalid featured image URL.' });
    return;
  }

  const parsedDate = parseOptionalIsoDate(req.body.publishedAt);
  if (!parsedDate.ok) {
    res.status(400).json({ message: parsedDate.error });
    return;
  }

  try {
    const created = await db.createBlog({
      title,
      slug,
      excerpt,
      content,
      featuredImage,
      author,
      category,
      tags: cleanArray(req.body.tags),
      status: req.body.status === 'draft' ? 'draft' : 'published',
      publishedAt: parsedDate.iso || new Date().toISOString(),
      seo: {
        metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
        metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
        keywords: sanitizeString(req.body.seo?.keywords, 300),
      },
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, 'A blog article with this slug already exists.');
  }
}

export async function updateBlog(req: Request, res: Response): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (req.body.title !== undefined) patch.title = sanitizeString(req.body.title, 180);
  if (req.body.slug !== undefined) patch.slug = slugify(sanitizeString(req.body.slug, 180));
  if (req.body.excerpt !== undefined) patch.excerpt = sanitizeString(req.body.excerpt, 500);
  if (req.body.content !== undefined) patch.content = sanitizeRichText(req.body.content, 40000);
  if (req.body.featuredImage !== undefined) {
    const img = sanitizeString(req.body.featuredImage, 500);
    if (!isSafeMediaOrLinkUrl(img)) {
      res.status(400).json({ message: 'Invalid image URL.' });
      return;
    }
    patch.featuredImage = img;
  }
  if (req.body.author !== undefined) patch.author = sanitizeString(req.body.author, 80);
  if (req.body.category !== undefined) patch.category = sanitizeString(req.body.category, 60);
  if (req.body.tags !== undefined) patch.tags = cleanArray(req.body.tags);
  if (req.body.status !== undefined) patch.status = req.body.status === 'draft' ? 'draft' : 'published';
  if (req.body.publishedAt !== undefined) {
    const parsedDate = parseOptionalIsoDate(req.body.publishedAt);
    if (!parsedDate.ok) {
      res.status(400).json({ message: parsedDate.error });
      return;
    }
    if (parsedDate.iso) patch.publishedAt = parsedDate.iso;
  }
  if (req.body.seo !== undefined) {
    patch.seo = {
      metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
      metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
      keywords: sanitizeString(req.body.seo?.keywords, 300),
    };
  }

  try {
    const updated = await db.updateBlog(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: 'Blog article not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, 'A blog article with this slug already exists.');
  }
}

export async function deleteBlog(req: Request, res: Response): Promise<void> {
  const deleted = await db.deleteBlog(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Blog article not found.' });
    return;
  }
  res.json({ message: 'Blog article deleted.' });
}

// ---------------- Portfolio ----------------
export async function listPortfolio(req: Request, res: Response): Promise<void> {
  const includeInactive = req.query.all === 'true' && (await isVerifiedAdminRequest(req));
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listPortfolioPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
    });
    res.json(result);
    return;
  }
  const items = await db.listPortfolio(includeInactive);
  res.json(items);
}

export async function getPortfolioBySlug(req: Request, res: Response): Promise<void> {
  const item = await db.findPortfolioBySlug(String(req.params.slug));
  if (!item || (item.status !== 'active' && !(await isVerifiedAdminRequest(req)))) {
    res.status(404).json({ message: 'Portfolio project not found.' });
    return;
  }
  res.json(item);
}

export async function createPortfolio(req: Request, res: Response): Promise<void> {
  const title = sanitizeString(req.body.title, 150);
  const slug = slugify(sanitizeString(req.body.slug, 160) || title);
  const category = sanitizeString(req.body.category, 80);
  const clientName = sanitizeString(req.body.clientName, 120);
  const description = sanitizeRichText(req.body.description, 15000);
  const outcomeMetric = sanitizeString(req.body.outcomeMetric, 120);
  const thumbnail = sanitizeString(req.body.thumbnail, 500);
  const projectUrl = sanitizeString(req.body.projectUrl, 500);

  if (!title || !slug || !category || !description) {
    res.status(400).json({ message: 'Title, category, and description are required.' });
    return;
  }
  if (!isSafeMediaOrLinkUrl(thumbnail) || !isSafeMediaOrLinkUrl(projectUrl)) {
    res.status(400).json({ message: 'Invalid thumbnail or project URL.' });
    return;
  }

  try {
    const created = await db.createPortfolio({
      title,
      slug,
      category,
      clientName,
      description,
      outcomeMetric,
      thumbnail,
      projectImages: cleanArray(req.body.projectImages).filter(isSafeMediaOrLinkUrl),
      projectUrl,
      status: req.body.status === 'inactive' ? 'inactive' : 'active',
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, 'A portfolio project with this slug already exists.');
  }
}

export async function updatePortfolio(req: Request, res: Response): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (req.body.title !== undefined) patch.title = sanitizeString(req.body.title, 150);
  if (req.body.slug !== undefined) patch.slug = slugify(sanitizeString(req.body.slug, 160));
  if (req.body.category !== undefined) patch.category = sanitizeString(req.body.category, 80);
  if (req.body.clientName !== undefined) patch.clientName = sanitizeString(req.body.clientName, 120);
  if (req.body.description !== undefined) patch.description = sanitizeRichText(req.body.description, 15000);
  if (req.body.outcomeMetric !== undefined) patch.outcomeMetric = sanitizeString(req.body.outcomeMetric, 120);
  if (req.body.thumbnail !== undefined) {
    const thumb = sanitizeString(req.body.thumbnail, 500);
    if (!isSafeMediaOrLinkUrl(thumb)) {
      res.status(400).json({ message: 'Invalid thumbnail URL.' });
      return;
    }
    patch.thumbnail = thumb;
  }
  if (req.body.projectImages !== undefined) {
    patch.projectImages = cleanArray(req.body.projectImages).filter(isSafeMediaOrLinkUrl);
  }
  if (req.body.projectUrl !== undefined) {
    const url = sanitizeString(req.body.projectUrl, 500);
    if (!isSafeMediaOrLinkUrl(url)) {
      res.status(400).json({ message: 'Invalid project URL.' });
      return;
    }
    patch.projectUrl = url;
  }
  if (req.body.status !== undefined) patch.status = req.body.status === 'inactive' ? 'inactive' : 'active';

  try {
    const updated = await db.updatePortfolio(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: 'Portfolio project not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, 'A portfolio project with this slug already exists.');
  }
}

export async function deletePortfolio(req: Request, res: Response): Promise<void> {
  const deleted = await db.deletePortfolio(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Portfolio project not found.' });
    return;
  }
  res.json({ message: 'Portfolio project deleted.' });
}

// ---------------- Testimonials ----------------
export async function listTestimonials(req: Request, res: Response): Promise<void> {
  const includeInactive = req.query.all === 'true' && (await isVerifiedAdminRequest(req));
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listTestimonialsPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
    });
    res.json(result);
    return;
  }
  const items = await db.listTestimonials(includeInactive);
  res.json(items);
}

export async function createTestimonial(req: Request, res: Response): Promise<void> {
  const customerName = sanitizeString(req.body.customerName, 100);
  const role = sanitizeString(req.body.role, 80) || 'Founder';
  const companyName = sanitizeString(req.body.companyName, 120);
  const profileImage = sanitizeString(req.body.profileImage, 500);
  const review = sanitizeString(req.body.review, 1500);
  const rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));

  if (!customerName || !companyName || !review) {
    res.status(400).json({ message: 'Customer name, company name, and review are required.' });
    return;
  }
  if (!isSafeMediaOrLinkUrl(profileImage)) {
    res.status(400).json({ message: 'Invalid profile image URL.' });
    return;
  }

  const created = await db.createTestimonial({
    customerName,
    role,
    companyName,
    profileImage,
    review,
    rating,
    status: req.body.status === 'inactive' ? 'inactive' : 'active',
  });
  res.status(201).json(created);
}

export async function updateTestimonial(req: Request, res: Response): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (req.body.customerName !== undefined) patch.customerName = sanitizeString(req.body.customerName, 100);
  if (req.body.role !== undefined) patch.role = sanitizeString(req.body.role, 80);
  if (req.body.companyName !== undefined) patch.companyName = sanitizeString(req.body.companyName, 120);
  if (req.body.profileImage !== undefined) {
    const img = sanitizeString(req.body.profileImage, 500);
    if (!isSafeMediaOrLinkUrl(img)) {
      res.status(400).json({ message: 'Invalid profile image URL.' });
      return;
    }
    patch.profileImage = img;
  }
  if (req.body.review !== undefined) patch.review = sanitizeString(req.body.review, 1500);
  if (req.body.rating !== undefined) patch.rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
  if (req.body.status !== undefined) patch.status = req.body.status === 'inactive' ? 'inactive' : 'active';

  const updated = await db.updateTestimonial(String(req.params.id), patch);
  if (!updated) {
    res.status(404).json({ message: 'Testimonial not found.' });
    return;
  }
  res.json(updated);
}

export async function deleteTestimonial(req: Request, res: Response): Promise<void> {
  const deleted = await db.deleteTestimonial(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Testimonial not found.' });
    return;
  }
  res.json({ message: 'Testimonial deleted.' });
}

// ---------------- Website Settings ----------------
export async function getSettings(_req: Request, res: Response): Promise<void> {
  setPublicCacheHeaders(res);
  const settings = await db.getSettings();
  res.json(settings);
}

export async function updateSettings(req: Request, res: Response): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (req.body.companyName !== undefined) patch.companyName = sanitizeString(req.body.companyName, 120);
  if (req.body.logo !== undefined) {
    const logo = sanitizeString(req.body.logo, 500);
    if (!isSafeMediaOrLinkUrl(logo)) {
      res.status(400).json({ message: 'Invalid logo URL.' });
      return;
    }
    patch.logo = logo;
  }
  if (req.body.phone !== undefined) patch.phone = sanitizeString(req.body.phone, 40);
  if (req.body.whatsappNumber !== undefined) patch.whatsappNumber = sanitizeString(req.body.whatsappNumber, 40);
  if (req.body.email !== undefined) {
    const email = sanitizeString(req.body.email, 140).toLowerCase();
    if (email && !isValidEmail(email)) {
      res.status(400).json({ message: 'Invalid contact email address.' });
      return;
    }
    patch.email = email;
  }
  if (req.body.address !== undefined) patch.address = sanitizeString(req.body.address, 300);
  if (req.body.mapsUrl !== undefined) {
    const mapsUrl = sanitizeString(req.body.mapsUrl, 600);
    if (!isSafeMediaOrLinkUrl(mapsUrl)) {
      res.status(400).json({ message: 'Invalid Google Maps URL.' });
      return;
    }
    patch.mapsUrl = mapsUrl;
  }
  if (req.body.footerDescription !== undefined) {
    patch.footerDescription = sanitizeString(req.body.footerDescription, 600);
  }
  if (req.body.socialLinks && typeof req.body.socialLinks === 'object') {
    const sl: Record<string, string> = {};
    for (const key of ['facebook', 'instagram', 'youtube'] as const) {
      if (req.body.socialLinks[key] !== undefined) {
        const val = sanitizeString(req.body.socialLinks[key], 400);
        if (!isSafeMediaOrLinkUrl(val)) {
          res.status(400).json({ message: 'Invalid social profile URL.' });
          return;
        }
        sl[key] = val;
      }
    }
    if (Object.keys(sl).length > 0) patch.socialLinks = sl;
  }
  if (req.body.homepageContent && typeof req.body.homepageContent === 'object') {
    const hc = req.body.homepageContent;
    const hp: Record<string, string> = {};
    if (hc.heroTitle !== undefined) hp.heroTitle = sanitizeString(hc.heroTitle, 200);
    if (hc.heroSubtitle !== undefined) hp.heroSubtitle = sanitizeString(hc.heroSubtitle, 600);
    if (hc.heroImage !== undefined) {
      const heroImage = sanitizeString(hc.heroImage, 500);
      if (!isSafeMediaOrLinkUrl(heroImage)) {
        res.status(400).json({ message: 'Invalid hero image URL.' });
        return;
      }
      hp.heroImage = heroImage;
    }
    if (hc.aboutHeading !== undefined) hp.aboutHeading = sanitizeString(hc.aboutHeading, 150);
    if (hc.aboutDescription !== undefined) hp.aboutDescription = sanitizeString(hc.aboutDescription, 1200);
    if (hc.aboutMission !== undefined) hp.aboutMission = sanitizeString(hc.aboutMission, 800);
    if (hc.aboutVision !== undefined) hp.aboutVision = sanitizeString(hc.aboutVision, 800);
    if (hc.aboutImage !== undefined) {
      const aboutImage = sanitizeString(hc.aboutImage, 500);
      if (!isSafeMediaOrLinkUrl(aboutImage)) {
        res.status(400).json({ message: 'Invalid about image URL.' });
        return;
      }
      hp.aboutImage = aboutImage;
    }
    if (hc.ctaHeading !== undefined) hp.ctaHeading = sanitizeString(hc.ctaHeading, 200);
    if (hc.ctaDescription !== undefined) hp.ctaDescription = sanitizeString(hc.ctaDescription, 500);
    if (Object.keys(hp).length > 0) patch.homepageContent = hp;
  }
  if (req.body.seoSettings && typeof req.body.seoSettings === 'object') {
    const sc = req.body.seoSettings;
    const seo: Record<string, string> = {};
    if (sc.defaultTitle !== undefined) seo.defaultTitle = sanitizeString(sc.defaultTitle, 160);
    if (sc.defaultDescription !== undefined) seo.defaultDescription = sanitizeString(sc.defaultDescription, 320);
    if (sc.keywords !== undefined) seo.keywords = sanitizeString(sc.keywords, 500);
    if (sc.googleAnalyticsId !== undefined) {
      const gaId = sanitizeString(sc.googleAnalyticsId, 40);
      if (gaId && !/^G-[A-Z0-9]{4,20}$/i.test(gaId)) {
        res.status(400).json({ message: 'Google Analytics ID must match format G-XXXXXXXXXX.' });
        return;
      }
      seo.googleAnalyticsId = gaId;
    }
    if (sc.googleSearchConsoleTag !== undefined) {
      seo.googleSearchConsoleTag = sanitizeString(sc.googleSearchConsoleTag, 200);
    }
    if (Object.keys(seo).length > 0) patch.seoSettings = seo;
  }

  const updated = await db.updateSettings(patch);
  res.json(updated);
}

// ---------------- Image Upload ----------------
export async function uploadImage(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ message: 'No image file provided.' });
    return;
  }

  try {
    const result = await storeUploadedImage(req.file);
    res.status(201).json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    const isSafeValidationMessage =
      /^(Image size must be|Unsupported file extension|Unsupported or invalid image format|Persistent media storage is not configured|Invalid destination path)/i.test(
        msg
      );
    if (!isSafeValidationMessage) {
      console.error('[Upload Error]:', error instanceof Error ? error.name : 'UploadError');
    }
    res.status(400).json({ message: isSafeValidationMessage ? msg : 'Image upload failed. Please try again.' });
  }
}
