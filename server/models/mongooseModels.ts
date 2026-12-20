import mongoose, { Schema, Document } from 'mongoose';

const seoSubSchema = new Schema(
  {
    metaTitle: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
    keywords: { type: String, default: '' },
  },
  { _id: false }
);

const adminSchema = new Schema(
  {
    singletonKey: { type: String, default: 'primary-admin', unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'super_admin'], default: 'super_admin' },
    tokenVersion: { type: Number, default: 0 },
    seededTag: { type: String, default: '' },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const serviceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    shortDescription: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    icon: { type: String, default: 'Globe' },
    image: { type: String, default: '' },
    features: [{ type: String }],
    deliverables: [{ type: String }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    order: { type: Number, default: 0 },
    seo: { type: seoSubSchema, default: () => ({}) },
  },
  { timestamps: true }
);

const pricingSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    price: { type: Number, required: true, min: 0 },
    discountedPrice: { type: Number, default: null },
    currency: { type: String, default: 'INR' },
    duration: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    features: [{ type: String }],
    isPopular: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const enquirySchema = new Schema(
  {
    enquiryCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    company: { type: String, default: '', trim: true },
    service: { type: String, required: true, trim: true },
    budget: { type: String, default: 'Not specified', trim: true },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'In Progress', 'Converted', 'Rejected'],
      default: 'New',
      index: true,
    },
    adminNotes: { type: String, default: '' },
    emailDispatched: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const blogSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    featuredImage: { type: String, default: '' },
    author: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    tags: [{ type: String }],
    status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },
    publishedAt: { type: Date, default: Date.now },
    seo: { type: seoSubSchema, default: () => ({}) },
  },
  { timestamps: true }
);

const portfolioSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true },
    clientName: { type: String, default: '' },
    description: { type: String, required: true },
    outcomeMetric: { type: String, default: '' },
    thumbnail: { type: String, default: '' },
    projectImages: [{ type: String }],
    projectUrl: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  },
  { timestamps: true }
);

const testimonialSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true },
    role: { type: String, default: 'Director' },
    companyName: { type: String, required: true, trim: true },
    profileImage: { type: String, default: '' },
    review: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  },
  { timestamps: true }
);

const websiteSettingsSchema = new Schema(
  {
    companyName: { type: String, required: true, default: 'Webz Media Solution' },
    logo: { type: String, default: '' },
    phone: { type: String, required: true, default: '+91 9330187707' },
    whatsappNumber: { type: String, default: '+919330187707' },
    email: { type: String, required: true, default: 'info@webzmedia.co.in' },
    address: {
      type: String,
      required: true,
      default: 'CD-279, Narayantala East, Baguiati, Kolkata, West Bengal – 700059, India',
    },
    mapsUrl: {
      type: String,
      default: 'https://maps.google.com/?q=CD-279+Narayantala+East+Baguiati+Kolkata+700059',
    },
    footerDescription: { type: String, default: '' },
    socialLinks: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    homepageContent: {
      heroTitle: { type: String, default: '' },
      heroSubtitle: { type: String, default: '' },
      heroImage: { type: String, default: '' },
      aboutHeading: { type: String, default: '' },
      aboutDescription: { type: String, default: '' },
      aboutMission: { type: String, default: '' },
      aboutVision: { type: String, default: '' },
      aboutImage: { type: String, default: '' },
      ctaHeading: { type: String, default: '' },
      ctaDescription: { type: String, default: '' },
    },
    seoSettings: {
      defaultTitle: { type: String, default: '' },
      defaultDescription: { type: String, default: '' },
      keywords: { type: String, default: '' },
      googleAnalyticsId: { type: String, default: '' },
      googleSearchConsoleTag: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

serviceSchema.index({ status: 1, order: 1 });
pricingSchema.index({ status: 1, order: 1 });
enquirySchema.index({ status: 1, createdAt: -1 });
blogSchema.index({ status: 1, publishedAt: -1 });
portfolioSchema.index({ status: 1, createdAt: -1 });

const captchaChallengeSchema = new Schema(
  {
    challengeId: { type: String, required: true, unique: true },
    answerHash: { type: String, required: true },
    nonce: { type: String, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

const rateLimitBucketSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 1 },
    resetAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: false }
);

export const AdminModel = mongoose.models.Admin || mongoose.model<Document>('Admin', adminSchema);
export const ServiceModel = mongoose.models.Service || mongoose.model<Document>('Service', serviceSchema);
export const PricingModel = mongoose.models.Pricing || mongoose.model<Document>('Pricing', pricingSchema);
export const EnquiryModel = mongoose.models.Enquiry || mongoose.model<Document>('Enquiry', enquirySchema);
export const BlogModel = mongoose.models.Blog || mongoose.model<Document>('Blog', blogSchema);
export const PortfolioModel = mongoose.models.Portfolio || mongoose.model<Document>('Portfolio', portfolioSchema);
export const TestimonialModel =
  mongoose.models.Testimonial || mongoose.model<Document>('Testimonial', testimonialSchema);
export const WebsiteSettingsModel =
  mongoose.models.WebsiteSettings || mongoose.model<Document>('WebsiteSettings', websiteSettingsSchema);
export const CaptchaChallengeModel =
  mongoose.models.CaptchaChallenge || mongoose.model<Document>('CaptchaChallenge', captchaChallengeSchema);
export const RateLimitBucketModel =
  mongoose.models.RateLimitBucket || mongoose.model<Document>('RateLimitBucket', rateLimitBucketSchema);
