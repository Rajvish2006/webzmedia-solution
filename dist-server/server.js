// server.ts
import fs5 from "fs";
import path4 from "path";
import express2 from "express";
import mongoose7 from "mongoose";
import { createServer as createViteServer } from "vite";

// server/app.ts
import cors from "cors";
import express from "express";
import fs4 from "fs";
import helmet from "helmet";

// server/config/db.ts
import mongoose3 from "mongoose";

// server/config/env.ts
import crypto from "crypto";
import dotenv from "dotenv";
dotenv.config();
var ephemeralJwtSecret = crypto.randomBytes(32).toString("hex");
var ephemeralRefreshSecret = crypto.randomBytes(32).toString("hex");
var ephemeralCaptchaSecret = crypto.randomBytes(32).toString("hex");
var vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "";
var vercelBranchUrl = process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : "";
var vercelProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
var JWT_ISSUER = "webz-media-solution";
var JWT_AUDIENCE = "webz-media-admin";
function isProductionEnvironment() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
}
var rawJwtSecret = process.env.JWT_SECRET?.trim() || "";
var rawRefreshSecret = process.env.JWT_REFRESH_SECRET?.trim() || "";
var rawCaptchaSecret = process.env.CAPTCHA_SECRET?.trim() || "";
function normalizeOrigin(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
}
var explicitAppOrigin = normalizeOrigin(process.env.APP_URL || "");
var explicitFrontendOrigin = normalizeOrigin(process.env.FRONTEND_URL || "");
var devFallbackAppUrl = isProductionEnvironment() ? "" : "http://localhost:3000";
var configuredAppUrl = explicitAppOrigin || explicitFrontendOrigin || normalizeOrigin(vercelProductionUrl) || normalizeOrigin(vercelUrl) || devFallbackAppUrl;
var allowedOrigins = Array.from(
  new Set(
    [
      explicitAppOrigin,
      explicitFrontendOrigin,
      normalizeOrigin(vercelProductionUrl),
      normalizeOrigin(vercelUrl),
      normalizeOrigin(vercelBranchUrl),
      ...isProductionEnvironment() ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"]
    ].filter(Boolean)
  )
);
var allowedHosts = new Set(
  allowedOrigins.map((origin) => {
    try {
      return new URL(origin).host.toLowerCase();
    } catch {
      return "";
    }
  }).filter(Boolean)
);
var env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3e3,
  appUrl: configuredAppUrl,
  frontendUrl: explicitFrontendOrigin || explicitAppOrigin || normalizeOrigin(vercelProductionUrl) || normalizeOrigin(vercelUrl) || "",
  vercelUrl,
  vercelProductionUrl,
  vercelBranchUrl,
  allowedOrigins,
  isVercel: Boolean(process.env.VERCEL),
  mongodbUri: process.env.MONGODB_URI?.trim() || "",
  jwtSecret: isProductionEnvironment() ? rawJwtSecret : rawJwtSecret || ephemeralJwtSecret,
  jwtRefreshSecret: isProductionEnvironment() ? rawRefreshSecret || rawJwtSecret : rawRefreshSecret || rawJwtSecret || ephemeralRefreshSecret,
  captchaSecret: isProductionEnvironment() ? rawCaptchaSecret || rawJwtSecret : rawCaptchaSecret || rawJwtSecret || ephemeralCaptchaSecret,
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() || "",
  adminBootstrapPassword: process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim() || process.env.ADMIN_PASSWORD?.trim() || "",
  googleSiteVerification: process.env.GOOGLE_SITE_VERIFICATION?.trim() || "",
  email: {
    resendApiKey: process.env.RESEND_API_KEY?.trim() || "",
    host: process.env.EMAIL_HOST?.trim() || "",
    port: Number(process.env.EMAIL_PORT) || 587,
    user: process.env.EMAIL_USER?.trim() || "",
    password: process.env.EMAIL_PASSWORD?.trim() || "",
    from: process.env.EMAIL_FROM?.trim() || "info@webzmedia.co.in"
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || "",
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || ""
  }
};
function getCanonicalBaseUrl() {
  return env.frontendUrl || env.appUrl || (isProductionEnvironment() ? "" : `http://localhost:${env.port}`);
}
function isHostAllowed(host) {
  const normalized = host.trim().toLowerCase();
  return Boolean(normalized && allowedHosts.has(normalized));
}
function isOriginAllowed(origin) {
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;
  return allowedOrigins.includes(normalized);
}
function validateProductionSecurityEnv() {
  if (!isProductionEnvironment()) {
    return;
  }
  if (!env.mongodbUri) {
    throw new Error("Startup blocked: MONGODB_URI environment variable is required in production.");
  }
  if (!rawJwtSecret) {
    throw new Error("Startup blocked: JWT_SECRET environment variable is required in production.");
  }
  if (rawJwtSecret.length < 32) {
    throw new Error("Startup blocked: JWT_SECRET must be at least 32 characters long in production.");
  }
  if (new Set(rawJwtSecret).size < 12) {
    throw new Error("Startup blocked: JWT_SECRET does not have sufficient cryptographic entropy.");
  }
  if (/^(secret|changeme|default|password|jwt_secret|123456|admin)/i.test(rawJwtSecret)) {
    throw new Error("Startup blocked: JWT_SECRET uses a weak placeholder value.");
  }
  if (rawJwtSecret === env.mongodbUri) {
    throw new Error("Startup blocked: JWT_SECRET must never match MONGODB_URI.");
  }
  if (rawCaptchaSecret && rawCaptchaSecret.length < 16) {
    throw new Error("Startup blocked: CAPTCHA_SECRET must be at least 16 characters long when set.");
  }
  if (!getCanonicalBaseUrl()) {
    throw new Error(
      "Startup blocked: APP_URL or FRONTEND_URL must be set to a valid http(s) origin in production."
    );
  }
}

// server/services/dataStore.ts
import crypto2 from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import mongoose2 from "mongoose";

// server/models/mongooseModels.ts
import mongoose, { Schema } from "mongoose";
var seoSubSchema = new Schema(
  {
    metaTitle: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    keywords: { type: String, default: "" }
  },
  { _id: false }
);
var adminSchema = new Schema(
  {
    singletonKey: { type: String, default: "primary-admin", unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "super_admin"], default: "super_admin" },
    tokenVersion: { type: Number, default: 0 },
    seededTag: { type: String, default: "" },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);
var serviceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    shortDescription: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    icon: { type: String, default: "Globe" },
    image: { type: String, default: "" },
    features: [{ type: String }],
    deliverables: [{ type: String }],
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    order: { type: Number, default: 0 },
    seo: { type: seoSubSchema, default: () => ({}) }
  },
  { timestamps: true }
);
var pricingSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    price: { type: Number, required: true, min: 0 },
    discountedPrice: { type: Number, default: null },
    currency: { type: String, default: "INR" },
    duration: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    features: [{ type: String }],
    isPopular: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);
var enquirySchema = new Schema(
  {
    enquiryCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    company: { type: String, default: "", trim: true },
    service: { type: String, required: true, trim: true },
    budget: { type: String, default: "Not specified", trim: true },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ["New", "Contacted", "In Progress", "Converted", "Rejected"],
      default: "New",
      index: true
    },
    adminNotes: { type: String, default: "" },
    emailDispatched: { type: Boolean, default: false }
  },
  { timestamps: true }
);
var blogSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    featuredImage: { type: String, default: "" },
    author: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    tags: [{ type: String }],
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
    publishedAt: { type: Date, default: Date.now },
    seo: { type: seoSubSchema, default: () => ({}) }
  },
  { timestamps: true }
);
var portfolioSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true },
    clientName: { type: String, default: "" },
    description: { type: String, required: true },
    outcomeMetric: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    projectImages: [{ type: String }],
    projectUrl: { type: String, default: "" },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true }
  },
  { timestamps: true }
);
var testimonialSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true },
    role: { type: String, default: "Director" },
    companyName: { type: String, required: true, trim: true },
    profileImage: { type: String, default: "" },
    review: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true }
  },
  { timestamps: true }
);
var websiteSettingsSchema = new Schema(
  {
    companyName: { type: String, required: true, default: "Webz Media Solution" },
    logo: { type: String, default: "" },
    phone: { type: String, required: true, default: "+91 9330187707" },
    whatsappNumber: { type: String, default: "+919330187707" },
    email: { type: String, required: true, default: "info@webzmedia.co.in" },
    address: {
      type: String,
      required: true,
      default: "CD-279, Narayantala East, Baguiati, Kolkata, West Bengal \u2013 700059, India"
    },
    mapsUrl: {
      type: String,
      default: "https://maps.google.com/?q=CD-279+Narayantala+East+Baguiati+Kolkata+700059"
    },
    footerDescription: { type: String, default: "" },
    socialLinks: {
      facebook: { type: String, default: "" },
      instagram: { type: String, default: "" },
      youtube: { type: String, default: "" }
    },
    homepageContent: {
      heroTitle: { type: String, default: "" },
      heroSubtitle: { type: String, default: "" },
      heroImage: { type: String, default: "" },
      aboutHeading: { type: String, default: "" },
      aboutDescription: { type: String, default: "" },
      aboutMission: { type: String, default: "" },
      aboutVision: { type: String, default: "" },
      aboutImage: { type: String, default: "" },
      ctaHeading: { type: String, default: "" },
      ctaDescription: { type: String, default: "" }
    },
    seoSettings: {
      defaultTitle: { type: String, default: "" },
      defaultDescription: { type: String, default: "" },
      keywords: { type: String, default: "" },
      googleAnalyticsId: { type: String, default: "" },
      googleSearchConsoleTag: { type: String, default: "" }
    }
  },
  { timestamps: true }
);
serviceSchema.index({ status: 1, order: 1 });
pricingSchema.index({ status: 1, order: 1 });
enquirySchema.index({ status: 1, createdAt: -1 });
blogSchema.index({ status: 1, publishedAt: -1 });
portfolioSchema.index({ status: 1, createdAt: -1 });
var captchaChallengeSchema = new Schema(
  {
    challengeId: { type: String, required: true, unique: true },
    answerHash: { type: String, required: true },
    nonce: { type: String, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
  },
  { timestamps: true }
);
var rateLimitBucketSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 1 },
    resetAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
  },
  { timestamps: false }
);
var AdminModel = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
var ServiceModel = mongoose.models.Service || mongoose.model("Service", serviceSchema);
var PricingModel = mongoose.models.Pricing || mongoose.model("Pricing", pricingSchema);
var EnquiryModel = mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);
var BlogModel = mongoose.models.Blog || mongoose.model("Blog", blogSchema);
var PortfolioModel = mongoose.models.Portfolio || mongoose.model("Portfolio", portfolioSchema);
var TestimonialModel = mongoose.models.Testimonial || mongoose.model("Testimonial", testimonialSchema);
var WebsiteSettingsModel = mongoose.models.WebsiteSettings || mongoose.model("WebsiteSettings", websiteSettingsSchema);
var CaptchaChallengeModel = mongoose.models.CaptchaChallenge || mongoose.model("CaptchaChallenge", captchaChallengeSchema);
var RateLimitBucketModel = mongoose.models.RateLimitBucket || mongoose.model("RateLimitBucket", rateLimitBucketSchema);

// server/services/seedData.ts
var now = (/* @__PURE__ */ new Date()).toISOString();
var initialSettings = {
  id: "site-settings",
  companyName: "Webz Media Solution",
  logo: "",
  phone: "+91 9330187707",
  whatsappNumber: "+919330187707",
  email: "info@webzmedia.co.in",
  address: "CD-279, Narayantala East, Baguiati, Kolkata, West Bengal \u2013 700059, India",
  mapsUrl: "https://maps.google.com/?q=CD-279,+Narayantala+East,+Baguiati,+Kolkata,+West+Bengal+700059",
  footerDescription: "A Kolkata-based digital marketing and website development agency building fast, search-ready websites and measurable acquisition campaigns for growing businesses.",
  socialLinks: {
    facebook: "",
    instagram: "",
    youtube: ""
  },
  homepageContent: {
    heroTitle: "Grow Your Business With Smart Digital Solutions",
    heroSubtitle: "We at Webz Media Solution promise to deliver customized, optimized, and cost-effective Digital Marketing and Website Design Services to our clients.",
    heroImage: "/src/assets/images/hero_agency_workspace_1796722607358.webp",
    aboutHeading: "Who We Are",
    aboutDescription: "Webz Media Solution is a digital solutions agency committed to helping businesses grow through innovative digital marketing, creative website design, and result-oriented online strategies.",
    aboutMission: "To make clean web engineering, transparent search marketing, and conversion-focused campaigns accessible and measurable for Indian and global businesses.",
    aboutVision: "To be the long-term digital partner businesses trust when turning their website into a reliable source of qualified enquiries and revenue.",
    aboutImage: "/src/assets/images/about_team_collaboration_1796722608834.webp",
    ctaHeading: "Ready to Grow Your Business Online?",
    ctaDescription: "Let's discuss your business goals and create the right digital strategy for your success."
  },
  seoSettings: {
    defaultTitle: "Webz Media Solution \u2014 Digital Marketing & Website Design Agency in Kolkata",
    defaultDescription: "Webz Media Solution delivers customized, optimized, and cost-effective Digital Marketing, SEO, E-commerce, and Website Design Services in Kolkata.",
    keywords: "Digital Marketing Agency in Kolkata, Website Design Company in Kolkata, SEO Services in Kolkata, Website Development Services, Social Media Marketing Agency",
    googleAnalyticsId: "",
    googleSearchConsoleTag: ""
  },
  updatedAt: now
};
var initialServices = [
  {
    id: "srv-1",
    title: "Website Design & Development",
    slug: "website-design-development",
    shortDescription: "Responsive, fast-loading business websites built around clear navigation, mobile ergonomics, and lead conversion.",
    description: "Your website is often the first conversation a prospect has with your company. We design and engineer custom React, WordPress, and full-stack business websites tailored to your brand positioning and sales workflow.\n\nEvery site is built mobile-first, optimized for Core Web Vitals, structured with clean semantic HTML for search indexing, and connected directly to your enquiry and CRM pipelines.",
    icon: "Layout",
    image: "/src/assets/images/hero_agency_workspace_1796722607358.webp",
    features: [
      "Custom responsive UI architecture for mobile, tablet, and desktop",
      "Clean Core Web Vitals and fast page load performance",
      "Integrated contact forms, WhatsApp routing, and lead capture",
      "On-page technical SEO setup with structured schema"
    ],
    deliverables: ["Wireframes & UI design", "Production codebase", "SSL & speed setup", "Admin CMS training"],
    status: "active",
    order: 1,
    seo: {
      metaTitle: "Website Design & Development Company in Kolkata | Webz Media Solution",
      metaDescription: "Custom responsive website design and development services in Kolkata built for speed, SEO visibility, and steady business enquiries.",
      keywords: "Website Design Company in Kolkata, Website Development Services"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-2",
    title: "E-commerce Website Development",
    slug: "ecommerce-website-development",
    shortDescription: "Conversion-ready online storefronts with catalog filtering, payment gateways, shipping rules, and inventory control.",
    description: "We build dependable e-commerce stores designed to reduce checkout friction and increase average order value. From D2C fashion and jewellery brands to B2B wholesale portals, we handle catalog structure, Razorpay/Stripe payment integration, GST invoicing, and order notifications.",
    icon: "ShoppingBag",
    image: "/src/assets/images/portfolio_ecommerce_retail_1796722610431.webp",
    features: [
      "High-converting product pages with variant and stock management",
      "Razorpay, PayU, UPI, and international card checkout integration",
      "Order tracking, automated customer emails, and shipping rate rules",
      "Mobile-first cart drawer and streamlined one-page checkout"
    ],
    deliverables: ["Storefront design", "Payment & shipping setup", "Catalog import", "Merchant dashboard"],
    status: "active",
    order: 2,
    seo: {
      metaTitle: "E-commerce Website Development in Kolkata | Webz Media Solution",
      metaDescription: "Launch a fast, secure online store with UPI & card payments, inventory management, and mobile-first checkout.",
      keywords: "E-commerce Website Development Kolkata, Online Store Development"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-3",
    title: "Search Engine Optimization (SEO)",
    slug: "search-engine-optimization",
    shortDescription: "Technical audits, local Kolkata search visibility, content structure, and ethical authority building for sustainable traffic.",
    description: "Sustainable organic search growth comes from fixing crawl barriers, structuring pages around real buyer intent, and publishing useful content consistently. We audit your technical foundation, optimize local Google Business Profiles, refine internal linking, and report clearly on impressions, clicks, and enquiries\u2014without unrealistic ranking guarantees.",
    icon: "Search",
    image: "/src/assets/images/blog_seo_strategy_1796722608149.webp",
    features: [
      "Comprehensive technical site audit and crawl error resolution",
      "Local SEO and Google Business Profile optimization for Kolkata & regional markets",
      "Buyer-intent keyword mapping and on-page metadata optimization",
      "Monthly Search Console and analytics performance reporting"
    ],
    deliverables: ["Technical audit report", "Keyword roadmap", "On-page & schema updates", "Monthly KPI review"],
    status: "active",
    order: 3,
    seo: {
      metaTitle: "SEO Services in Kolkata | Search Engine Optimization | Webz Media Solution",
      metaDescription: "Transparent technical and local SEO services in Kolkata focused on qualified organic traffic and measurable enquiries.",
      keywords: "SEO Services in Kolkata, Local SEO Agency Kolkata"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-4",
    title: "Social Media Marketing",
    slug: "social-media-marketing",
    shortDescription: "Consistent editorial calendars, short-form creative direction, and community engagement across Instagram, Facebook, and LinkedIn.",
    description: "We help brands maintain an authentic, recognizable voice across social channels. Instead of generic filler templates, our team plans monthly content pillars\u2014combining product storytelling, educational carousels, reels scripts, and active audience responses.",
    icon: "Share2",
    image: "/src/assets/images/blog_social_ads_1796722610061.webp",
    features: [
      "Monthly content calendar aligned with seasonal offers and launches",
      "Custom carousel graphics, reel concepts, and copywriting",
      "Profile optimization and consistent visual branding",
      "Audience engagement tracking and monthly reach insights"
    ],
    deliverables: ["Channel strategy", "Monthly creative assets", "Publishing schedule", "Engagement report"],
    status: "active",
    order: 4,
    seo: {
      metaTitle: "Social Media Marketing Agency in Kolkata | Webz Media Solution",
      metaDescription: "Structured social media content calendars, creative design, and brand management across Instagram, Facebook, and LinkedIn.",
      keywords: "Social Media Marketing Agency, Social Media Management Kolkata"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-5",
    title: "Google Ads & PPC Advertising",
    slug: "google-ads-ppc-advertising",
    shortDescription: "High-intent Search, Display, and Shopping campaigns structured to control cost per lead and maximize return on ad spend.",
    description: "Capture prospects at the exact moment they search for your products or services. We structure tight keyword ad groups, filter out wasted spend with negative keyword lists, configure server-side and GA4 conversion tracking, and pair ads with focused landing pages.",
    icon: "Target",
    image: "/src/assets/images/portfolio_saas_analytics_1796722610371.webp",
    features: [
      "Search, Shopping, and Remarketing campaign setup and bid management",
      "Negative keyword pruning to eliminate irrelevant clicks",
      "Call, form, and WhatsApp conversion tracking configuration",
      "A/B ad copy testing and weekly budget pacing"
    ],
    deliverables: ["Account restructure", "Conversion tracking", "Weekly bid optimization", "ROAS & CPL report"],
    status: "active",
    order: 5,
    seo: {
      metaTitle: "Google Ads & PPC Management in Kolkata | Webz Media Solution",
      metaDescription: "Performance-focused Google Search and Shopping campaigns engineered to reduce cost per enquiry.",
      keywords: "Google Ads Agency Kolkata, PPC Advertising Services"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-6",
    title: "Facebook & Instagram Advertising",
    slug: "facebook-instagram-advertising",
    shortDescription: "Targeted Meta lead-generation and catalog retargeting campaigns backed by tested ad creatives and Pixel tracking.",
    description: "Meta advertising works best when sharp creative meets clean audience segmentation. We build full-funnel Facebook and Instagram ad campaigns\u2014testing multiple hooks, configuring Meta Pixel and Conversions API events, and optimizing toward qualified leads or purchases.",
    icon: "Megaphone",
    image: "/src/assets/images/blog_social_ads_1796722610061.webp",
    features: [
      "Meta Pixel & Conversions API event verification",
      "Audience segmentation (lookalikes, custom retargeting, local geo-fencing)",
      "Ad creative variations (static, carousel, and short video)",
      "Instant lead form integration and cost-per-lead monitoring"
    ],
    deliverables: ["Meta campaign architecture", "Ad creative batch", "Pixel setup", "Bi-weekly performance review"],
    status: "active",
    order: 6,
    seo: {
      metaTitle: "Facebook & Instagram Ads Agency | Meta Advertising | Webz Media Solution",
      metaDescription: "Targeted Facebook and Instagram ad campaigns built for local lead generation and e-commerce sales.",
      keywords: "Facebook Ads Agency, Instagram Advertising Kolkata"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-7",
    title: "Graphic Design",
    slug: "graphic-design",
    shortDescription: "Clean visual communication for brochures, pitch decks, social creatives, packaging, and digital display banners.",
    description: "Strong visual hierarchy helps customers understand your offer within seconds. Our graphic design team creates print-ready brochures, investor decks, trade-show standees, social templates, and ad banners that remain cohesive across every customer touchpoint.",
    icon: "PenTool",
    image: "",
    features: [
      "Marketing collateral: brochures, flyers, catalogs, and pitch decks",
      "Digital ad banners and social campaign visual kits",
      "Print-ready CMYK files and crisp RGB digital exports",
      "Consistent typography and layout grids aligned with your brand"
    ],
    deliverables: ["Source design files", "Print-ready PDFs", "Web-optimized exports"],
    status: "active",
    order: 7,
    seo: {
      metaTitle: "Graphic Design Services in Kolkata | Webz Media Solution",
      metaDescription: "Professional brochure, pitch deck, banner, and marketing collateral design for growing brands.",
      keywords: "Graphic Design Agency Kolkata, Marketing Collateral Design"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-8",
    title: "Logo & Branding Design",
    slug: "logo-branding-design",
    shortDescription: "Distinctive brand marks, color systems, typography guidelines, and stationery kits built for lasting recognition.",
    description: "A memorable brand identity goes far beyond a single icon. We research your competitive landscape and craft scalable vector logos paired with documented color palettes, type hierarchies, and real-world brand guidelines so your team stays consistent everywhere.",
    icon: "Compass",
    image: "",
    features: [
      "Original vector logo concepts with clear geometric balance",
      "Comprehensive brand style guide (colors, fonts, spacing rules)",
      "Business stationery (visiting cards, letterheads, email signatures)",
      "Full vector deliverables (SVG, EPS, PDF, PNG)"
    ],
    deliverables: ["3-4 concept directions", "Final vector kit", "Brand guidelines PDF", "Stationery templates"],
    status: "active",
    order: 8,
    seo: {
      metaTitle: "Logo & Brand Identity Design | Webz Media Solution",
      metaDescription: "Custom logo design and complete brand identity systems for startups and established businesses.",
      keywords: "Logo Design Company Kolkata, Brand Identity Agency"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-9",
    title: "Content Marketing",
    slug: "content-marketing",
    shortDescription: "Research-backed website copy, SEO blog articles, case studies, and email sequences written for real readers.",
    description: "Clear, informative writing builds trust faster than aggressive sales copy. We interview your subject-matter leads and produce well-structured website pages, industry blog articles, and client case studies that answer buyer questions and support search visibility.",
    icon: "FileText",
    image: "/src/assets/images/blog_seo_strategy_1796722608149.webp",
    features: [
      "Conversion-focused website & service page copywriting",
      "Search-structured long-form blog posts and guides",
      "Client case studies highlighting measurable outcomes",
      "Editorial calendar planning and tone-of-voice consistency"
    ],
    deliverables: ["Editorial calendar", "Edited & formatted articles", "Meta & heading optimization"],
    status: "active",
    order: 9,
    seo: {
      metaTitle: "Content Marketing & Copywriting Services | Webz Media Solution",
      metaDescription: "Human-written website copy, SEO articles, and case studies crafted to educate buyers and drive organic enquiries.",
      keywords: "Content Marketing Agency, SEO Copywriting Kolkata"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-10",
    title: "Website Maintenance",
    slug: "website-maintenance",
    shortDescription: "Proactive security patches, cloud backups, uptime monitoring, speed checks, and rapid content updates.",
    description: "Websites require steady upkeep to stay fast and secure. Our maintenance retainers cover automated off-site backups, dependency and CMS security updates, broken link monitoring, malware scanning, and quick monthly content or banner updates so your team stays focused on operations.",
    icon: "ShieldCheck",
    image: "",
    features: [
      "Scheduled off-site backups and one-click restore readiness",
      "Core, plugin, and security dependency updates",
      "24/7 uptime monitoring and SSL certificate renewal checks",
      "Monthly content, pricing, and image updates included"
    ],
    deliverables: ["Monthly health report", "Backup logs", "Priority update SLA"],
    status: "active",
    order: 10,
    seo: {
      metaTitle: "Website Maintenance & Support Retainers | Webz Media Solution",
      metaDescription: "Reliable website backups, security patching, speed optimization, and ongoing technical support.",
      keywords: "Website Maintenance Services, Website Support Kolkata"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-11",
    title: "Landing Page Design",
    slug: "landing-page-design",
    shortDescription: "Focused single-goal campaign pages engineered to turn paid search and social ad clicks into qualified enquiries.",
    description: "Sending paid ad traffic to a cluttered homepage wastes budget. We design dedicated campaign landing pages with crisp above-the-fold clarity, social proof positioned next to key claims, fast mobile load times, and friction-free lead capture forms.",
    icon: "MousePointerClick",
    image: "",
    features: [
      "Message-matched headlines tailored to your ad groups",
      "Conversion-tested section flow with localized trust markers",
      "Fast sub-second load times for lower PPC bounce rates",
      "Integrated spam-protected enquiry forms and thank-you tracking"
    ],
    deliverables: ["Custom landing page UI", "Responsive build", "Analytics event setup"],
    status: "active",
    order: 11,
    seo: {
      metaTitle: "High-Converting Landing Page Design | Webz Media Solution",
      metaDescription: "Dedicated PPC and social ad landing pages built to maximize lead conversion rates.",
      keywords: "Landing Page Design Agency, Conversion Rate Optimization"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-12",
    title: "Digital Marketing Consultation",
    slug: "digital-marketing-consultation",
    shortDescription: "Practical strategy sessions, funnel audits, and channel budgeting roadmaps for founders and in-house marketing teams.",
    description: "Not sure whether to prioritize SEO, Google Ads, or a website rebuild first? Book a structured strategy engagement where we audit your existing analytics, review competitor positioning, identify conversion leaks, and hand you a clear 90-day execution roadmap.",
    icon: "Compass",
    image: "/src/assets/images/about_team_collaboration_1796722608834.webp",
    features: [
      "Full audit of website UX, analytics tracking, and ad accounts",
      "Channel prioritization and realistic monthly budget allocation",
      "90-day actionable growth roadmap for your internal team",
      "Follow-up review sessions to track implementation progress"
    ],
    deliverables: ["90-day strategy deck", "Audit findings sheet", "Recorded review session"],
    status: "active",
    order: 12,
    seo: {
      metaTitle: "Digital Marketing Consultation in Kolkata | Webz Media Solution",
      metaDescription: "1-on-1 digital marketing strategy, funnel audits, and 90-day growth roadmaps for growing businesses.",
      keywords: "Digital Marketing Consultant Kolkata, Growth Strategy Audit"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-13",
    title: "WhatsApp Business API & Automation",
    slug: "whatsapp-business-api-automation",
    shortDescription: "Official WhatsApp Business API setup, automated lead qualification flows, CRM sync, and verified business messaging.",
    description: "Turn WhatsApp into a structured, always-on customer acquisition and support channel. We configure the official Meta WhatsApp Cloud API, apply for verified Business Manager status, build multi-step automated greeting and lead qualification flows, and sync incoming chats directly into your CRM or Google Sheets.\n\nIdeal for clinics, real estate agencies, coaching institutes, and local service providers looking to respond to prospects within seconds.",
    icon: "MessageCircle",
    image: "/src/assets/images/blog_social_ads_1796722610061.webp",
    features: [
      "Official Meta WhatsApp Business Cloud API onboarding & verification",
      "Automated lead capture chatbots with instant FAQ & slot booking flows",
      "Approved utility & marketing template message setup",
      "CRM, website form, and Google Sheets webhook integration"
    ],
    deliverables: ["API onboarding", "Chatbot flow map", "Template approvals", "Team inbox training"],
    status: "active",
    order: 13,
    seo: {
      metaTitle: "WhatsApp Business API & Chatbot Automation in Kolkata | Webz Media Solution",
      metaDescription: "Set up official Meta WhatsApp Business API, automated lead capture chatbots, and CRM workflows for faster enquiry conversion.",
      keywords: "WhatsApp Business API Kolkata, WhatsApp Automation Agency, Meta Cloud API"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-14",
    title: "Meta Ads & Click-to-WhatsApp Funnels",
    slug: "meta-click-to-whatsapp-funnels",
    shortDescription: "High-intent Facebook & Instagram ad campaigns engineered to drive instant buyer conversations directly into WhatsApp.",
    description: "Traditional web forms often lose mobile shoppers before submission. Click-to-WhatsApp (CTWA) Meta campaigns send qualified Facebook, Instagram, and Reels traffic straight into a guided WhatsApp conversation where automated prompts collect requirements, share brochures, and book callbacks.\n\nWe connect Meta Pixel and Conversions API feedback loops so Meta optimizes for qualified conversations\u2014not just accidental clicks.",
    icon: "Smartphone",
    image: "/src/assets/images/blog_social_ads_1796722610061.webp",
    features: [
      "Facebook & Instagram Click-to-WhatsApp ad architecture",
      "Automated welcome greeting & requirement-collection prompts",
      "Meta Pixel & Conversions API qualified-lead event optimization",
      "Custom audience retargeting for unanswered WhatsApp enquiries"
    ],
    deliverables: ["CTWA ad creatives", "Automated chat prompt", "CAPI tracking setup", "Weekly CPL report"],
    status: "active",
    order: 14,
    seo: {
      metaTitle: "Meta Click-to-WhatsApp Ads Agency | Webz Media Solution",
      metaDescription: "Convert Facebook and Instagram traffic directly into qualified WhatsApp conversations with Meta CAPI tracking.",
      keywords: "Click to WhatsApp Ads, Meta Ads Agency Kolkata, WhatsApp Lead Generation"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-15",
    title: "WhatsApp Commerce & Broadcast Marketing",
    slug: "whatsapp-commerce-broadcast-marketing",
    shortDescription: "Interactive Meta product catalogs inside WhatsApp, abandoned-cart recovery alerts, and segmented broadcast campaigns.",
    description: "Bring your online storefront directly into the chat window customers already open every day. We link your e-commerce catalog to Meta Commerce Manager for in-chat product browsing, configure automated order confirmation and abandoned-cart nudges, and run compliant promotional broadcasts to segmented buyer lists.",
    icon: "Bot",
    image: "/src/assets/images/portfolio_ecommerce_retail_1796722610431.webp",
    features: [
      "Meta Commerce Manager catalog sync inside WhatsApp Business",
      "Automated abandoned-cart recovery & COD verification messages",
      "Segmented promotional broadcast campaigns with opt-out compliance",
      "Order tracking notifications & post-purchase review prompts"
    ],
    deliverables: ["Catalog sync", "Recovery automation", "Broadcast templates", "Conversion analytics"],
    status: "active",
    order: 15,
    seo: {
      metaTitle: "WhatsApp Commerce & Broadcast Marketing | Webz Media Solution",
      metaDescription: "Launch WhatsApp product catalogs, abandoned cart recovery messages, and compliant broadcast campaigns for your store.",
      keywords: "WhatsApp Commerce Kolkata, WhatsApp Broadcast Marketing, Meta Catalog Setup"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "srv-16",
    title: "Email Marketing & Business Email Services",
    slug: "email-marketing-business-email-services",
    shortDescription: "Custom domain business email setup (Google Workspace/Zoho), SPF/DKIM/DMARC deliverability, and automated lifecycle email campaigns.",
    description: "Reliable email communication drives repeat purchases and keeps your brand out of spam folders. We configure custom-domain business mailboxes (Google Workspace or Zoho Mail), authenticate SPF, DKIM, and DMARC DNS records, connect transactional SMTP or Resend delivery for website enquiries, and design automated welcome and promotional newsletter flows.",
    icon: "Mail",
    image: "/src/assets/images/portfolio_saas_analytics_1796722610371.webp",
    features: [
      "Google Workspace & Zoho Mail custom-domain mailbox setup",
      "Full SPF, DKIM, and DMARC inbox deliverability authentication",
      "Automated welcome, lead-nurture, and cart-recovery drip sequences",
      "Transactional SMTP / Resend API setup for instant enquiry alerts"
    ],
    deliverables: ["DNS & DMARC verification", "SMTP / Resend setup", "HTML email templates", "Campaign analytics"],
    status: "active",
    order: 16,
    seo: {
      metaTitle: "Email Marketing & Business Email Services in Kolkata | Webz Media Solution",
      metaDescription: "Custom domain business email setup, SPF/DKIM/DMARC deliverability, transactional SMTP, and automated email marketing campaigns.",
      keywords: "Email Marketing Agency Kolkata, Business Email Setup, Transactional SMTP & Resend"
    },
    createdAt: now,
    updatedAt: now
  }
];
var initialPricing = [
  {
    id: "prc-1",
    title: "Starter Business Website",
    category: "Website Development",
    price: 18e3,
    discountedPrice: 14999,
    currency: "INR",
    duration: "One-Time",
    description: "Ideal for local businesses, consultants, and clinics launching a credible online presence.",
    features: [
      "Up to 6 custom responsive pages",
      "Mobile-friendly navigation & WhatsApp integration",
      "Contact & enquiry form with email alerts",
      "Basic on-page SEO & XML sitemap setup",
      "30 days post-launch technical support"
    ],
    isPopular: false,
    status: "active",
    order: 1,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-2",
    title: "Growth Corporate & CMS",
    category: "Website Development",
    price: 35e3,
    discountedPrice: 28999,
    currency: "INR",
    duration: "One-Time",
    description: "Built for established companies needing custom UI, blog publishing, and admin content control.",
    features: [
      "Up to 15 bespoke pages with dynamic CMS",
      "Custom service, portfolio, and blog modules",
      "Core Web Vitals speed optimization",
      "Schema markup & Google Analytics 4 setup",
      "90 days priority maintenance & training"
    ],
    isPopular: true,
    status: "active",
    order: 2,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-3",
    title: "Local SEO Foundation",
    category: "SEO Services",
    price: 12e3,
    discountedPrice: 9500,
    currency: "INR",
    duration: "Per Month",
    description: "Designed for Kolkata and regional service businesses targeting local search visibility.",
    features: [
      "Technical site audit & crawl fixes",
      "Google Business Profile optimization",
      "10 target local keywords & on-page updates",
      "2 SEO-structured blog articles per month",
      "Monthly Search Console & ranking report"
    ],
    isPopular: false,
    status: "active",
    order: 3,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-4",
    title: "National Organic Growth",
    category: "SEO Services",
    price: 22e3,
    discountedPrice: 18500,
    currency: "INR",
    duration: "Per Month",
    description: "Comprehensive technical SEO, content production, and authority building for competitive niches.",
    features: [
      "25+ commercial & informational keywords",
      "4 long-form editorial articles per month",
      "Schema.org structured data & internal linking",
      "High-authority digital PR & citations",
      "Bi-weekly strategy & conversion review"
    ],
    isPopular: true,
    status: "active",
    order: 4,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-5",
    title: "Social Brand Presence",
    category: "Social Media Marketing",
    price: 14e3,
    discountedPrice: 11500,
    currency: "INR",
    duration: "Per Month",
    description: "Consistent visual storytelling and community upkeep across Instagram and Facebook.",
    features: [
      "12 custom graphics & carousels per month",
      "4 short-form reel edits / motion posts",
      "Caption copywriting & hashtag research",
      "Monthly content calendar approval",
      "Monthly reach & engagement insights"
    ],
    isPopular: true,
    status: "active",
    order: 5,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-6",
    title: "D2C E-commerce Store",
    category: "E-commerce Development",
    price: 48e3,
    discountedPrice: 39999,
    currency: "INR",
    duration: "One-Time",
    description: "Complete storefront engineered for product discovery, UPI/card checkout, and order tracking.",
    features: [
      "Custom storefront UI & product filtering",
      "Up to 100 initial products & variants uploaded",
      "Razorpay / UPI / COD & shipping rule setup",
      "GST invoice generation & email alerts",
      "60 days launch & catalog support"
    ],
    isPopular: true,
    status: "active",
    order: 6,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-7",
    title: "Full-Funnel Growth Retainer",
    category: "Digital Marketing Packages",
    price: 36e3,
    discountedPrice: 29999,
    currency: "INR",
    duration: "Per Month",
    description: "Integrated SEO, Google Ads, Meta Ads, and landing page optimization under one dedicated team.",
    features: [
      "Google Ads & Meta Ads campaign management",
      "Ongoing technical & content SEO",
      "1 dedicated conversion landing page / month",
      "GA4, Pixel & lead attribution dashboard",
      "Dedicated account strategist & weekly calls"
    ],
    isPopular: true,
    status: "active",
    order: 7,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-8",
    title: "WhatsApp API & Chatbot Setup",
    category: "Meta & WhatsApp Marketing",
    price: 16e3,
    discountedPrice: 12500,
    currency: "INR",
    duration: "One-Time",
    description: "Official Meta WhatsApp Business API onboarding, verified templates, and lead-qualification bot setup.",
    features: [
      "Meta Business Manager & Cloud API verification setup",
      "Custom 5-step automated lead capture chatbot",
      "Up to 10 approved WhatsApp template messages",
      "Google Sheets & CRM lead sync integration",
      "30 days onboarding & workflow support"
    ],
    isPopular: false,
    status: "active",
    order: 8,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-9",
    title: "Meta + WhatsApp Lead Funnel",
    category: "Meta & WhatsApp Marketing",
    price: 24e3,
    discountedPrice: 19500,
    currency: "INR",
    duration: "Per Month",
    description: "Combined Facebook/Instagram Click-to-WhatsApp ads, broadcast automation, and CAPI lead tracking.",
    features: [
      "Click-to-WhatsApp Meta ad campaign management",
      "8 custom Meta ad creatives & reels variations",
      "Meta Pixel & Conversions API tracking setup",
      "Automated follow-up & broadcast segmentation",
      "Weekly cost-per-conversation reporting"
    ],
    isPopular: true,
    status: "active",
    order: 9,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "prc-10",
    title: "Business Email & Automation Suite",
    category: "Email Services",
    price: 14500,
    discountedPrice: 11500,
    currency: "INR",
    duration: "Per Month",
    description: "Complete business email setup, SPF/DKIM/DMARC authentication, transactional SMTP, and monthly newsletter campaigns.",
    features: [
      "Custom domain email & DNS authentication (SPF/DKIM/DMARC)",
      "Transactional SMTP / Resend API setup for website leads",
      "4 custom-designed HTML promotional or newsletter emails/month",
      "Automated welcome & lead follow-up drip sequence",
      "Open-rate, click-through & bounce health reporting"
    ],
    isPopular: false,
    status: "active",
    order: 10,
    createdAt: now,
    updatedAt: now
  }
];
var initialPortfolio = [
  {
    id: "pf-1",
    title: "Modeleve Ethnic & Lifestyle Storefront",
    slug: "modeleve-lifestyle-storefront",
    category: "E-commerce Development",
    clientName: "Modeleve Apparel Pvt. Ltd.",
    description: "Redesigned and engineered a mobile-first D2C fashion storefront with instant collection filtering, size guide drawers, and streamlined UPI checkout\u2014reducing cart abandonment across mobile shoppers.",
    outcomeMetric: "+142% Mobile Checkout Completion in 4 Months",
    thumbnail: "/src/assets/images/portfolio_ecommerce_retail_1796722610431.webp",
    projectImages: ["/src/assets/images/portfolio_ecommerce_retail_1796722610431.webp"],
    projectUrl: "https://webzmedia.co.in",
    status: "active",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "pf-2",
    title: "Synergy B2B Logistics & Fleet Portal",
    slug: "synergy-b2b-logistics-portal",
    category: "Website Design & Development",
    clientName: "Synergy Freight Systems, Kolkata",
    description: "Built a clean corporate web platform and client quote estimator for an eastern India logistics provider, replacing an outdated static brochure site with structured service pages and CRM-routed RFQs.",
    outcomeMetric: "3.1x Qualified Corporate RFQs Within 90 Days",
    thumbnail: "/src/assets/images/portfolio_saas_analytics_1796722610371.webp",
    projectImages: ["/src/assets/images/portfolio_saas_analytics_1796722610371.webp"],
    projectUrl: "https://webzmedia.co.in",
    status: "active",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "pf-3",
    title: "Bengal Heritage Diagnostics \u2014 Local SEO & Ads",
    slug: "bengal-heritage-diagnostics-seo",
    category: "SEO & Performance Marketing",
    clientName: "Bengal Heritage Diagnostics",
    description: "Restructured location pages across Kolkata suburbs, optimized Google Business Profiles, and launched targeted Google Search campaigns for preventive health packages with verified call tracking.",
    outcomeMetric: "44% Lower Cost Per Booked Appointment",
    thumbnail: "/src/assets/images/blog_seo_strategy_1796722608149.webp",
    projectImages: ["/src/assets/images/blog_seo_strategy_1796722608149.webp"],
    projectUrl: "https://webzmedia.co.in",
    status: "active",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "pf-4",
    title: "Orbital Travel \u2014 Social Campaign & Landing System",
    slug: "orbital-travel-social-campaign",
    category: "Social Media & Landing Pages",
    clientName: "Orbital Curated Holidays",
    description: "Produced a cohesive seasonal creative kit across Instagram Stories and Reels paired with fast-loading itinerary enquiry landing pages for group departures.",
    outcomeMetric: "280+ Verified Package Leads in Q1 Campaign",
    thumbnail: "/src/assets/images/blog_social_ads_1796722610061.webp",
    projectImages: ["/src/assets/images/blog_social_ads_1796722610061.webp"],
    projectUrl: "https://webzmedia.co.in",
    status: "active",
    createdAt: now,
    updatedAt: now
  }
];
var initialBlogs = [
  {
    id: "blg-1",
    title: "How Local Businesses in Kolkata Can Structure Pages for Steady Organic Leads",
    slug: "how-kolkata-businesses-structure-pages-for-organic-leads",
    excerpt: "Why clear service architecture, fast mobile loading, and verified Google Business signals outperform generic keyword stuffing.",
    content: "Many business websites treat search engine optimization as an afterthought\u2014adding a few meta keywords after launch and hoping enquiries follow. In practice, search engines and prospective buyers look for the exact same thing: clarity.\n\nStart by giving every core service its own dedicated URL rather than burying ten offerings on a single page. When someone in Baguiati, Salt Lake, or South Kolkata searches for a specific solution, a dedicated service page answers their intent directly with scope, timelines, and proof.\n\nSecond, prioritize Core Web Vitals on mid-range mobile devices. Compress hero media, remove heavy third-party chat widgets that block rendering, and keep forms simple. Faster pages reduce bounce rates and improve how efficiently paid and organic traffic converts.\n\nFinally, pair your website with an accurate Google Business Profile\u2014consistent NAP (Name, Address, Phone) details, real studio photography, and steady customer reviews. Over 3 to 6 months, this combination builds compounding visibility without relying on risky shortcuts.",
    featuredImage: "/src/assets/images/blog_seo_strategy_1796722608149.webp",
    author: "Arjun Chatterjee",
    category: "SEO Strategy",
    tags: ["Local SEO", "Kolkata Business", "Web Architecture"],
    status: "published",
    publishedAt: "2026-11-18T09:00:00.000Z",
    seo: {
      metaTitle: "Local SEO Page Structure Guide for Kolkata Businesses | Webz Media Solution",
      metaDescription: "Practical guide to structuring dedicated service pages, mobile speed, and Google Business signals for steady organic leads.",
      keywords: "SEO Services in Kolkata, Local SEO Guide"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "blg-2",
    title: "Why Dedicated Landing Pages Cut Google Ads Cost Per Enquiry by Over 30%",
    slug: "dedicated-landing-pages-cut-google-ads-cost-per-enquiry",
    excerpt: "Sending paid search clicks to a generic homepage leaks budget. Here is how message-matched landing pages fix conversion rates.",
    content: 'When businesses tell us their Google Ads are generating clicks but very few calls, the bottleneck is rarely the ad platform alone\u2014it is almost always the post-click experience.\n\nA homepage is built to serve everyone: job applicants, existing customers, investors, and casual browsers. A paid search visitor clicking an ad for "E-commerce Website Development" wants immediate confirmation they are in the right place, clear pricing expectations or deliverables, relevant portfolio proof, and a straightforward enquiry form.\n\nBy matching the landing page headline to the search ad group, removing distracting navigation detours, and placing one crisp testimonial adjacent to the form, conversion rates routinely double. Higher landing page relevance also improves Google Ads Quality Score, lowering your cost per click over time.',
    featuredImage: "/src/assets/images/portfolio_saas_analytics_1796722610371.webp",
    author: "Riya Sen",
    category: "Performance Ads",
    tags: ["Google Ads", "Landing Pages", "Conversion"],
    status: "published",
    publishedAt: "2026-11-04T09:00:00.000Z",
    seo: {
      metaTitle: "Cut Google Ads Cost Per Enquiry with Dedicated Landing Pages",
      metaDescription: "Learn how message-matched landing pages improve Quality Score and turn paid search clicks into qualified leads.",
      keywords: "Google Ads PPC Kolkata, Landing Page Conversion"
    },
    createdAt: now,
    updatedAt: now
  },
  {
    id: "blg-3",
    title: "Planning a Practical Social Media Creative System for Small Teams",
    slug: "planning-social-media-creative-system-for-small-teams",
    excerpt: "Stop scrambling for daily posts. Use a four-pillar monthly calendar that connects social content directly to business goals.",
    content: "Posting daily without a clear theme quickly burns out small marketing teams and leaves brand feeds looking inconsistent. A reliable social media system relies on four repeatable content pillars rather than constant reinvention.\n\nPillar 1 is Proof & Outcomes: real client projects, behind-the-scenes work, and customer stories. Pillar 2 is Practical Education: short carousels answering the top five questions prospects ask on sales calls. Pillar 3 is Product or Service Clarity: concise breakdowns of what is included in a package. Pillar 4 is Human Culture: introductions to the people actually delivering the work.\n\nBatching design and copy two weeks ahead frees your team to spend real time responding to comments and direct messages\u2014where social enquiries actually convert.",
    featuredImage: "/src/assets/images/blog_social_ads_1796722610061.webp",
    author: "Souvik Banerjee",
    category: "Social Media",
    tags: ["Social Media Marketing", "Content Calendar", "Branding"],
    status: "published",
    publishedAt: "2026-10-22T09:00:00.000Z",
    seo: {
      metaTitle: "Practical Social Media Creative System | Webz Media Solution",
      metaDescription: "A four-pillar social media content framework that saves time and connects creative output to qualified leads.",
      keywords: "Social Media Marketing Agency, Content Planning"
    },
    createdAt: now,
    updatedAt: now
  }
];
var initialTestimonials = [
  {
    id: "tst-1",
    customerName: "Anirban Mukherjee",
    role: "Founder",
    companyName: "Synergy Freight Systems",
    profileImage: "",
    review: "Our previous site looked dated and rarely brought in serious B2B leads. Webz Media Solution rebuilt our service architecture and quote flow from scratch\u2014within three months our inbound corporate enquiries tripled.",
    rating: 5,
    status: "active",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "tst-2",
    customerName: "Nandini Bose",
    role: "Co-Founder",
    companyName: "Modeleve Apparel",
    profileImage: "",
    review: "They understood mobile checkout friction immediately. After launching the new storefront and streamlining our UPI payment flow, our mobile order completion rate jumped noticeably in the very first quarter.",
    rating: 5,
    status: "active",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "tst-3",
    customerName: "Dr. Subhajit Roy",
    role: "Managing Director",
    companyName: "Bengal Heritage Diagnostics",
    profileImage: "",
    review: "What stood out most was honest reporting. Instead of vanity impressions, their SEO and Google Ads team focused on booked appointments and helped bring our cost per booking down by over 40%.",
    rating: 5,
    status: "active",
    createdAt: now,
    updatedAt: now
  },
  {
    id: "tst-4",
    customerName: "Priyanka Dasgupta",
    role: "Marketing Lead",
    companyName: "Orbital Curated Holidays",
    profileImage: "",
    review: "From Meta ad storyboards to fast landing pages, their turnaround was reliable and grounded. We finished our Q1 seasonal campaign with 280+ verified trip enquiries.",
    rating: 5,
    status: "active",
    createdAt: now,
    updatedAt: now
  }
];

// server/services/dataStore.ts
var DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), "webz-media-data") : path.resolve(process.cwd(), "data");
var STORE_FILE = path.join(DATA_DIR, "store.json");
function isMongoConnected() {
  return mongoose2.connection.readyState === 1;
}
function generateId(prefix) {
  return `${prefix}-${crypto2.randomUUID().slice(0, 8)}`;
}
function assertLocalStoreAllowed() {
  if (isProductionEnvironment()) {
    const err = new Error(
      "Database connection unavailable. Local JSON storage fallback is disabled in production."
    );
    err.status = 503;
    throw err;
  }
}
function readLocalStore() {
  assertLocalStoreAllowed();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const seeded = {
      admins: [],
      services: initialServices,
      pricing: initialPricing,
      enquiries: [],
      blogs: initialBlogs,
      portfolio: initialPortfolio,
      testimonials: initialTestimonials,
      settings: initialSettings
    };
    writeLocalStore(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(STORE_FILE, "utf-8");
  return JSON.parse(raw);
}
function writeLocalStore(data) {
  assertLocalStoreAllowed();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tempFile, STORE_FILE);
}
function mapDoc(doc) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const id = String(obj._id || obj.id || "");
  const mapped = { ...obj, id };
  delete mapped._id;
  delete mapped.__v;
  return mapped;
}
async function ensureSeeded() {
  if (isMongoConnected()) {
    const settingsCount = await WebsiteSettingsModel.countDocuments();
    if (settingsCount === 0) {
      const { id: _ignored, updatedAt: _u, ...settingsPayload } = initialSettings;
      await WebsiteSettingsModel.create(settingsPayload);
    }
    const existingServices = await ServiceModel.find({}, { slug: 1 }).lean();
    const existingSlugs = new Set(existingServices.map((s) => String(s.slug || "").toLowerCase()));
    const missingServices = initialServices.filter((s) => !existingSlugs.has(s.slug.toLowerCase()));
    if (missingServices.length > 0) {
      await ServiceModel.insertMany(
        missingServices.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest)
      );
    }
    const existingPricing = await PricingModel.find({}, { title: 1, category: 1 }).lean();
    const existingPricingKeys = new Set(
      existingPricing.map((p) => `${p.category}::${p.title}`)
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
    const err = new Error("MongoDB connection unavailable for seeding in production.");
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
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function normalizePagination(opts) {
  const page = Math.max(1, Math.floor(Number(opts.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(opts.limit) || 20)));
  return { page, limit, skip: (page - 1) * limit };
}
function paginateArray(items, opts) {
  const { page, limit, skip } = normalizePagination(opts);
  const total = items.length;
  return {
    items: items.slice(skip, skip + limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}
function createConflictError(message) {
  const err = new Error(message);
  err.code = 11e3;
  err.status = 409;
  return err;
}
async function ensureCloudSeeded() {
  await ensureSeeded();
}
var db = {
  // ---------------- Admins (MongoDB-authoritative whenever configured or in production) ----------------
  async countAdmins() {
    if (isMongoConnected()) {
      return AdminModel.countDocuments();
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin records are fetched from MongoDB only.");
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.length;
  },
  async findAdminByEmail(email) {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ email: normalized });
      return doc ? mapDoc(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin records are fetched from MongoDB only.");
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.find((a) => a.email.toLowerCase() === normalized) || null;
  },
  async findAdminById(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await AdminModel.findById(id);
      return doc ? mapDoc(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin records are fetched from MongoDB only.");
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.find((a) => a.id === id) || null;
  },
  async findAdminByResetTokenHash(tokenHash) {
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne({ resetTokenHash: tokenHash });
      return doc ? mapDoc(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin records are fetched from MongoDB only.");
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins.find((a) => a.resetTokenHash === tokenHash) || null;
  },
  async findPrimaryAdmin() {
    if (isMongoConnected()) {
      const doc = await AdminModel.findOne().sort({ createdAt: 1 });
      return doc ? mapDoc(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin records are fetched from MongoDB only.");
      err.status = 503;
      throw err;
    }
    return readLocalStore().admins[0] || null;
  },
  async createAdmin(payload) {
    if (isMongoConnected()) {
      const existingCount = await AdminModel.countDocuments();
      if (existingCount > 0) {
        throw createConflictError("Only one administrator account is permitted.");
      }
      const doc = await AdminModel.create({ ...payload, singletonKey: "primary-admin" });
      return mapDoc(doc);
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin account must be created and stored in MongoDB.");
      err.status = 503;
      throw err;
    }
    const store = readLocalStore();
    if (store.admins.length > 0) {
      throw createConflictError("Only one administrator account is permitted.");
    }
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("adm"), createdAt: now2, updatedAt: now2 };
    store.admins.push(record);
    writeLocalStore(store);
    return record;
  },
  async updateAdmin(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await AdminModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    if (env.mongodbUri || isProductionEnvironment()) {
      const err = new Error("MongoDB connection unavailable. Admin updates must be saved to MongoDB.");
      err.status = 503;
      throw err;
    }
    const store = readLocalStore();
    const index = store.admins.findIndex((a) => a.id === id);
    if (index === -1) return null;
    store.admins[index] = { ...store.admins[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.admins[index];
  },
  // ---------------- Dashboard Stats ----------------
  async getDashboardStats() {
    if (isMongoConnected()) {
      const [
        totalEnquiries,
        newEnquiries,
        totalServices,
        totalBlogs,
        totalPortfolio,
        totalTestimonials,
        totalPricingPackages,
        recentDocs
      ] = await Promise.all([
        EnquiryModel.countDocuments(),
        EnquiryModel.countDocuments({ status: "New" }),
        ServiceModel.countDocuments(),
        BlogModel.countDocuments(),
        PortfolioModel.countDocuments(),
        TestimonialModel.countDocuments(),
        PricingModel.countDocuments(),
        EnquiryModel.find().sort({ createdAt: -1 }).limit(5).lean()
      ]);
      return {
        totalEnquiries,
        newEnquiries,
        totalServices,
        totalBlogs,
        totalPortfolio,
        totalTestimonials,
        totalPricingPackages,
        recentEnquiries: recentDocs.map((d) => mapDoc(d))
      };
    }
    const store = readLocalStore();
    const sortedEnquiries = [...store.enquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      totalEnquiries: sortedEnquiries.length,
      newEnquiries: sortedEnquiries.filter((e) => e.status === "New").length,
      totalServices: store.services.length,
      totalBlogs: store.blogs.length,
      totalPortfolio: store.portfolio.length,
      totalTestimonials: store.testimonials.length,
      totalPricingPackages: store.pricing.length,
      recentEnquiries: sortedEnquiries.slice(0, 5)
    };
  },
  // ---------------- Services ----------------
  async listServices(includeInactive = false) {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: "active" };
      const docs = await ServiceModel.find(filter).sort({ order: 1, createdAt: 1 }).lean();
      return docs.map((d) => mapDoc(d));
    }
    const items = readLocalStore().services;
    return items.filter((s) => includeInactive || s.status === "active").sort((a, b) => a.order - b.order);
  },
  async listServicesPaginated(includeInactive, opts) {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || "").trim();
    const statusFilter = (opts.status || "").trim();
    if (isMongoConnected()) {
      const filter = {};
      if (!includeInactive) {
        filter.status = "active";
      } else if (statusFilter === "active" || statusFilter === "inactive") {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ title: re }, { slug: re }, { shortDescription: re }];
      }
      const [total, docs] = await Promise.all([
        ServiceModel.countDocuments(filter),
        ServiceModel.find(filter).sort({ order: 1, createdAt: 1 }).skip(skip).limit(limit).lean()
      ]);
      return {
        items: docs.map((d) => mapDoc(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().services.filter((s) => {
      if (!includeInactive && s.status !== "active") return false;
      if (includeInactive && (statusFilter === "active" || statusFilter === "inactive") && s.status !== statusFilter) {
        return false;
      }
      if (q) {
        return s.title.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q) || s.shortDescription.toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => a.order - b.order);
    return paginateArray(filtered, opts);
  },
  async findServiceBySlug(slug) {
    if (isMongoConnected()) {
      const doc = await ServiceModel.findOne({ slug: slug.toLowerCase() }).lean();
      return doc ? mapDoc(doc) : null;
    }
    return readLocalStore().services.find((s) => s.slug.toLowerCase() === slug.toLowerCase()) || null;
  },
  async createService(payload) {
    if (isMongoConnected()) {
      const doc = await ServiceModel.create(payload);
      return mapDoc(doc);
    }
    const store = readLocalStore();
    if (store.services.some((s) => s.slug === payload.slug)) {
      throw createConflictError("A service with this slug already exists.");
    }
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("srv"), createdAt: now2, updatedAt: now2 };
    store.services.push(record);
    writeLocalStore(store);
    return record;
  },
  async updateService(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await ServiceModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    const store = readLocalStore();
    const index = store.services.findIndex((s) => s.id === id);
    if (index === -1) return null;
    if (patch.slug && store.services.some((s) => s.slug === patch.slug && s.id !== id)) {
      throw createConflictError("A service with this slug already exists.");
    }
    store.services[index] = { ...store.services[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.services[index];
  },
  async deleteService(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return false;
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
  async listPricing(includeInactive = false) {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: "active" };
      const docs = await PricingModel.find(filter).sort({ order: 1, createdAt: 1 }).lean();
      return docs.map((d) => mapDoc(d));
    }
    return readLocalStore().pricing.filter((p) => includeInactive || p.status === "active").sort((a, b) => a.order - b.order);
  },
  async listPricingPaginated(includeInactive, opts) {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || "").trim();
    const statusFilter = (opts.status || "").trim();
    if (isMongoConnected()) {
      const filter = {};
      if (!includeInactive) {
        filter.status = "active";
      } else if (statusFilter === "active" || statusFilter === "inactive") {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ title: re }, { category: re }, { description: re }];
      }
      const [total, docs] = await Promise.all([
        PricingModel.countDocuments(filter),
        PricingModel.find(filter).sort({ order: 1, createdAt: 1 }).skip(skip).limit(limit).lean()
      ]);
      return {
        items: docs.map((d) => mapDoc(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().pricing.filter((p) => {
      if (!includeInactive && p.status !== "active") return false;
      if (includeInactive && (statusFilter === "active" || statusFilter === "inactive") && p.status !== statusFilter) {
        return false;
      }
      if (q) {
        return p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => a.order - b.order);
    return paginateArray(filtered, opts);
  },
  async createPricing(payload) {
    if (isMongoConnected()) {
      const doc = await PricingModel.create(payload);
      return mapDoc(doc);
    }
    const store = readLocalStore();
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("prc"), createdAt: now2, updatedAt: now2 };
    store.pricing.push(record);
    writeLocalStore(store);
    return record;
  },
  async updatePricing(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await PricingModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    const store = readLocalStore();
    const index = store.pricing.findIndex((p) => p.id === id);
    if (index === -1) return null;
    store.pricing[index] = { ...store.pricing[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.pricing[index];
  },
  async deletePricing(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return false;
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
  async listEnquiries() {
    if (isMongoConnected()) {
      const docs = await EnquiryModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => mapDoc(d));
    }
    return [...readLocalStore().enquiries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },
  async listEnquiriesPaginated(opts) {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || "").trim();
    const statusFilter = (opts.status || "").trim();
    if (isMongoConnected()) {
      const filter = {};
      if (statusFilter && ["New", "Contacted", "In Progress", "Converted", "Rejected"].includes(statusFilter)) {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ name: re }, { email: re }, { service: re }, { enquiryCode: re }, { company: re }];
      }
      const [total, docs] = await Promise.all([
        EnquiryModel.countDocuments(filter),
        EnquiryModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean()
      ]);
      return {
        items: docs.map((d) => mapDoc(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      };
    }
    const q = search.toLowerCase();
    const filtered = [...readLocalStore().enquiries].filter((e) => {
      if (statusFilter && e.status !== statusFilter) return false;
      if (q) {
        return e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || e.service.toLowerCase().includes(q) || e.enquiryCode.toLowerCase().includes(q) || (e.company || "").toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return paginateArray(filtered, opts);
  },
  async findEnquiryById(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await EnquiryModel.findById(id);
      return doc ? mapDoc(doc) : null;
    }
    return readLocalStore().enquiries.find((e) => e.id === id) || null;
  },
  async createEnquiry(payload) {
    if (isMongoConnected()) {
      const doc = await EnquiryModel.create(payload);
      return mapDoc(doc);
    }
    const store = readLocalStore();
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("enq"), createdAt: now2, updatedAt: now2 };
    store.enquiries.unshift(record);
    writeLocalStore(store);
    return record;
  },
  async updateEnquiry(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await EnquiryModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    const store = readLocalStore();
    const index = store.enquiries.findIndex((e) => e.id === id);
    if (index === -1) return null;
    store.enquiries[index] = { ...store.enquiries[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.enquiries[index];
  },
  async deleteEnquiry(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return false;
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
  async listBlogs(includeDrafts = false) {
    if (isMongoConnected()) {
      const filter = includeDrafts ? {} : { status: "published" };
      const docs = await BlogModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).lean();
      return docs.map((d) => mapDoc(d));
    }
    return readLocalStore().blogs.filter((b) => includeDrafts || b.status === "published").sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  },
  async listBlogsPaginated(includeDrafts, opts) {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || "").trim();
    const statusFilter = (opts.status || "").trim();
    if (isMongoConnected()) {
      const filter = {};
      if (!includeDrafts) {
        filter.status = "published";
      } else if (statusFilter === "published" || statusFilter === "draft") {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ title: re }, { slug: re }, { category: re }, { excerpt: re }];
      }
      const [total, docs] = await Promise.all([
        BlogModel.countDocuments(filter),
        BlogModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean()
      ]);
      return {
        items: docs.map((d) => mapDoc(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().blogs.filter((b) => {
      if (!includeDrafts && b.status !== "published") return false;
      if (includeDrafts && (statusFilter === "published" || statusFilter === "draft") && b.status !== statusFilter) {
        return false;
      }
      if (q) {
        return b.title.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q) || b.category.toLowerCase().includes(q) || b.excerpt.toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    return paginateArray(filtered, opts);
  },
  async findBlogBySlug(slug) {
    if (isMongoConnected()) {
      const doc = await BlogModel.findOne({ slug: slug.toLowerCase() }).lean();
      return doc ? mapDoc(doc) : null;
    }
    return readLocalStore().blogs.find((b) => b.slug.toLowerCase() === slug.toLowerCase()) || null;
  },
  async createBlog(payload) {
    if (isMongoConnected()) {
      const doc = await BlogModel.create(payload);
      return mapDoc(doc);
    }
    const store = readLocalStore();
    if (store.blogs.some((b) => b.slug === payload.slug)) {
      throw createConflictError("A blog article with this slug already exists.");
    }
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("blg"), createdAt: now2, updatedAt: now2 };
    store.blogs.unshift(record);
    writeLocalStore(store);
    return record;
  },
  async updateBlog(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await BlogModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    const store = readLocalStore();
    const index = store.blogs.findIndex((b) => b.id === id);
    if (index === -1) return null;
    if (patch.slug && store.blogs.some((b) => b.slug === patch.slug && b.id !== id)) {
      throw createConflictError("A blog article with this slug already exists.");
    }
    store.blogs[index] = { ...store.blogs[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.blogs[index];
  },
  async deleteBlog(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return false;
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
  async listPortfolio(includeInactive = false) {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: "active" };
      const docs = await PortfolioModel.find(filter).sort({ createdAt: -1 }).lean();
      return docs.map((d) => mapDoc(d));
    }
    return readLocalStore().portfolio.filter((p) => includeInactive || p.status === "active");
  },
  async listPortfolioPaginated(includeInactive, opts) {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || "").trim();
    const statusFilter = (opts.status || "").trim();
    if (isMongoConnected()) {
      const filter = {};
      if (!includeInactive) {
        filter.status = "active";
      } else if (statusFilter === "active" || statusFilter === "inactive") {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ title: re }, { slug: re }, { category: re }, { clientName: re }];
      }
      const [total, docs] = await Promise.all([
        PortfolioModel.countDocuments(filter),
        PortfolioModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean()
      ]);
      return {
        items: docs.map((d) => mapDoc(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().portfolio.filter((p) => {
      if (!includeInactive && p.status !== "active") return false;
      if (includeInactive && (statusFilter === "active" || statusFilter === "inactive") && p.status !== statusFilter) {
        return false;
      }
      if (q) {
        return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.clientName || "").toLowerCase().includes(q);
      }
      return true;
    });
    return paginateArray(filtered, opts);
  },
  async findPortfolioBySlug(slug) {
    if (isMongoConnected()) {
      const doc = await PortfolioModel.findOne({ slug: slug.toLowerCase() }).lean();
      return doc ? mapDoc(doc) : null;
    }
    return readLocalStore().portfolio.find((p) => p.slug.toLowerCase() === slug.toLowerCase()) || null;
  },
  async createPortfolio(payload) {
    if (isMongoConnected()) {
      const doc = await PortfolioModel.create(payload);
      return mapDoc(doc);
    }
    const store = readLocalStore();
    if (store.portfolio.some((p) => p.slug === payload.slug)) {
      throw createConflictError("A portfolio project with this slug already exists.");
    }
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("pf"), createdAt: now2, updatedAt: now2 };
    store.portfolio.unshift(record);
    writeLocalStore(store);
    return record;
  },
  async updatePortfolio(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await PortfolioModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    const store = readLocalStore();
    const index = store.portfolio.findIndex((p) => p.id === id);
    if (index === -1) return null;
    if (patch.slug && store.portfolio.some((p) => p.slug === patch.slug && p.id !== id)) {
      throw createConflictError("A portfolio project with this slug already exists.");
    }
    store.portfolio[index] = { ...store.portfolio[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.portfolio[index];
  },
  async deletePortfolio(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return false;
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
  async listTestimonials(includeInactive = false) {
    if (isMongoConnected()) {
      const filter = includeInactive ? {} : { status: "active" };
      const docs = await TestimonialModel.find(filter).sort({ createdAt: -1 }).lean();
      return docs.map((d) => mapDoc(d));
    }
    return readLocalStore().testimonials.filter((t) => includeInactive || t.status === "active");
  },
  async listTestimonialsPaginated(includeInactive, opts) {
    const { page, limit, skip } = normalizePagination(opts);
    const search = (opts.search || "").trim();
    const statusFilter = (opts.status || "").trim();
    if (isMongoConnected()) {
      const filter = {};
      if (!includeInactive) {
        filter.status = "active";
      } else if (statusFilter === "active" || statusFilter === "inactive") {
        filter.status = statusFilter;
      }
      if (search) {
        const re = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ customerName: re }, { companyName: re }, { review: re }];
      }
      const [total, docs] = await Promise.all([
        TestimonialModel.countDocuments(filter),
        TestimonialModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean()
      ]);
      return {
        items: docs.map((d) => mapDoc(d)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit))
      };
    }
    const q = search.toLowerCase();
    const filtered = readLocalStore().testimonials.filter((t) => {
      if (!includeInactive && t.status !== "active") return false;
      if (includeInactive && (statusFilter === "active" || statusFilter === "inactive") && t.status !== statusFilter) {
        return false;
      }
      if (q) {
        return t.customerName.toLowerCase().includes(q) || t.companyName.toLowerCase().includes(q) || t.review.toLowerCase().includes(q);
      }
      return true;
    });
    return paginateArray(filtered, opts);
  },
  async createTestimonial(payload) {
    if (isMongoConnected()) {
      const doc = await TestimonialModel.create(payload);
      return mapDoc(doc);
    }
    const store = readLocalStore();
    const now2 = (/* @__PURE__ */ new Date()).toISOString();
    const record = { ...payload, id: generateId("tst"), createdAt: now2, updatedAt: now2 };
    store.testimonials.unshift(record);
    writeLocalStore(store);
    return record;
  },
  async updateTestimonial(id, patch) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return null;
      const doc = await TestimonialModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? mapDoc(doc) : null;
    }
    const store = readLocalStore();
    const index = store.testimonials.findIndex((t) => t.id === id);
    if (index === -1) return null;
    store.testimonials[index] = { ...store.testimonials[index], ...patch, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeLocalStore(store);
    return store.testimonials[index];
  },
  async deleteTestimonial(id) {
    if (isMongoConnected()) {
      if (!mongoose2.Types.ObjectId.isValid(id)) return false;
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
  async getSettings() {
    if (isMongoConnected()) {
      const doc = await WebsiteSettingsModel.findOne();
      if (doc) return mapDoc(doc);
      const { id: _i, updatedAt: _u, ...payload } = initialSettings;
      const created = await WebsiteSettingsModel.create(payload);
      return mapDoc(created);
    }
    return readLocalStore().settings;
  },
  async updateSettings(patch) {
    if (isMongoConnected()) {
      const current = await WebsiteSettingsModel.findOne();
      if (!current) {
        const { id: _i, updatedAt: _u, ...base } = initialSettings;
        const created = await WebsiteSettingsModel.create({
          ...base,
          ...patch,
          socialLinks: {
            ...base.socialLinks,
            ...patch.socialLinks || {}
          },
          homepageContent: {
            ...base.homepageContent,
            ...patch.homepageContent || {}
          },
          seoSettings: {
            ...base.seoSettings,
            ...patch.seoSettings || {}
          }
        });
        return mapDoc(created);
      }
      const $set = {};
      for (const [key, val] of Object.entries(patch)) {
        if (val === void 0) continue;
        if ((key === "socialLinks" || key === "homepageContent" || key === "seoSettings") && val && typeof val === "object" && !Array.isArray(val)) {
          for (const [subKey, subVal] of Object.entries(val)) {
            if (subVal !== void 0) {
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
      return mapDoc(updated);
    }
    const store = readLocalStore();
    store.settings = {
      ...store.settings,
      ...patch,
      socialLinks: {
        ...store.settings.socialLinks,
        ...patch.socialLinks || {}
      },
      homepageContent: {
        ...store.settings.homepageContent,
        ...patch.homepageContent || {}
      },
      seoSettings: {
        ...store.settings.seoSettings,
        ...patch.seoSettings || {}
      },
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    writeLocalStore(store);
    return store.settings;
  }
};

// server/config/db.ts
var RECONNECT_COOLDOWN_MS = 1e4;
var CONNECT_TIMEOUT_MS = 1e4;
var SERVER_SELECTION_TIMEOUT_MS = 5e3;
var SOCKET_TIMEOUT_MS = 2e4;
var globalForMongoose = globalThis;
var cache = globalForMongoose.__webzMongooseCache || {
  conn: null,
  promise: null,
  seedPromise: null,
  seeded: false,
  listenersAttached: false,
  lastFailureAt: 0,
  lastErrorReason: env.mongodbUri ? "none" : "not_configured"
};
globalForMongoose.__webzMongooseCache = cache;
function classifySafeErrorReason(error) {
  const err = error;
  const name = typeof err?.name === "string" ? err.name : "";
  const code = err?.code;
  if (name === "MongoParseError") return "invalid_uri_format";
  if (code === 18 || code === 8e3 || name === "MongoServerError" && (code === 18 || code === 8e3)) {
    return "auth_failed";
  }
  if (name === "MongoTimeoutError") return "timeout";
  if (name === "MongooseServerSelectionError" || name === "MongoNetworkError" || name === "MongoNetworkTimeoutError" || name === "MongoServerSelectionError") {
    return "network_or_ip_blocked";
  }
  return "connection_error";
}
function formatSafeErrorTag(error) {
  const err = error;
  const name = typeof err?.name === "string" && err.name.trim() ? err.name.trim() : "DatabaseError";
  const code = typeof err?.code === "number" || typeof err?.code === "string" ? ` (code=${String(err.code)})` : "";
  return `${name}${code}`;
}
function attachConnectionListeners() {
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;
  mongoose3.connection.on("connected", () => {
    cache.lastFailureAt = 0;
    cache.lastErrorReason = "none";
  });
  mongoose3.connection.on("disconnected", () => {
    cache.conn = null;
    cache.promise = null;
  });
  mongoose3.connection.on("error", (error) => {
    cache.lastErrorReason = classifySafeErrorReason(error);
    console.error("[DB] MongoDB connection error:", formatSafeErrorTag(error));
  });
}
async function ensureSeededOnce() {
  if (cache.seeded) return;
  if (!cache.seedPromise) {
    cache.seedPromise = ensureCloudSeeded().then(() => {
      cache.seeded = true;
    }).finally(() => {
      cache.seedPromise = null;
    });
  }
  await cache.seedPromise;
}
async function openMongoConnection() {
  if (!cache.promise) {
    const connectPromise = mongoose3.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      connectTimeoutMS: CONNECT_TIMEOUT_MS,
      socketTimeoutMS: SOCKET_TIMEOUT_MS,
      maxPoolSize: 10,
      minPoolSize: 1,
      retryWrites: true
    });
    const timeoutPromise = new Promise((_resolve, reject) => {
      const timer = setTimeout(() => {
        reject(Object.assign(new Error("MongoDB connection timed out."), { name: "MongoTimeoutError" }));
      }, CONNECT_TIMEOUT_MS + 1e3);
      if (typeof timer.unref === "function") timer.unref();
      connectPromise.then(
        () => clearTimeout(timer),
        () => clearTimeout(timer)
      );
    });
    cache.promise = Promise.race([connectPromise, timeoutPromise]).catch((err) => {
      cache.promise = null;
      cache.conn = null;
      cache.lastFailureAt = Date.now();
      cache.lastErrorReason = classifySafeErrorReason(err);
      throw err;
    });
  }
  const conn = await cache.promise;
  cache.conn = conn;
  cache.lastFailureAt = 0;
  cache.lastErrorReason = "none";
  return conn;
}
function getDatabaseHealthStatus() {
  const readyState = mongoose3.connection.readyState;
  const stateMap = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };
  const state = stateMap[readyState] || "disconnected";
  const connected = readyState === 1;
  const reason = connected ? "none" : !env.mongodbUri ? "not_configured" : cache.lastErrorReason;
  return {
    database: connected ? "mongodb" : "local-store",
    connected,
    state,
    reason
  };
}
async function connectDatabase() {
  mongoose3.set("bufferCommands", false);
  attachConnectionListeners();
  validateProductionSecurityEnv();
  if (env.mongodbUri) {
    if (mongoose3.connection.readyState === 1) {
      try {
        await ensureSeededOnce();
      } catch (err) {
        console.warn("[DB] Seed check deferred:", formatSafeErrorTag(err));
      }
      return { mode: "mongodb" };
    }
    try {
      await openMongoConnection();
      try {
        await ensureSeededOnce();
      } catch (err) {
        console.warn("[DB] Initial seed deferred:", formatSafeErrorTag(err));
      }
      return { mode: "mongodb" };
    } catch (error) {
      const safeTag = formatSafeErrorTag(error);
      if (isProductionEnvironment()) {
        throw new Error(`MongoDB connection failed in production: ${safeTag}`);
      }
      console.error(`[DB] MongoDB connection failed in development, falling back to local store: ${safeTag}`);
    }
  } else if (isProductionEnvironment()) {
    throw new Error("MONGODB_URI is required in production.");
  }
  await ensureSeededOnce();
  return { mode: "local-store" };
}
async function ensureDatabaseConnected() {
  if (!env.mongodbUri) return false;
  if (mongoose3.connection.readyState === 1) return true;
  mongoose3.set("bufferCommands", false);
  attachConnectionListeners();
  if (!cache.promise && cache.lastFailureAt > 0 && Date.now() - cache.lastFailureAt < RECONNECT_COOLDOWN_MS) {
    return false;
  }
  try {
    const conn = await openMongoConnection();
    ensureSeededOnce().catch((err) => {
      console.warn("[DB] Reconnect seed deferred:", formatSafeErrorTag(err));
    });
    return Number(conn.connection.readyState) === 1;
  } catch (error) {
    console.warn("[DB] Reconnect attempt failed:", formatSafeErrorTag(error));
    return false;
  }
}

// server/middleware/auth.ts
import crypto3 from "crypto";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import mongoose4 from "mongoose";

// server/validators/input.ts
function sanitizeString(value, maxLength = 5e3) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/[<>]/g, "").trim().slice(0, maxLength);
}
function sanitizeHeaderValue(value, maxLength = 160) {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\u0000-\u001F\u007F]+/g, " ").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}
function sanitizeRichText(value, maxLength = 25e3) {
  if (typeof value !== "string") return "";
  let cleaned = value.replace(/\r\n/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  let prev = "";
  while (cleaned !== prev) {
    prev = cleaned;
    cleaned = cleaned.replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<\/?[a-zA-Z][^>]*>/g, "").replace(/\b(javascript|vbscript|data)\s*:/gi, "");
  }
  return cleaned.replace(/[<>]/g, "").trim().slice(0, maxLength);
}
function parseOptionalIsoDate(value) {
  if (value === void 0) return { ok: true };
  if (value === null || typeof value === "string" && value.trim() === "") {
    return { ok: true };
  }
  if (typeof value !== "string" && !(value instanceof Date) && typeof value !== "number") {
    return { ok: false, error: "Invalid publication date format." };
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: "Invalid publication date. Please provide a valid ISO date." };
  }
  return { ok: true, iso: date.toISOString() };
}
function validatePasswordStrength(password) {
  if (typeof password !== "string") return "Password is required.";
  if (password.trim().length < 8) {
    return "Password must be at least 8 non-space characters long.";
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Password must be 72 bytes or fewer.";
  }
  return null;
}
var FORBIDDEN_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function stripDangerousKeys(input) {
  if (Array.isArray(input)) {
    return input.map(stripDangerousKeys);
  }
  if (input && typeof input === "object") {
    const clean = {};
    for (const [key, val] of Object.entries(input)) {
      if (key.startsWith("$") || key.includes(".") || FORBIDDEN_KEYS.has(key)) continue;
      clean[key] = stripDangerousKeys(val);
    }
    return clean;
  }
  return input;
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
function isValidPhone(phone) {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}
function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
function isSafeMediaOrLinkUrl(url) {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//") && !trimmed.includes("..");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// server/middleware/auth.ts
var SESSION_COOKIE_NAME = "webz_admin_session";
var MAX_FALLBACK_RATE_BUCKETS = 5e3;
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
function resolveClientIp(req) {
  const ip = req.ip || req.socket?.remoteAddress || "0.0.0.0";
  return String(ip).replace(/^::ffff:/, "").trim().slice(0, 64) || "0.0.0.0";
}
var fallbackRateBuckets = /* @__PURE__ */ new Map();
function incrementFallbackBucket(key, nowMs, resetAtMs) {
  if (fallbackRateBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
    for (const [k, v] of fallbackRateBuckets.entries()) {
      if (v.resetAt <= nowMs) fallbackRateBuckets.delete(k);
    }
    while (fallbackRateBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
      const oldestKey = fallbackRateBuckets.keys().next().value;
      if (!oldestKey) break;
      fallbackRateBuckets.delete(oldestKey);
    }
  }
  const existing = fallbackRateBuckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    fallbackRateBuckets.set(key, { count: 1, resetAt: resetAtMs });
    return 1;
  }
  existing.count += 1;
  return existing.count;
}
function isDuplicateKeyError(err) {
  const candidate = err;
  return candidate?.code === 11e3 || candidate?.cause?.code === 11e3;
}
function createDistributedRateLimiter(options) {
  return async (req, res, next) => {
    const clientIp = resolveClientIp(req);
    const nowMs = Date.now();
    const windowSlot = Math.floor(nowMs / options.windowMs);
    const resetAtMs = (windowSlot + 1) * options.windowMs;
    const resetAtDate = new Date(resetAtMs);
    const key = `${options.prefix}:${windowSlot}:${clientIp}`;
    res.setHeader("RateLimit-Limit", String(options.max));
    try {
      let count = 0;
      if (env.mongodbUri && mongoose4.connection.readyState !== 1) {
        await ensureDatabaseConnected();
      }
      if (mongoose4.connection.readyState === 1) {
        try {
          const doc = await RateLimitBucketModel.findOneAndUpdate(
            { key },
            {
              $inc: { count: 1 },
              $setOnInsert: { resetAt: resetAtDate }
            },
            { upsert: true, new: true }
          ).lean();
          count = typeof doc?.count === "number" ? doc.count : incrementFallbackBucket(key, nowMs, resetAtMs);
        } catch (mongoErr) {
          if (isDuplicateKeyError(mongoErr)) {
            try {
              const retried = await RateLimitBucketModel.findOneAndUpdate(
                { key },
                { $inc: { count: 1 } },
                { new: true }
              ).lean();
              count = typeof retried?.count === "number" ? retried.count : incrementFallbackBucket(key, nowMs, resetAtMs);
            } catch (retryErr) {
              console.warn(
                "[RateLimiter] Retry failed, using in-memory fallback:",
                retryErr?.name || "StorageError"
              );
              count = incrementFallbackBucket(key, nowMs, resetAtMs);
            }
          } else {
            console.warn(
              "[RateLimiter] MongoDB bucket unavailable, using in-memory fallback:",
              mongoErr?.name || "StorageError"
            );
            count = incrementFallbackBucket(key, nowMs, resetAtMs);
          }
        }
      } else {
        count = incrementFallbackBucket(key, nowMs, resetAtMs);
      }
      const remaining = Math.max(0, options.max - count);
      const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1e3));
      res.setHeader("RateLimit-Remaining", String(remaining));
      res.setHeader("RateLimit-Reset", String(retryAfterSec));
      if (count > options.max) {
        res.setHeader("Retry-After", String(retryAfterSec));
        res.status(429).json({ message: options.message });
        return;
      }
      next();
    } catch (err) {
      console.error("[RateLimiter Error]:", err?.name || "StorageError");
      const count = incrementFallbackBucket(key, nowMs, resetAtMs);
      if (count > options.max) {
        const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1e3));
        res.setHeader("Retry-After", String(retryAfterSec));
        res.status(429).json({ message: options.message });
        return;
      }
      next();
    }
  };
}
var authLimiter = createDistributedRateLimiter({
  prefix: "auth",
  windowMs: 15 * 60 * 1e3,
  max: 25,
  message: "Too many authentication attempts. Please try again in 15 minutes."
});
var forgotPasswordLimiter = createDistributedRateLimiter({
  prefix: "forgot",
  windowMs: 15 * 60 * 1e3,
  max: 10,
  message: "Too many password reset requests. Please try again in 15 minutes."
});
var enquiryLimiter = createDistributedRateLimiter({
  prefix: "enquiry",
  windowMs: 15 * 60 * 1e3,
  max: 15,
  message: "Too many enquiries submitted from this address. Please try again shortly."
});
var captchaLimiter = createDistributedRateLimiter({
  prefix: "captcha",
  windowMs: 15 * 60 * 1e3,
  max: 30,
  message: "Too many verification challenges requested. Please try again shortly."
});
var uploadLimiter = createDistributedRateLimiter({
  prefix: "upload",
  windowMs: 15 * 60 * 1e3,
  max: 30,
  message: "Too many file uploads. Please try again shortly."
});
var publicApiLimiter = rateLimit({
  windowMs: 60 * 1e3,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many requests. Please slow down and try again shortly." }
});
var accountAttemptBuckets = /* @__PURE__ */ new Map();
function hashAccountKey(scope, identifier) {
  const digest = crypto3.createHash("sha256").update(`${scope}:${identifier.trim().toLowerCase()}`).digest("hex");
  return `${scope}:${digest}`;
}
function isAccountThrottled(scope, identifier, max) {
  const key = hashAccountKey(scope, identifier);
  const now2 = Date.now();
  const entry = accountAttemptBuckets.get(key);
  if (!entry || entry.resetAt <= now2) {
    if (entry) accountAttemptBuckets.delete(key);
    return { throttled: false, retryAfterSec: 0 };
  }
  if (entry.count >= max) {
    return { throttled: true, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now2) / 1e3)) };
  }
  return { throttled: false, retryAfterSec: 0 };
}
function recordAccountAttempt(scope, identifier, windowMs) {
  const key = hashAccountKey(scope, identifier);
  const now2 = Date.now();
  if (accountAttemptBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
    for (const [k, v] of accountAttemptBuckets.entries()) {
      if (v.resetAt <= now2) accountAttemptBuckets.delete(k);
    }
    while (accountAttemptBuckets.size >= MAX_FALLBACK_RATE_BUCKETS) {
      const oldestKey = accountAttemptBuckets.keys().next().value;
      if (!oldestKey) break;
      accountAttemptBuckets.delete(oldestKey);
    }
  }
  const existing = accountAttemptBuckets.get(key);
  if (!existing || existing.resetAt <= now2) {
    accountAttemptBuckets.set(key, { count: 1, resetAt: now2 + windowMs });
    return 1;
  }
  existing.count += 1;
  return existing.count;
}
function clearAccountAttempts(scope, identifier) {
  accountAttemptBuckets.delete(hashAccountKey(scope, identifier));
}
function sanitizeBodyMiddleware(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = stripDangerousKeys(req.body);
  }
  next();
}
function parseCookieValue(cookieHeader, name) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      const val = part.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}
function isSameOriginMutationAllowed(req) {
  const rawOrigin = req.headers.origin;
  const rawReferer = req.headers.referer;
  const candidate = typeof rawOrigin === "string" && rawOrigin.trim() ? rawOrigin.trim() : typeof rawReferer === "string" && rawReferer.trim() ? rawReferer.trim() : "";
  if (!candidate) return false;
  if (isOriginAllowed(candidate)) {
    return true;
  }
  let parsedOriginHost = "";
  try {
    parsedOriginHost = new URL(candidate).host.toLowerCase();
  } catch {
    return false;
  }
  if (isProductionEnvironment()) {
    return isHostAllowed(parsedOriginHost);
  }
  const devHost = String(req.headers.host || "").trim().toLowerCase();
  return Boolean(devHost && parsedOriginHost === devHost);
}
function setNoStoreHeaders(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
}
async function verifyAdminSessionFromRequest(req) {
  const authHeader = req.headers.authorization;
  let token = "";
  let usedCookieAuth = false;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else {
    const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
    if (cookieToken) {
      token = cookieToken;
      usedCookieAuth = true;
    }
  }
  if (!token) {
    return { ok: false, status: 401, message: "Authentication required." };
  }
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase());
  if (usedCookieAuth && isMutation && !isSameOriginMutationAllowed(req)) {
    return { ok: false, status: 403, message: "CSRF validation failed for cookie-authenticated request." };
  }
  if (!env.jwtSecret) {
    return { ok: false, status: 500, message: "Authentication service is not configured." };
  }
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });
    if (env.mongodbUri && mongoose4.connection.readyState !== 1) {
      await ensureDatabaseConnected();
    }
    const admin = await db.findAdminById(decoded.sub);
    if (!admin) {
      return { ok: false, status: 401, message: "Admin session is no longer valid." };
    }
    if (admin.email.toLowerCase() !== String(decoded.email || "").toLowerCase()) {
      return { ok: false, status: 401, message: "Admin credentials changed. Please sign in again." };
    }
    if ((decoded.ver ?? 0) !== (admin.tokenVersion ?? 0)) {
      return { ok: false, status: 401, message: "Session has been revoked. Please sign in again." };
    }
    if (admin.role !== "admin" && admin.role !== "super_admin") {
      return { ok: false, status: 403, message: "Administrator role required." };
    }
    return {
      ok: true,
      status: 200,
      message: "OK",
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role
      }
    };
  } catch (err) {
    if (err?.status === 503) {
      return {
        ok: false,
        status: 503,
        message: "Database connection unavailable. Please try again shortly."
      };
    }
    return { ok: false, status: 401, message: "Session expired or invalid. Please sign in again." };
  }
}
async function isVerifiedAdminRequest(req) {
  const result = await verifyAdminSessionFromRequest(req);
  return result.ok;
}
async function requireAdminAuth(req, res, next) {
  try {
    setNoStoreHeaders(res);
    const result = await verifyAdminSessionFromRequest(req);
    if (!result.ok || !result.admin) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    req.admin = result.admin;
    next();
  } catch (err) {
    next(err);
  }
}

// server/routes/apiRoutes.ts
import { Router } from "express";
import multer from "multer";

// server/controllers/authController.ts
import crypto4 from "crypto";
import bcrypt from "bcryptjs";
import jwt2 from "jsonwebtoken";
import mongoose5 from "mongoose";

// server/services/emailService.ts
import nodemailer from "nodemailer";
function isResendConfigured() {
  return Boolean(env.email.resendApiKey);
}
function isSmtpConfigured() {
  return Boolean(env.email.host && env.email.user && env.email.password);
}
function getEmailProviderStatus() {
  const provider = isResendConfigured() ? "resend" : isSmtpConfigured() ? "smtp" : "none";
  return {
    configured: provider !== "none",
    provider,
    fromEmail: env.email.from
  };
}
function createTransporter() {
  return nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.port === 465,
    connectionTimeout: 8e3,
    greetingTimeout: 8e3,
    socketTimeout: 1e4,
    auth: {
      user: env.email.user,
      pass: env.email.password
    }
  });
}
async function dispatchEmail(options) {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    return { sent: false, reason: "email_not_configured" };
  }
  if (status.provider === "resend") {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(8e3),
        headers: {
          Authorization: `Bearer ${env.email.resendApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: `${options.fromName} <${env.email.from}>`,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          ...options.replyTo ? { reply_to: options.replyTo } : {}
        })
      });
      if (!response.ok) {
        console.error("[Email/Resend] API error status:", response.status);
        return { sent: false, reason: "resend_error" };
      }
      return { sent: true };
    } catch (error) {
      console.error("[Email/Resend] Network error:", error?.name || "NetworkError");
      return { sent: false, reason: "resend_error" };
    }
  }
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"${options.fromName}" <${env.email.from}>`,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      html: options.html
    });
    return { sent: true };
  } catch (error) {
    console.error("[Email/SMTP] Failed to send email:", error?.name || "SmtpError");
    return { sent: false, reason: "smtp_error" };
  }
}
function wrapBrandedEmail(companyName, title, bodyHtml) {
  const safeCompany = escapeHtml(companyName);
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #F6FCF8; border: 1px solid #A7F3D0; border-radius: 12px; overflow: hidden; color: #143B28;">
      <div style="background: linear-gradient(135deg, #114932, #15593D); padding: 20px 24px; color: #ECFDF5;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #6EE7B7; font-weight: 700;">${safeCompany}</div>
        <h2 style="margin: 6px 0 0; font-size: 20px; color: #ECFDF5;">${title}</h2>
      </div>
      <div style="padding: 24px; line-height: 1.65; font-size: 14px; color: #143B28;">
        ${bodyHtml}
      </div>
      <div style="padding: 14px 24px; background: #EBF8F0; border-top: 1px solid #A7F3D0; font-size: 12px; color: #2F5E46;">
        ${safeCompany} \xB7 CD-279, Narayantala East, Baguiati, Kolkata \u2013 700059 \xB7 +91 9330187707
      </div>
    </div>
  `;
}
async function sendEnquiryEmails(enquiry, agencyEmail, companyName) {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    console.info(`[Email] Provider not configured. Enquiry ${enquiry.enquiryCode} saved.`);
    return { sent: false, reason: "email_not_configured" };
  }
  const safeCompany = escapeHtml(companyName);
  const safeName = escapeHtml(enquiry.name);
  const safeService = escapeHtml(enquiry.service);
  const safeBudget = escapeHtml(enquiry.budget);
  const safeMessage = escapeHtml(enquiry.message).replace(/\n/g, "<br/>");
  const [customerResult, agencyResult] = await Promise.all([
    dispatchEmail({
      fromName: companyName,
      to: enquiry.email,
      subject: `We received your enquiry (${enquiry.enquiryCode}) \u2014 ${companyName}`,
      html: wrapBrandedEmail(
        companyName,
        `Thank you for contacting ${safeCompany}`,
        `
          <p>Hi ${safeName},</p>
          <p>We have received your enquiry regarding <strong>${safeService}</strong> (Reference: <strong>${enquiry.enquiryCode}</strong>). Our strategy team will review your requirements and get back to you within one business day.</p>
          <div style="background: #EBF8F0; border: 1px solid #A7F3D0; border-radius: 8px; padding: 14px; margin: 16px 0; font-size: 13px; color: #2F5E46;">
            <strong>Service:</strong> ${safeService}<br/>
            <strong>Estimated Budget:</strong> ${safeBudget}<br/>
            <strong>Direct Phone:</strong> +91 9330187707
          </div>
        `
      )
    }),
    dispatchEmail({
      fromName: `${companyName} Lead Desk`,
      to: agencyEmail || "info@webzmedia.co.in",
      replyTo: enquiry.email,
      subject: `New Enquiry [${enquiry.enquiryCode}]: ${enquiry.service} \u2014 ${enquiry.name}`,
      html: wrapBrandedEmail(
        companyName,
        "New Website Enquiry Received",
        `
          <p><strong>Reference:</strong> ${enquiry.enquiryCode}</p>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(enquiry.phone)}</p>
          <p><strong>Company:</strong> ${escapeHtml(enquiry.company || "N/A")}</p>
          <p><strong>Interested Service:</strong> ${safeService}</p>
          <p><strong>Budget Range:</strong> ${safeBudget}</p>
          <div style="background: #EBF8F0; border: 1px solid #A7F3D0; border-radius: 8px; padding: 14px; margin-top: 12px;">
            ${safeMessage}
          </div>
        `
      )
    })
  ]);
  return customerResult.sent || agencyResult.sent ? { sent: true } : { sent: false, reason: customerResult.reason || agencyResult.reason };
}
async function sendEnquiryReplyEmail(params) {
  const safeName = escapeHtml(params.customerName);
  const safeBody = escapeHtml(params.message).replace(/\n/g, "<br/>");
  return dispatchEmail({
    fromName: params.companyName,
    to: params.to,
    replyTo: params.agencyEmail || env.email.from,
    subject: params.subject,
    html: wrapBrandedEmail(
      params.companyName,
      `Update on Enquiry ${escapeHtml(params.enquiryCode)}`,
      `
        <p>Hi ${safeName},</p>
        <p>${safeBody}</p>
      `
    )
  });
}
async function sendTestEmail(recipientEmail, companyName) {
  return dispatchEmail({
    fromName: companyName,
    to: recipientEmail,
    subject: `Email Delivery Verification \u2014 ${companyName}`,
    html: wrapBrandedEmail(
      companyName,
      "Email Delivery Verified",
      `
        <p>Your outbound email integration for <strong>${escapeHtml(companyName)}</strong> is active and delivering messages properly.</p>
        <p style="font-size: 12px; color: #2F5E46;">Sent at ${(/* @__PURE__ */ new Date()).toISOString()}</p>
      `
    )
  });
}
async function sendPasswordResetEmail(recipientEmail, resetUrl, companyName) {
  const res = await dispatchEmail({
    fromName: companyName,
    to: recipientEmail,
    subject: `Admin Password Reset \u2014 ${companyName}`,
    html: wrapBrandedEmail(
      companyName,
      "Admin Password Reset Request",
      `
        <p>Click the button below within 15 minutes to set a new cloud admin password:</p>
        <p style="margin: 20px 0;">
          <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:11px 20px;background:#16A34A;color:#ECFDF5;text-decoration:none;border-radius:8px;font-weight:600;">Reset Admin Password</a>
        </p>
        <p style="font-size:12px;color:#47765E;">If you did not request this reset, you can safely ignore this email.</p>
      `
    )
  });
  return { sent: res.sent };
}

// server/controllers/authController.ts
function isHttpsRequest(req) {
  if (isProductionEnvironment()) return true;
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  return req.secure || forwardedProto === "https";
}
function appendSessionCookie(req, res, token, maxAgeSeconds) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/api",
    "HttpOnly",
    `Max-Age=${maxAgeSeconds}`,
    secure ? "SameSite=None" : "SameSite=Lax"
  ];
  if (secure) {
    parts.push("Secure", "Partitioned");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function clearSessionCookie(req, res) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/api",
    "HttpOnly",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    secure ? "SameSite=None" : "SameSite=Lax"
  ];
  if (secure) {
    parts.push("Secure", "Partitioned");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}
function issueToken(admin) {
  if (!env.jwtSecret) {
    throw new Error("JWT signing secret is not configured.");
  }
  return jwt2.sign(
    {
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      ver: admin.tokenVersion ?? 0
    },
    env.jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: "8h",
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    }
  );
}
async function getAuthStatus(_req, res) {
  setNoStoreHeaders(res);
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const adminCount = await db.countAdmins();
  res.json({
    adminConfigured: adminCount > 0,
    cloudAdminExists: adminCount > 0,
    storage: mongoose5.connection.readyState === 1 ? "mongodb" : "local-store"
  });
}
async function activateCloudAdmin(req, res) {
  setNoStoreHeaders(res);
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const adminCount = await db.countAdmins();
  if (adminCount > 0) {
    res.status(403).json({ message: "Single cloud admin is already registered. Please sign in." });
    return;
  }
  const name = sanitizeString(req.body.name, 80) || "Administrator";
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!isValidEmail(email)) {
    res.status(400).json({ message: "Please enter a valid admin email address." });
    return;
  }
  const passwordErr = validatePasswordStrength(password);
  if (passwordErr) {
    res.status(400).json({ message: passwordErr });
    return;
  }
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await db.createAdmin({
      name,
      email,
      password: passwordHash,
      role: "super_admin",
      seededTag: "webzmedia-seed-v1",
      resetTokenHash: null,
      resetTokenExpiresAt: null
    });
    const token = issueToken(created);
    appendSessionCookie(req, res, token, 8 * 60 * 60);
    res.status(201).json({
      token,
      admin: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role
      }
    });
  } catch (err) {
    const e = err;
    if (e?.status === 503) {
      res.status(503).json({ message: e.message || "MongoDB is temporarily unavailable. Please try again shortly." });
      return;
    }
    if (e?.code === 11e3 || e?.status === 409 || /only one administrator/i.test(e?.message || "")) {
      res.status(403).json({ message: "Single cloud admin is already registered. Please sign in." });
      return;
    }
    throw err;
  }
}
async function loginAdmin(req, res) {
  setNoStoreHeaders(res);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!isValidEmail(email) || !password) {
    res.status(400).json({ message: "Email and password are required." });
    return;
  }
  const loginThrottle = isAccountThrottled("login", email, 10);
  if (loginThrottle.throttled) {
    res.setHeader("Retry-After", String(loginThrottle.retryAfterSec));
    res.status(429).json({ message: "Too many failed sign-in attempts for this account. Please try again later." });
    return;
  }
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const primaryAdmin = await db.findPrimaryAdmin();
  if (!primaryAdmin) {
    res.status(404).json({
      message: "No cloud admin account exists yet. Activate your single MongoDB admin below."
    });
    return;
  }
  if (primaryAdmin.email.toLowerCase() !== email) {
    recordAccountAttempt("login", email, 15 * 60 * 1e3);
    res.status(401).json({ message: "Invalid email or password." });
    return;
  }
  const isMatch = await bcrypt.compare(password, primaryAdmin.password);
  if (!isMatch) {
    recordAccountAttempt("login", email, 15 * 60 * 1e3);
    res.status(401).json({ message: "Invalid email or password." });
    return;
  }
  clearAccountAttempts("login", email);
  if (primaryAdmin.role !== "admin" && primaryAdmin.role !== "super_admin") {
    res.status(403).json({ message: "Administrator access required." });
    return;
  }
  const token = issueToken(primaryAdmin);
  appendSessionCookie(req, res, token, 8 * 60 * 60);
  res.json({
    token,
    admin: {
      id: primaryAdmin.id,
      name: primaryAdmin.name,
      email: primaryAdmin.email,
      role: primaryAdmin.role
    }
  });
}
async function logoutAdmin(req, res) {
  setNoStoreHeaders(res);
  const hasBearer = Boolean(req.headers.authorization?.startsWith("Bearer "));
  const hasSessionCookie = Boolean(parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME));
  if (!hasBearer && hasSessionCookie && !isSameOriginMutationAllowed(req)) {
    res.status(403).json({ message: "CSRF validation failed for cookie-authenticated logout." });
    return;
  }
  const session = await verifyAdminSessionFromRequest(req);
  if (session.ok && session.admin) {
    const admin = await db.findAdminById(session.admin.id);
    if (admin) {
      await db.updateAdmin(admin.id, { tokenVersion: (admin.tokenVersion ?? 0) + 1 });
    }
  }
  clearSessionCookie(req, res);
  res.json({ message: "Signed out successfully." });
}
async function getCurrentAdmin(req, res) {
  if (!req.admin) {
    res.status(401).json({ message: "Not authenticated." });
    return;
  }
  res.json({ admin: req.admin });
}
async function updateAdminProfile(req, res) {
  if (!req.admin) {
    res.status(401).json({ message: "Not authenticated." });
    return;
  }
  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  if (name.length < 2 || !isValidEmail(email)) {
    res.status(400).json({ message: "Valid name (2+ chars) and email are required." });
    return;
  }
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  let updated;
  try {
    updated = await db.updateAdmin(req.admin.id, { name, email });
  } catch (err) {
    const e = err;
    if (e?.status === 503) {
      res.status(503).json({ message: "Database connection unavailable. Please try again shortly." });
      return;
    }
    if (e?.code === 11e3 || e?.status === 409) {
      res.status(409).json({ message: "That email address is already in use." });
      return;
    }
    throw err;
  }
  if (!updated) {
    res.status(404).json({ message: "Admin profile not found." });
    return;
  }
  const refreshedToken = issueToken(updated);
  appendSessionCookie(req, res, refreshedToken, 8 * 60 * 60);
  res.json({
    token: refreshedToken,
    admin: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role
    }
  });
}
async function changeAdminPassword(req, res) {
  setNoStoreHeaders(res);
  if (!req.admin) {
    res.status(401).json({ message: "Not authenticated." });
    return;
  }
  const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
  const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
  const passwordErr = validatePasswordStrength(newPassword);
  if (passwordErr) {
    res.status(400).json({ message: passwordErr });
    return;
  }
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const admin = await db.findAdminById(req.admin.id);
  if (!admin) {
    res.status(404).json({ message: "Admin record not found." });
    return;
  }
  const matches = await bcrypt.compare(currentPassword, admin.password);
  if (!matches) {
    res.status(400).json({ message: "Current password is incorrect." });
    return;
  }
  const newHash = await bcrypt.hash(newPassword, 12);
  const updated = await db.updateAdmin(admin.id, {
    password: newHash,
    tokenVersion: (admin.tokenVersion ?? 0) + 1
  });
  const refreshedToken = updated ? issueToken(updated) : void 0;
  if (refreshedToken) {
    appendSessionCookie(req, res, refreshedToken, 8 * 60 * 60);
  }
  res.json({
    message: "Password updated in MongoDB successfully.",
    token: refreshedToken,
    admin: updated ? {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role
    } : void 0
  });
}
async function forgotPassword(req, res) {
  setNoStoreHeaders(res);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ message: "Please provide a valid email address." });
    return;
  }
  const baseUrl = getCanonicalBaseUrl();
  if (!baseUrl) {
    res.status(503).json({ message: "Password reset service is not configured. Contact the site administrator." });
    return;
  }
  const resetThrottle = isAccountThrottled("forgot", email, 3);
  if (resetThrottle.throttled) {
    res.json({
      message: "If an account matches that email, a password reset link has been sent. Ensure email settings (Resend or SMTP) are configured."
    });
    return;
  }
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const admin = await db.findAdminByEmail(email);
  if (admin) {
    recordAccountAttempt("forgot", email, 15 * 60 * 1e3);
    const rawToken = crypto4.randomBytes(24).toString("hex");
    const tokenHash = crypto4.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1e3).toISOString();
    await db.updateAdmin(admin.id, {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: expiresAt
    });
    const settings = await db.getSettings();
    const resetUrl = `${baseUrl.replace(/\/$/, "")}/admin?resetToken=${rawToken}`;
    await sendPasswordResetEmail(admin.email, resetUrl, settings.companyName);
  }
  res.json({
    message: "If an account matches that email, a password reset link has been sent. Ensure email settings (Resend or SMTP) are configured."
  });
}
async function resetPassword(req, res) {
  setNoStoreHeaders(res);
  const token = typeof req.body.token === "string" ? req.body.token.trim() : "";
  const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
  const passwordErr = validatePasswordStrength(newPassword);
  if (!token || passwordErr) {
    res.status(400).json({ message: passwordErr || "Valid reset token is required." });
    return;
  }
  if (env.mongodbUri && mongoose5.connection.readyState !== 1) {
    await ensureDatabaseConnected();
  }
  const tokenHash = crypto4.createHash("sha256").update(token).digest("hex");
  const admin = await db.findAdminByResetTokenHash(tokenHash);
  if (!admin || !admin.resetTokenExpiresAt || new Date(admin.resetTokenExpiresAt).getTime() < Date.now()) {
    res.status(400).json({ message: "Password reset link is invalid or has expired." });
    return;
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.updateAdmin(admin.id, {
    password: passwordHash,
    tokenVersion: (admin.tokenVersion ?? 0) + 1,
    resetTokenHash: null,
    resetTokenExpiresAt: null
  });
  res.json({ message: "Your cloud admin password has been reset. You can now sign in." });
}

// server/services/mediaService.ts
import crypto5 from "crypto";
import fs2 from "fs";
import os2 from "os";
import path2 from "path";
import { v2 as cloudinary } from "cloudinary";
var UPLOADS_DIR = process.env.VERCEL ? path2.join(os2.tmpdir(), "webz-media-uploads") : path2.resolve(process.cwd(), "uploads");
var MAX_IMAGE_BYTES = 5 * 1024 * 1024;
var ALLOWED_EXTENSIONS = /* @__PURE__ */ new Set([".jpg", ".jpeg", ".png", ".webp"]);
function detectRasterImageFormat(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  if (buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71 && buffer[4] === 13 && buffer[5] === 10 && buffer[6] === 26 && buffer[7] === 10) {
    return { ext: ".png", mime: "image/png" };
  }
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: ".webp", mime: "image/webp" };
  }
  return null;
}
function isCloudinaryConfigured() {
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}
async function storeUploadedImage(file) {
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image size must be between 1 byte and 5 MB.");
  }
  if (file.originalname) {
    const ext = path2.extname(file.originalname).toLowerCase();
    if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
      throw new Error("Unsupported file extension. Only JPG, PNG, and WebP images are allowed.");
    }
  }
  const detected = detectRasterImageFormat(file.buffer);
  if (!detected) {
    throw new Error("Unsupported or invalid image format. Only valid JPG, PNG, and WebP raster images are allowed.");
  }
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true
    });
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "webz-media-solution",
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          format: detected.ext.slice(1)
        },
        (err, result) => {
          if (err || !result?.secure_url) return reject(err || new Error("Cloudinary upload failed."));
          resolve(result);
        }
      );
      stream.end(file.buffer);
    });
    return { url: uploadResult.secure_url, storage: "cloudinary" };
  }
  if (isProductionEnvironment() || env.isVercel) {
    throw new Error(
      "Persistent media storage is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }
  if (!fs2.existsSync(UPLOADS_DIR)) {
    fs2.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const safeFilename = `${crypto5.randomUUID()}${detected.ext}`;
  const resolvedDest = path2.resolve(UPLOADS_DIR, safeFilename);
  if (!resolvedDest.startsWith(UPLOADS_DIR + path2.sep)) {
    throw new Error("Invalid destination path.");
  }
  fs2.writeFileSync(resolvedDest, file.buffer, { mode: 420 });
  return { url: `/uploads/${safeFilename}`, storage: "local" };
}

// server/controllers/cmsController.ts
function cleanArray(input) {
  if (!Array.isArray(input)) return [];
  return input.map((v) => sanitizeString(v, 300)).filter(Boolean);
}
function clampOrder(input) {
  const num = Number(input);
  if (!Number.isFinite(num)) return 0;
  return Math.max(-1e4, Math.min(1e4, Math.trunc(num)));
}
function setPublicCacheHeaders(res) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
}
function wantsPagination(req) {
  return req.query.page !== void 0 || req.query.limit !== void 0 || req.query.paginated === "true";
}
function sendMutationError(res, error, duplicateMessage) {
  const err = error;
  if (err?.status === 503 || err?.name === "MongooseServerSelectionError" || err?.name === "MongoNetworkError") {
    res.status(503).json({ message: "Database connection unavailable. Please try again shortly." });
    return;
  }
  if (err?.code === 11e3 || err?.status === 409) {
    res.status(409).json({ message: duplicateMessage });
    return;
  }
  res.status(400).json({ message: "Unable to save record. Please verify your input." });
}
async function getDashboardStats(_req, res) {
  const stats = await db.getDashboardStats();
  res.json(stats);
}
async function listServices(req, res) {
  const includeInactive = req.query.all === "true" && await isVerifiedAdminRequest(req);
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listServicesPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === "string" ? req.query.search : "",
      status: typeof req.query.status === "string" ? req.query.status : ""
    });
    res.json(result);
    return;
  }
  const items = await db.listServices(includeInactive);
  res.json(items);
}
async function getServiceBySlug(req, res) {
  const item = await db.findServiceBySlug(String(req.params.slug));
  if (!item || item.status !== "active" && !await isVerifiedAdminRequest(req)) {
    res.status(404).json({ message: "Service not found." });
    return;
  }
  res.json(item);
}
async function createService(req, res) {
  const title = sanitizeString(req.body.title, 120);
  const rawSlug = sanitizeString(req.body.slug, 140) || title;
  const slug = slugify(rawSlug);
  const shortDescription = sanitizeString(req.body.shortDescription, 400);
  const description = sanitizeRichText(req.body.description, 15e3);
  const icon = sanitizeString(req.body.icon, 40) || "Globe";
  const image = sanitizeString(req.body.image, 500);
  if (!title || !slug || !shortDescription || !description) {
    res.status(400).json({ message: "Title, short description, and full description are required." });
    return;
  }
  if (!isSafeMediaOrLinkUrl(image)) {
    res.status(400).json({ message: "Invalid image URL." });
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
      status: req.body.status === "inactive" ? "inactive" : "active",
      order: clampOrder(req.body.order),
      seo: {
        metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
        metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
        keywords: sanitizeString(req.body.seo?.keywords, 300)
      }
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, "A service with this slug already exists.");
  }
}
async function updateService(req, res) {
  const patch = {};
  if (req.body.title !== void 0) patch.title = sanitizeString(req.body.title, 120);
  if (req.body.slug !== void 0) patch.slug = slugify(sanitizeString(req.body.slug, 140));
  if (req.body.shortDescription !== void 0)
    patch.shortDescription = sanitizeString(req.body.shortDescription, 400);
  if (req.body.description !== void 0) patch.description = sanitizeRichText(req.body.description, 15e3);
  if (req.body.icon !== void 0) patch.icon = sanitizeString(req.body.icon, 40);
  if (req.body.image !== void 0) {
    const img = sanitizeString(req.body.image, 500);
    if (!isSafeMediaOrLinkUrl(img)) {
      res.status(400).json({ message: "Invalid image URL." });
      return;
    }
    patch.image = img;
  }
  if (req.body.features !== void 0) patch.features = cleanArray(req.body.features);
  if (req.body.deliverables !== void 0) patch.deliverables = cleanArray(req.body.deliverables);
  if (req.body.status !== void 0) patch.status = req.body.status === "inactive" ? "inactive" : "active";
  if (req.body.order !== void 0) patch.order = clampOrder(req.body.order);
  if (req.body.seo !== void 0) {
    patch.seo = {
      metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
      metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
      keywords: sanitizeString(req.body.seo?.keywords, 300)
    };
  }
  try {
    const updated = await db.updateService(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: "Service not found." });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, "A service with this slug already exists.");
  }
}
async function deleteService(req, res) {
  const deleted = await db.deleteService(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: "Service not found." });
    return;
  }
  res.json({ message: "Service deleted." });
}
async function listPricing(req, res) {
  const includeInactive = req.query.all === "true" && await isVerifiedAdminRequest(req);
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listPricingPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === "string" ? req.query.search : "",
      status: typeof req.query.status === "string" ? req.query.status : ""
    });
    res.json(result);
    return;
  }
  const items = await db.listPricing(includeInactive);
  res.json(items);
}
async function createPricing(req, res) {
  const title = sanitizeString(req.body.title, 120);
  const category = sanitizeString(req.body.category, 80);
  const price = Number(req.body.price);
  const rawDiscount = req.body.discountedPrice;
  const discountedPrice = rawDiscount !== void 0 && rawDiscount !== "" && rawDiscount !== null ? Number(rawDiscount) : null;
  const duration = sanitizeString(req.body.duration, 60) || "Per Month";
  const description = sanitizeString(req.body.description, 400);
  if (!title || !category || !Number.isFinite(price) || price < 0) {
    res.status(400).json({ message: "Package title, category, and valid non-negative price are required." });
    return;
  }
  if (discountedPrice !== null && (!Number.isFinite(discountedPrice) || discountedPrice < 0 || discountedPrice > price)) {
    res.status(400).json({ message: "Discounted price must be a finite number between 0 and the regular price." });
    return;
  }
  try {
    const created = await db.createPricing({
      title,
      category,
      price,
      discountedPrice,
      currency: sanitizeString(req.body.currency, 10) || "INR",
      duration,
      description,
      features: cleanArray(req.body.features),
      isPopular: Boolean(req.body.isPopular),
      status: req.body.status === "inactive" ? "inactive" : "active",
      order: clampOrder(req.body.order)
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, "A pricing package with these details already exists.");
  }
}
async function updatePricing(req, res) {
  const patch = {};
  if (req.body.title !== void 0) patch.title = sanitizeString(req.body.title, 120);
  if (req.body.category !== void 0) patch.category = sanitizeString(req.body.category, 80);
  if (req.body.price !== void 0) {
    const p = Number(req.body.price);
    if (!Number.isFinite(p) || p < 0) {
      res.status(400).json({ message: "Price must be a valid non-negative number." });
      return;
    }
    patch.price = p;
  }
  if (req.body.discountedPrice !== void 0) {
    if (req.body.discountedPrice === "" || req.body.discountedPrice === null) {
      patch.discountedPrice = null;
    } else {
      const dp = Number(req.body.discountedPrice);
      if (!Number.isFinite(dp) || dp < 0) {
        res.status(400).json({ message: "Discounted price must be a valid non-negative number." });
        return;
      }
      patch.discountedPrice = dp;
    }
  }
  if (req.body.currency !== void 0) patch.currency = sanitizeString(req.body.currency, 10) || "INR";
  if (req.body.duration !== void 0) patch.duration = sanitizeString(req.body.duration, 60);
  if (req.body.description !== void 0) patch.description = sanitizeString(req.body.description, 400);
  if (req.body.features !== void 0) patch.features = cleanArray(req.body.features);
  if (req.body.isPopular !== void 0) patch.isPopular = Boolean(req.body.isPopular);
  if (req.body.status !== void 0) patch.status = req.body.status === "inactive" ? "inactive" : "active";
  if (req.body.order !== void 0) patch.order = clampOrder(req.body.order);
  try {
    const updated = await db.updatePricing(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: "Pricing package not found." });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, "Unable to update pricing package.");
  }
}
async function deletePricing(req, res) {
  const deleted = await db.deletePricing(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: "Pricing package not found." });
    return;
  }
  res.json({ message: "Pricing package deleted." });
}
async function listBlogs(req, res) {
  const includeDrafts = req.query.all === "true" && await isVerifiedAdminRequest(req);
  if (includeDrafts) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listBlogsPaginated(includeDrafts, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === "string" ? req.query.search : "",
      status: typeof req.query.status === "string" ? req.query.status : ""
    });
    res.json(result);
    return;
  }
  const items = await db.listBlogs(includeDrafts);
  res.json(items);
}
async function getBlogBySlug(req, res) {
  const item = await db.findBlogBySlug(String(req.params.slug));
  if (!item || item.status !== "published" && !await isVerifiedAdminRequest(req)) {
    res.status(404).json({ message: "Blog article not found." });
    return;
  }
  res.json(item);
}
async function createBlog(req, res) {
  const title = sanitizeString(req.body.title, 180);
  const slug = slugify(sanitizeString(req.body.slug, 180) || title);
  const excerpt = sanitizeString(req.body.excerpt, 500);
  const content = sanitizeRichText(req.body.content, 4e4);
  const featuredImage = sanitizeString(req.body.featuredImage, 500);
  const author = sanitizeString(req.body.author, 80) || "Webz Editorial Team";
  const category = sanitizeString(req.body.category, 60) || "Digital Marketing";
  if (!title || !slug || !excerpt || !content) {
    res.status(400).json({ message: "Title, excerpt, and article content are required." });
    return;
  }
  if (!isSafeMediaOrLinkUrl(featuredImage)) {
    res.status(400).json({ message: "Invalid featured image URL." });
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
      status: req.body.status === "draft" ? "draft" : "published",
      publishedAt: parsedDate.iso || (/* @__PURE__ */ new Date()).toISOString(),
      seo: {
        metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
        metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
        keywords: sanitizeString(req.body.seo?.keywords, 300)
      }
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, "A blog article with this slug already exists.");
  }
}
async function updateBlog(req, res) {
  const patch = {};
  if (req.body.title !== void 0) patch.title = sanitizeString(req.body.title, 180);
  if (req.body.slug !== void 0) patch.slug = slugify(sanitizeString(req.body.slug, 180));
  if (req.body.excerpt !== void 0) patch.excerpt = sanitizeString(req.body.excerpt, 500);
  if (req.body.content !== void 0) patch.content = sanitizeRichText(req.body.content, 4e4);
  if (req.body.featuredImage !== void 0) {
    const img = sanitizeString(req.body.featuredImage, 500);
    if (!isSafeMediaOrLinkUrl(img)) {
      res.status(400).json({ message: "Invalid image URL." });
      return;
    }
    patch.featuredImage = img;
  }
  if (req.body.author !== void 0) patch.author = sanitizeString(req.body.author, 80);
  if (req.body.category !== void 0) patch.category = sanitizeString(req.body.category, 60);
  if (req.body.tags !== void 0) patch.tags = cleanArray(req.body.tags);
  if (req.body.status !== void 0) patch.status = req.body.status === "draft" ? "draft" : "published";
  if (req.body.publishedAt !== void 0) {
    const parsedDate = parseOptionalIsoDate(req.body.publishedAt);
    if (!parsedDate.ok) {
      res.status(400).json({ message: parsedDate.error });
      return;
    }
    if (parsedDate.iso) patch.publishedAt = parsedDate.iso;
  }
  if (req.body.seo !== void 0) {
    patch.seo = {
      metaTitle: sanitizeString(req.body.seo?.metaTitle, 140),
      metaDescription: sanitizeString(req.body.seo?.metaDescription, 300),
      keywords: sanitizeString(req.body.seo?.keywords, 300)
    };
  }
  try {
    const updated = await db.updateBlog(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: "Blog article not found." });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, "A blog article with this slug already exists.");
  }
}
async function deleteBlog(req, res) {
  const deleted = await db.deleteBlog(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: "Blog article not found." });
    return;
  }
  res.json({ message: "Blog article deleted." });
}
async function listPortfolio(req, res) {
  const includeInactive = req.query.all === "true" && await isVerifiedAdminRequest(req);
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listPortfolioPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === "string" ? req.query.search : "",
      status: typeof req.query.status === "string" ? req.query.status : ""
    });
    res.json(result);
    return;
  }
  const items = await db.listPortfolio(includeInactive);
  res.json(items);
}
async function getPortfolioBySlug(req, res) {
  const item = await db.findPortfolioBySlug(String(req.params.slug));
  if (!item || item.status !== "active" && !await isVerifiedAdminRequest(req)) {
    res.status(404).json({ message: "Portfolio project not found." });
    return;
  }
  res.json(item);
}
async function createPortfolio(req, res) {
  const title = sanitizeString(req.body.title, 150);
  const slug = slugify(sanitizeString(req.body.slug, 160) || title);
  const category = sanitizeString(req.body.category, 80);
  const clientName = sanitizeString(req.body.clientName, 120);
  const description = sanitizeRichText(req.body.description, 15e3);
  const outcomeMetric = sanitizeString(req.body.outcomeMetric, 120);
  const thumbnail = sanitizeString(req.body.thumbnail, 500);
  const projectUrl = sanitizeString(req.body.projectUrl, 500);
  if (!title || !slug || !category || !description) {
    res.status(400).json({ message: "Title, category, and description are required." });
    return;
  }
  if (!isSafeMediaOrLinkUrl(thumbnail) || !isSafeMediaOrLinkUrl(projectUrl)) {
    res.status(400).json({ message: "Invalid thumbnail or project URL." });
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
      status: req.body.status === "inactive" ? "inactive" : "active"
    });
    res.status(201).json(created);
  } catch (error) {
    sendMutationError(res, error, "A portfolio project with this slug already exists.");
  }
}
async function updatePortfolio(req, res) {
  const patch = {};
  if (req.body.title !== void 0) patch.title = sanitizeString(req.body.title, 150);
  if (req.body.slug !== void 0) patch.slug = slugify(sanitizeString(req.body.slug, 160));
  if (req.body.category !== void 0) patch.category = sanitizeString(req.body.category, 80);
  if (req.body.clientName !== void 0) patch.clientName = sanitizeString(req.body.clientName, 120);
  if (req.body.description !== void 0) patch.description = sanitizeRichText(req.body.description, 15e3);
  if (req.body.outcomeMetric !== void 0) patch.outcomeMetric = sanitizeString(req.body.outcomeMetric, 120);
  if (req.body.thumbnail !== void 0) {
    const thumb = sanitizeString(req.body.thumbnail, 500);
    if (!isSafeMediaOrLinkUrl(thumb)) {
      res.status(400).json({ message: "Invalid thumbnail URL." });
      return;
    }
    patch.thumbnail = thumb;
  }
  if (req.body.projectImages !== void 0) {
    patch.projectImages = cleanArray(req.body.projectImages).filter(isSafeMediaOrLinkUrl);
  }
  if (req.body.projectUrl !== void 0) {
    const url = sanitizeString(req.body.projectUrl, 500);
    if (!isSafeMediaOrLinkUrl(url)) {
      res.status(400).json({ message: "Invalid project URL." });
      return;
    }
    patch.projectUrl = url;
  }
  if (req.body.status !== void 0) patch.status = req.body.status === "inactive" ? "inactive" : "active";
  try {
    const updated = await db.updatePortfolio(String(req.params.id), patch);
    if (!updated) {
      res.status(404).json({ message: "Portfolio project not found." });
      return;
    }
    res.json(updated);
  } catch (error) {
    sendMutationError(res, error, "A portfolio project with this slug already exists.");
  }
}
async function deletePortfolio(req, res) {
  const deleted = await db.deletePortfolio(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: "Portfolio project not found." });
    return;
  }
  res.json({ message: "Portfolio project deleted." });
}
async function listTestimonials(req, res) {
  const includeInactive = req.query.all === "true" && await isVerifiedAdminRequest(req);
  if (includeInactive) {
    setNoStoreHeaders(res);
  } else {
    setPublicCacheHeaders(res);
  }
  if (wantsPagination(req)) {
    const result = await db.listTestimonialsPaginated(includeInactive, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === "string" ? req.query.search : "",
      status: typeof req.query.status === "string" ? req.query.status : ""
    });
    res.json(result);
    return;
  }
  const items = await db.listTestimonials(includeInactive);
  res.json(items);
}
async function createTestimonial(req, res) {
  const customerName = sanitizeString(req.body.customerName, 100);
  const role = sanitizeString(req.body.role, 80) || "Founder";
  const companyName = sanitizeString(req.body.companyName, 120);
  const profileImage = sanitizeString(req.body.profileImage, 500);
  const review = sanitizeString(req.body.review, 1500);
  const rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
  if (!customerName || !companyName || !review) {
    res.status(400).json({ message: "Customer name, company name, and review are required." });
    return;
  }
  if (!isSafeMediaOrLinkUrl(profileImage)) {
    res.status(400).json({ message: "Invalid profile image URL." });
    return;
  }
  const created = await db.createTestimonial({
    customerName,
    role,
    companyName,
    profileImage,
    review,
    rating,
    status: req.body.status === "inactive" ? "inactive" : "active"
  });
  res.status(201).json(created);
}
async function updateTestimonial(req, res) {
  const patch = {};
  if (req.body.customerName !== void 0) patch.customerName = sanitizeString(req.body.customerName, 100);
  if (req.body.role !== void 0) patch.role = sanitizeString(req.body.role, 80);
  if (req.body.companyName !== void 0) patch.companyName = sanitizeString(req.body.companyName, 120);
  if (req.body.profileImage !== void 0) {
    const img = sanitizeString(req.body.profileImage, 500);
    if (!isSafeMediaOrLinkUrl(img)) {
      res.status(400).json({ message: "Invalid profile image URL." });
      return;
    }
    patch.profileImage = img;
  }
  if (req.body.review !== void 0) patch.review = sanitizeString(req.body.review, 1500);
  if (req.body.rating !== void 0) patch.rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
  if (req.body.status !== void 0) patch.status = req.body.status === "inactive" ? "inactive" : "active";
  const updated = await db.updateTestimonial(String(req.params.id), patch);
  if (!updated) {
    res.status(404).json({ message: "Testimonial not found." });
    return;
  }
  res.json(updated);
}
async function deleteTestimonial(req, res) {
  const deleted = await db.deleteTestimonial(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: "Testimonial not found." });
    return;
  }
  res.json({ message: "Testimonial deleted." });
}
async function getSettings(_req, res) {
  setPublicCacheHeaders(res);
  const settings = await db.getSettings();
  res.json(settings);
}
async function updateSettings(req, res) {
  const patch = {};
  if (req.body.companyName !== void 0) patch.companyName = sanitizeString(req.body.companyName, 120);
  if (req.body.logo !== void 0) {
    const logo = sanitizeString(req.body.logo, 500);
    if (!isSafeMediaOrLinkUrl(logo)) {
      res.status(400).json({ message: "Invalid logo URL." });
      return;
    }
    patch.logo = logo;
  }
  if (req.body.phone !== void 0) patch.phone = sanitizeString(req.body.phone, 40);
  if (req.body.whatsappNumber !== void 0) patch.whatsappNumber = sanitizeString(req.body.whatsappNumber, 40);
  if (req.body.email !== void 0) {
    const email = sanitizeString(req.body.email, 140).toLowerCase();
    if (email && !isValidEmail(email)) {
      res.status(400).json({ message: "Invalid contact email address." });
      return;
    }
    patch.email = email;
  }
  if (req.body.address !== void 0) patch.address = sanitizeString(req.body.address, 300);
  if (req.body.mapsUrl !== void 0) {
    const mapsUrl = sanitizeString(req.body.mapsUrl, 600);
    if (!isSafeMediaOrLinkUrl(mapsUrl)) {
      res.status(400).json({ message: "Invalid Google Maps URL." });
      return;
    }
    patch.mapsUrl = mapsUrl;
  }
  if (req.body.footerDescription !== void 0) {
    patch.footerDescription = sanitizeString(req.body.footerDescription, 600);
  }
  if (req.body.socialLinks && typeof req.body.socialLinks === "object") {
    const sl = {};
    for (const key of ["facebook", "instagram", "youtube"]) {
      if (req.body.socialLinks[key] !== void 0) {
        const val = sanitizeString(req.body.socialLinks[key], 400);
        if (!isSafeMediaOrLinkUrl(val)) {
          res.status(400).json({ message: "Invalid social profile URL." });
          return;
        }
        sl[key] = val;
      }
    }
    if (Object.keys(sl).length > 0) patch.socialLinks = sl;
  }
  if (req.body.homepageContent && typeof req.body.homepageContent === "object") {
    const hc = req.body.homepageContent;
    const hp = {};
    if (hc.heroTitle !== void 0) hp.heroTitle = sanitizeString(hc.heroTitle, 200);
    if (hc.heroSubtitle !== void 0) hp.heroSubtitle = sanitizeString(hc.heroSubtitle, 600);
    if (hc.heroImage !== void 0) {
      const heroImage = sanitizeString(hc.heroImage, 500);
      if (!isSafeMediaOrLinkUrl(heroImage)) {
        res.status(400).json({ message: "Invalid hero image URL." });
        return;
      }
      hp.heroImage = heroImage;
    }
    if (hc.aboutHeading !== void 0) hp.aboutHeading = sanitizeString(hc.aboutHeading, 150);
    if (hc.aboutDescription !== void 0) hp.aboutDescription = sanitizeString(hc.aboutDescription, 1200);
    if (hc.aboutMission !== void 0) hp.aboutMission = sanitizeString(hc.aboutMission, 800);
    if (hc.aboutVision !== void 0) hp.aboutVision = sanitizeString(hc.aboutVision, 800);
    if (hc.aboutImage !== void 0) {
      const aboutImage = sanitizeString(hc.aboutImage, 500);
      if (!isSafeMediaOrLinkUrl(aboutImage)) {
        res.status(400).json({ message: "Invalid about image URL." });
        return;
      }
      hp.aboutImage = aboutImage;
    }
    if (hc.ctaHeading !== void 0) hp.ctaHeading = sanitizeString(hc.ctaHeading, 200);
    if (hc.ctaDescription !== void 0) hp.ctaDescription = sanitizeString(hc.ctaDescription, 500);
    if (Object.keys(hp).length > 0) patch.homepageContent = hp;
  }
  if (req.body.seoSettings && typeof req.body.seoSettings === "object") {
    const sc = req.body.seoSettings;
    const seo = {};
    if (sc.defaultTitle !== void 0) seo.defaultTitle = sanitizeString(sc.defaultTitle, 160);
    if (sc.defaultDescription !== void 0) seo.defaultDescription = sanitizeString(sc.defaultDescription, 320);
    if (sc.keywords !== void 0) seo.keywords = sanitizeString(sc.keywords, 500);
    if (sc.googleAnalyticsId !== void 0) {
      const gaId = sanitizeString(sc.googleAnalyticsId, 40);
      if (gaId && !/^G-[A-Z0-9]{4,20}$/i.test(gaId)) {
        res.status(400).json({ message: "Google Analytics ID must match format G-XXXXXXXXXX." });
        return;
      }
      seo.googleAnalyticsId = gaId;
    }
    if (sc.googleSearchConsoleTag !== void 0) {
      seo.googleSearchConsoleTag = sanitizeString(sc.googleSearchConsoleTag, 200);
    }
    if (Object.keys(seo).length > 0) patch.seoSettings = seo;
  }
  const updated = await db.updateSettings(patch);
  res.json(updated);
}
async function uploadImage(req, res) {
  if (!req.file) {
    res.status(400).json({ message: "No image file provided." });
    return;
  }
  try {
    const result = await storeUploadedImage(req.file);
    res.status(201).json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    const isSafeValidationMessage = /^(Image size must be|Unsupported file extension|Unsupported or invalid image format|Persistent media storage is not configured|Invalid destination path)/i.test(
      msg
    );
    if (!isSafeValidationMessage) {
      console.error("[Upload Error]:", error instanceof Error ? error.name : "UploadError");
    }
    res.status(400).json({ message: isSafeValidationMessage ? msg : "Image upload failed. Please try again." });
  }
}

// server/controllers/enquiryController.ts
import crypto7 from "crypto";

// server/services/captchaService.ts
import crypto6 from "crypto";
import mongoose6 from "mongoose";
var CAPTCHA_TTL_MS = 10 * 60 * 1e3;
var MAX_CAPTCHA_ATTEMPTS = 5;
var MAX_MEMORY_CHALLENGES = 5e3;
var memoryChallenges = /* @__PURE__ */ new Map();
function isMongoReady() {
  return mongoose6.connection.readyState === 1;
}
function hashAnswer(challengeId, nonce, answer) {
  return crypto6.createHmac("sha256", env.captchaSecret).update(`${challengeId}:${nonce}:${answer}`).digest("hex");
}
function pruneMemoryChallenges(now2) {
  for (const [id, entry] of memoryChallenges.entries()) {
    if (now2 > entry.expiresAt) {
      memoryChallenges.delete(id);
    }
  }
  while (memoryChallenges.size >= MAX_MEMORY_CHALLENGES) {
    const oldestKey = memoryChallenges.keys().next().value;
    if (!oldestKey) break;
    memoryChallenges.delete(oldestKey);
  }
}
async function createCaptchaChallenge() {
  const a = crypto6.randomInt(2, 15);
  const b = crypto6.randomInt(1, 12);
  const answer = String(a + b);
  const challengeId = crypto6.randomUUID();
  const nonce = crypto6.randomBytes(16).toString("hex");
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
        expiresAt: expiresAtDate
      });
      savedToMongo = true;
    } catch (err) {
      console.warn(
        "[CAPTCHA] MongoDB unavailable, using in-memory challenge store:",
        err?.name || "StorageError"
      );
    }
  }
  if (!savedToMongo) {
    pruneMemoryChallenges(Date.now());
    memoryChallenges.set(challengeId, {
      answerHash,
      nonce,
      attempts: 0,
      expiresAt: expiresAtDate.getTime()
    });
  }
  return {
    question: `What is ${a} + ${b}?`,
    token: challengeId
  };
}
async function verifyCaptchaToken(challengeId, userAnswer) {
  if (!challengeId || !userAnswer || typeof challengeId !== "string" || typeof userAnswer !== "string") {
    return false;
  }
  const cleanId = challengeId.trim();
  const cleanAnswer = userAnswer.trim();
  if (!/^[0-9a-f-]{36}$/i.test(cleanId) || !/^\d{1,3}$/.test(cleanAnswer)) {
    return false;
  }
  const now2 = /* @__PURE__ */ new Date();
  if (env.mongodbUri && !isMongoReady()) {
    await ensureDatabaseConnected();
  }
  if (isMongoReady()) {
    try {
      const doc = await CaptchaChallengeModel.findOneAndUpdate(
        {
          challengeId: cleanId,
          expiresAt: { $gt: now2 },
          attempts: { $lt: MAX_CAPTCHA_ATTEMPTS }
        },
        { $inc: { attempts: 1 } },
        { new: true }
      ).lean();
      if (doc) {
        const expectedBuf2 = Buffer.from(doc.answerHash, "hex");
        const providedBuf2 = Buffer.from(hashAnswer(cleanId, doc.nonce, cleanAnswer), "hex");
        const matches2 = expectedBuf2.length === providedBuf2.length && crypto6.timingSafeEqual(expectedBuf2, providedBuf2);
        if (!matches2) {
          if (doc.attempts >= MAX_CAPTCHA_ATTEMPTS) {
            await CaptchaChallengeModel.deleteOne({ challengeId: cleanId }).catch(() => {
            });
          }
          return false;
        }
        const consumed = await CaptchaChallengeModel.findOneAndDelete({
          challengeId: cleanId,
          expiresAt: { $gt: now2 }
        });
        return Boolean(consumed);
      }
      if (!memoryChallenges.has(cleanId)) {
        return false;
      }
    } catch (err) {
      console.warn(
        "[CAPTCHA] MongoDB verify unavailable, checking in-memory store:",
        err?.name || "StorageError"
      );
    }
  }
  const entry = memoryChallenges.get(cleanId);
  if (!entry || Date.now() > entry.expiresAt || entry.attempts >= MAX_CAPTCHA_ATTEMPTS) {
    memoryChallenges.delete(cleanId);
    return false;
  }
  entry.attempts += 1;
  const expectedBuf = Buffer.from(entry.answerHash, "hex");
  const providedBuf = Buffer.from(hashAnswer(cleanId, entry.nonce, cleanAnswer), "hex");
  const matches = expectedBuf.length === providedBuf.length && crypto6.timingSafeEqual(expectedBuf, providedBuf);
  if (!matches) {
    if (entry.attempts >= MAX_CAPTCHA_ATTEMPTS) {
      memoryChallenges.delete(cleanId);
    }
    return false;
  }
  memoryChallenges.delete(cleanId);
  return true;
}

// server/controllers/enquiryController.ts
var VALID_STATUSES = ["New", "Contacted", "In Progress", "Converted", "Rejected"];
async function getCaptcha(_req, res) {
  setNoStoreHeaders(res);
  const challenge = await createCaptchaChallenge();
  res.json(challenge);
}
async function submitEnquiry(req, res) {
  if (typeof req.body.website === "string" && req.body.website.trim().length > 0) {
    res.status(400).json({ message: "Submission rejected." });
    return;
  }
  const captchaToken = typeof req.body.captchaToken === "string" ? req.body.captchaToken : "";
  const captchaAnswer = typeof req.body.captchaAnswer === "string" ? req.body.captchaAnswer : "";
  const captchaValid = await verifyCaptchaToken(captchaToken, captchaAnswer);
  if (!captchaValid) {
    res.status(400).json({ message: "Verification check failed or expired. Please solve the math question again." });
    return;
  }
  const name = sanitizeString(req.body.name, 100);
  const email = sanitizeString(req.body.email, 140).toLowerCase();
  const phone = sanitizeString(req.body.phone, 30);
  const company = sanitizeString(req.body.company, 120);
  const service = sanitizeString(req.body.service, 140);
  const budget = sanitizeString(req.body.budget, 80) || "Not specified";
  const message = sanitizeString(req.body.message, 3e3);
  if (name.length < 2) {
    res.status(400).json({ message: "Please enter your full name." });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }
  if (!isValidPhone(phone)) {
    res.status(400).json({ message: "Please enter a valid 10\u201315 digit phone number." });
    return;
  }
  if (!service) {
    res.status(400).json({ message: "Please select the service you are interested in." });
    return;
  }
  if (message.length < 10) {
    res.status(400).json({ message: "Please provide a brief description of your project (at least 10 characters)." });
    return;
  }
  const year = (/* @__PURE__ */ new Date()).getFullYear();
  const makeCode = () => `ENQ-${year}-${crypto7.randomBytes(4).toString("hex").toUpperCase()}`;
  let created;
  try {
    created = await db.createEnquiry({
      enquiryCode: makeCode(),
      name,
      email,
      phone,
      company,
      service,
      budget,
      message,
      status: "New",
      adminNotes: "",
      emailDispatched: false
    });
  } catch (err) {
    if (err?.code === 11e3) {
      created = await db.createEnquiry({
        enquiryCode: makeCode(),
        name,
        email,
        phone,
        company,
        service,
        budget,
        message,
        status: "New",
        adminNotes: "",
        emailDispatched: false
      });
    } else {
      throw err;
    }
  }
  const settings = await db.getSettings();
  const emailResult = await sendEnquiryEmails(created, settings.email, settings.companyName);
  if (emailResult.sent) {
    await db.updateEnquiry(created.id, { emailDispatched: true }).catch(() => {
    });
    created.emailDispatched = true;
  }
  res.status(201).json({
    message: "Thank you. Your enquiry has been received and our team will contact you shortly.",
    enquiry: {
      id: created.id,
      enquiryCode: created.enquiryCode,
      emailDispatched: created.emailDispatched
    }
  });
}
async function listEnquiries(req, res) {
  const wantsPagination2 = req.query.page !== void 0 || req.query.limit !== void 0 || req.query.paginated === "true";
  if (wantsPagination2) {
    const result = await db.listEnquiriesPaginated({
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === "string" ? req.query.search : "",
      status: typeof req.query.status === "string" ? req.query.status : ""
    });
    res.json(result);
    return;
  }
  const enquiries = await db.listEnquiries();
  res.json(enquiries);
}
async function getEnquiryById(req, res) {
  const item = await db.findEnquiryById(String(req.params.id));
  if (!item) {
    res.status(404).json({ message: "Enquiry not found." });
    return;
  }
  res.json(item);
}
async function updateEnquiry(req, res) {
  const status = req.body.status;
  if (status && !VALID_STATUSES.includes(status)) {
    res.status(400).json({ message: "Invalid enquiry status." });
    return;
  }
  const patch = {};
  if (status) patch.status = status;
  if (typeof req.body.adminNotes === "string") {
    patch.adminNotes = sanitizeString(req.body.adminNotes, 3e3);
  }
  const updated = await db.updateEnquiry(String(req.params.id), patch);
  if (!updated) {
    res.status(404).json({ message: "Enquiry not found." });
    return;
  }
  res.json(updated);
}
async function replyToEnquiry(req, res) {
  const enquiry = await db.findEnquiryById(String(req.params.id));
  if (!enquiry) {
    res.status(404).json({ message: "Enquiry not found." });
    return;
  }
  const subject = sanitizeHeaderValue(req.body.subject, 160) || sanitizeHeaderValue(`Re: ${enquiry.service} (${enquiry.enquiryCode})`, 160);
  const message = sanitizeString(req.body.message, 4e3);
  if (message.length < 5) {
    res.status(400).json({ message: "Please write a reply message before sending." });
    return;
  }
  const settings = await db.getSettings();
  const result = await sendEnquiryReplyEmail({
    to: enquiry.email,
    customerName: enquiry.name,
    enquiryCode: enquiry.enquiryCode,
    subject,
    message,
    companyName: settings.companyName,
    agencyEmail: settings.email
  });
  if (!result.sent) {
    if (result.reason === "email_not_configured") {
      res.status(400).json({
        message: "Email provider is not configured yet. Set RESEND_API_KEY or EMAIL_HOST/EMAIL_USER/EMAIL_PASSWORD in your environment variables."
      });
      return;
    }
    res.status(502).json({
      message: "Failed to send reply email through the configured provider. Please verify email credentials and sender domain."
    });
    return;
  }
  const stamp = (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN");
  const noteAddition = `[Email Sent ${stamp}] ${subject}: ${message}`;
  const updatedNotes = enquiry.adminNotes ? `${enquiry.adminNotes}

${noteAddition}` : noteAddition;
  const updated = await db.updateEnquiry(enquiry.id, {
    status: enquiry.status === "New" ? "Contacted" : enquiry.status,
    adminNotes: updatedNotes.slice(0, 3e3),
    emailDispatched: true
  });
  res.json({
    sent: true,
    message: `Reply sent to ${enquiry.email}.`,
    enquiry: updated
  });
}
async function getEmailStatus(_req, res) {
  res.json(getEmailProviderStatus());
}
async function dispatchTestEmail(req, res) {
  const to = sanitizeString(req.body.to, 140).toLowerCase();
  if (!isValidEmail(to)) {
    res.status(400).json({ message: "Please enter a valid recipient email address." });
    return;
  }
  const settings = await db.getSettings();
  const result = await sendTestEmail(to, settings.companyName);
  if (!result.sent) {
    if (result.reason === "email_not_configured") {
      res.status(400).json({
        message: "Email delivery is not configured yet. Add RESEND_API_KEY or SMTP settings in your environment variables."
      });
      return;
    }
    res.status(502).json({
      message: "Email delivery failed through the configured provider. Please verify API keys, SMTP credentials, and sender domain."
    });
    return;
  }
  res.json({ sent: true, message: `Verification email dispatched to ${to}.` });
}
async function deleteEnquiry(req, res) {
  const deleted = await db.deleteEnquiry(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: "Enquiry not found." });
    return;
  }
  res.json({ message: "Enquiry deleted." });
}

// server/routes/apiRoutes.ts
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});
function createApiRouter(_initialDbMode) {
  const router = Router();
  router.use(publicApiLimiter);
  router.get("/health", (_req, res) => {
    setNoStoreHeaders(res);
    const dbHealth = getDatabaseHealthStatus();
    res.json({
      status: "ok",
      database: dbHealth.database,
      connected: dbHealth.connected,
      state: dbHealth.state,
      reason: dbHealth.reason,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  router.get("/auth/status", asyncHandler(getAuthStatus));
  router.post("/auth/activate-cloud-admin", authLimiter, asyncHandler(activateCloudAdmin));
  router.post("/auth/login", authLimiter, asyncHandler(loginAdmin));
  router.post("/auth/logout", asyncHandler(logoutAdmin));
  router.post("/auth/forgot-password", forgotPasswordLimiter, asyncHandler(forgotPassword));
  router.post("/auth/reset-password", authLimiter, asyncHandler(resetPassword));
  router.get("/auth/me", requireAdminAuth, asyncHandler(getCurrentAdmin));
  router.put("/auth/profile", requireAdminAuth, asyncHandler(updateAdminProfile));
  router.put("/auth/change-password", requireAdminAuth, authLimiter, asyncHandler(changeAdminPassword));
  router.get("/dashboard/stats", requireAdminAuth, asyncHandler(getDashboardStats));
  router.get("/services", asyncHandler(listServices));
  router.get("/services/:slug", asyncHandler(getServiceBySlug));
  router.post("/services", requireAdminAuth, asyncHandler(createService));
  router.put("/services/:id", requireAdminAuth, asyncHandler(updateService));
  router.delete("/services/:id", requireAdminAuth, asyncHandler(deleteService));
  router.get("/pricing", asyncHandler(listPricing));
  router.post("/pricing", requireAdminAuth, asyncHandler(createPricing));
  router.put("/pricing/:id", requireAdminAuth, asyncHandler(updatePricing));
  router.delete("/pricing/:id", requireAdminAuth, asyncHandler(deletePricing));
  router.get("/enquiries/captcha", captchaLimiter, asyncHandler(getCaptcha));
  router.post("/enquiries", enquiryLimiter, asyncHandler(submitEnquiry));
  router.get("/enquiries", requireAdminAuth, asyncHandler(listEnquiries));
  router.get("/enquiries/:id", requireAdminAuth, asyncHandler(getEnquiryById));
  router.put("/enquiries/:id", requireAdminAuth, asyncHandler(updateEnquiry));
  router.post("/enquiries/:id/reply", requireAdminAuth, asyncHandler(replyToEnquiry));
  router.delete("/enquiries/:id", requireAdminAuth, asyncHandler(deleteEnquiry));
  router.get("/email/status", requireAdminAuth, asyncHandler(getEmailStatus));
  router.post("/email/test", requireAdminAuth, asyncHandler(dispatchTestEmail));
  router.get("/blogs", asyncHandler(listBlogs));
  router.get("/blogs/:slug", asyncHandler(getBlogBySlug));
  router.post("/blogs", requireAdminAuth, asyncHandler(createBlog));
  router.put("/blogs/:id", requireAdminAuth, asyncHandler(updateBlog));
  router.delete("/blogs/:id", requireAdminAuth, asyncHandler(deleteBlog));
  router.get("/portfolio", asyncHandler(listPortfolio));
  router.get("/portfolio/:slug", asyncHandler(getPortfolioBySlug));
  router.post("/portfolio", requireAdminAuth, asyncHandler(createPortfolio));
  router.put("/portfolio/:id", requireAdminAuth, asyncHandler(updatePortfolio));
  router.delete("/portfolio/:id", requireAdminAuth, asyncHandler(deletePortfolio));
  router.get("/testimonials", asyncHandler(listTestimonials));
  router.post("/testimonials", requireAdminAuth, asyncHandler(createTestimonial));
  router.put("/testimonials/:id", requireAdminAuth, asyncHandler(updateTestimonial));
  router.delete("/testimonials/:id", requireAdminAuth, asyncHandler(deleteTestimonial));
  router.get("/settings", asyncHandler(getSettings));
  router.put("/settings", requireAdminAuth, asyncHandler(updateSettings));
  router.post("/upload", requireAdminAuth, uploadLimiter, upload.single("image"), asyncHandler(uploadImage));
  router.use((_req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
  });
  return router;
}

// server/services/seoRenderer.ts
import fs3 from "fs";
import path3 from "path";
import { fileURLToPath } from "url";
var cachedShellHtml = null;
var __moduleDir = path3.dirname(fileURLToPath(import.meta.url));
function resolveBaseUrl(req) {
  const canonical = getCanonicalBaseUrl();
  if (isProductionEnvironment()) {
    const forwardedHost = String(req.headers["x-forwarded-host"] || "").split(",")[0].trim();
    const requestHost = forwardedHost || String(req.get("host") || "").trim();
    if (requestHost && isHostAllowed(requestHost)) {
      return `https://${requestHost}`;
    }
    return canonical || "https://webzmedia.co.in";
  }
  const forwardedProto = req.headers["x-forwarded-proto"];
  const proto = Array.isArray(forwardedProto) ? forwardedProto[0] : typeof forwardedProto === "string" ? forwardedProto.split(",")[0].trim() : req.protocol || "http";
  const safeProto = proto === "https" ? "https" : "http";
  const host = String(req.get("host") || "").trim();
  if (host && /^[a-z0-9.\-:]+$/i.test(host)) {
    return `${safeProto}://${host}`;
  }
  return canonical || `http://localhost:${env.port}`;
}
function readBuiltHtmlShell() {
  if (isProductionEnvironment() && cachedShellHtml) {
    return cachedShellHtml;
  }
  const candidates = [
    path3.resolve(process.cwd(), "api", "_index.html"),
    path3.resolve(process.cwd(), "dist", "index.html"),
    path3.resolve(__moduleDir, "..", "..", "api", "_index.html"),
    path3.resolve(__moduleDir, "..", "..", "dist", "index.html"),
    path3.resolve(process.cwd(), "index.html")
  ];
  for (const filePath of candidates) {
    if (fs3.existsSync(filePath)) {
      const content = fs3.readFileSync(filePath, "utf-8");
      if (isProductionEnvironment()) {
        cachedShellHtml = content;
      }
      return content;
    }
  }
  return null;
}
function safeJsonLd(payload) {
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}
function normalizeRoutePath(req) {
  const queryPath = typeof req.query.__path === "string" ? req.query.__path : "";
  const raw = queryPath || req.path || "/";
  const clean = raw.startsWith("/") ? raw : `/${raw}`;
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean;
}
function safeDecodeSlug(rawSlug) {
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return null;
  }
}
var STATIC_ROUTE_META = {
  "/": {
    title: "Webz Media Solution \u2014 Digital Marketing & Web Agency",
    description: "Webz Media Solution delivers SEO, Meta & WhatsApp marketing, custom website design, and business email services in Kolkata."
  },
  "/about": {
    title: "About Us \u2014 Webz Media Solution | Kolkata Digital Agency",
    description: "Learn about Webz Media Solution in Baguiati, Kolkata\u2014our web engineering, SEO, Meta & WhatsApp automation, and creative team."
  },
  "/services": {
    title: "Digital Marketing, Meta, Email & Creative Services | Webz Media Solution",
    description: "Explore 16+ services: custom website design, e-commerce, SEO, Meta Click-to-WhatsApp funnels, WhatsApp Business API, and email marketing."
  },
  "/pricing": {
    title: "Pricing & Packages | Webz Media Solution",
    description: "Compare flexible digital marketing, website development, SEO, Meta & WhatsApp, and business email automation packages."
  },
  "/portfolio": {
    title: "Portfolio & Client Case Studies | Webz Media Solution",
    description: "Explore client websites, e-commerce storefronts, local SEO campaigns, and paid acquisition results delivered by Webz Media Solution."
  },
  "/blog": {
    title: "Digital Marketing & Web Strategy Blog | Webz Media Solution",
    description: "Practical guides on local SEO, Google Ads conversion rates, Meta & WhatsApp funnels, email deliverability, and web engineering."
  },
  "/contact": {
    title: "Contact Us \u2014 Baguiati, Kolkata Studio | Webz Media Solution",
    description: "Contact Webz Media Solution at CD-279, Narayantala East, Baguiati, Kolkata. Call +91 9330187707 or send an online enquiry."
  },
  "/enquiry": {
    title: "Request a Free Quote & Consultation | Webz Media Solution",
    description: "Book a free digital consultation for website development, SEO, Meta & WhatsApp marketing, or business email automation."
  },
  "/privacy-policy": {
    title: "Privacy Policy | Webz Media Solution",
    description: "How Webz Media Solution collects, protects, and processes client enquiry data."
  },
  "/terms-and-conditions": {
    title: "Terms & Conditions | Webz Media Solution",
    description: "Service terms, project scope, and payment conditions for Webz Media Solution engagements."
  },
  "/refund-policy": {
    title: "Refund & Cancellation Policy | Webz Media Solution",
    description: "Milestone billing, cancellation, and refund terms for Webz Media Solution services."
  }
};
async function renderRobotsTxt(req) {
  const baseUrl = resolveBaseUrl(req);
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    `Sitemap: ${baseUrl}/sitemap.xml`
  ].join("\n");
}
async function renderSitemapXml(req) {
  const baseUrl = resolveBaseUrl(req);
  const [services, blogs, portfolio] = await Promise.all([
    db.listServices(false),
    db.listBlogs(false),
    db.listPortfolio(false)
  ]);
  const staticPaths = [
    { path: "/", priority: "1.0", changefreq: "weekly" },
    { path: "/services", priority: "0.9", changefreq: "weekly" },
    { path: "/pricing", priority: "0.9", changefreq: "weekly" },
    { path: "/portfolio", priority: "0.8", changefreq: "weekly" },
    { path: "/blog", priority: "0.8", changefreq: "weekly" },
    { path: "/about", priority: "0.7", changefreq: "monthly" },
    { path: "/contact", priority: "0.8", changefreq: "monthly" },
    { path: "/enquiry", priority: "0.8", changefreq: "monthly" },
    { path: "/privacy-policy", priority: "0.3", changefreq: "yearly" },
    { path: "/terms-and-conditions", priority: "0.3", changefreq: "yearly" },
    { path: "/refund-policy", priority: "0.3", changefreq: "yearly" }
  ];
  const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  const entries = [
    ...staticPaths.map((item) => ({
      loc: `${baseUrl}${item.path}`,
      lastmod: today,
      changefreq: item.changefreq,
      priority: item.priority
    })),
    ...services.map((s) => ({
      loc: `${baseUrl}/services/${encodeURIComponent(s.slug)}`,
      lastmod: new Date(s.updatedAt).toISOString().split("T")[0],
      changefreq: "monthly",
      priority: "0.8"
    })),
    ...blogs.map((b) => ({
      loc: `${baseUrl}/blog/${encodeURIComponent(b.slug)}`,
      lastmod: new Date(b.updatedAt).toISOString().split("T")[0],
      changefreq: "monthly",
      priority: "0.7"
    })),
    ...portfolio.map((p) => ({
      loc: `${baseUrl}/portfolio/${encodeURIComponent(p.slug)}`,
      lastmod: new Date(p.updatedAt).toISOString().split("T")[0],
      changefreq: "monthly",
      priority: "0.7"
    }))
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  ).join("\n")}
</urlset>`;
}
async function renderSeoHtml(req, templateHtml) {
  const shell = templateHtml || readBuiltHtmlShell();
  if (!shell) {
    return {
      statusCode: 500,
      html: "<!doctype html><html><body>Webz Media Solution build output not found.</body></html>",
      isNoIndex: true
    };
  }
  const baseUrl = resolveBaseUrl(req);
  const routePath = normalizeRoutePath(req);
  const isAdminRoute = routePath === "/admin" || routePath.startsWith("/admin/");
  const [settings, activeServices, publishedBlogs] = await Promise.all([
    db.getSettings(),
    db.listServices(false),
    db.listBlogs(false)
  ]);
  let statusCode = 200;
  let pageTitle = settings.seoSettings.defaultTitle || `${settings.companyName} \u2014 Digital Marketing & Web Agency`;
  let pageDescription = settings.seoSettings.defaultDescription || "Webz Media Solution delivers SEO, Meta & WhatsApp marketing, custom website design, and business email services in Kolkata.";
  let pageKeywords = settings.seoSettings.keywords || "";
  let ogType = "website";
  let ogImagePath = settings.homepageContent.heroImage || "/src/assets/images/hero_agency_workspace_1796722607358.webp";
  let pageHeading = settings.homepageContent.heroTitle || settings.companyName;
  let pageSummary = settings.homepageContent.heroSubtitle || pageDescription;
  const pageSchemas = [];
  if (isAdminRoute) {
    pageTitle = `Admin Sign In | ${settings.companyName}`;
    pageDescription = "Administrator portal for Webz Media Solution.";
    pageHeading = "Admin Portal";
  } else if (STATIC_ROUTE_META[routePath]) {
    if (routePath !== "/") {
      pageTitle = STATIC_ROUTE_META[routePath].title;
      pageDescription = STATIC_ROUTE_META[routePath].description;
      pageHeading = STATIC_ROUTE_META[routePath].title.split("|")[0].trim();
      pageSummary = STATIC_ROUTE_META[routePath].description;
    } else if (settings.seoSettings.defaultTitle) {
      pageTitle = settings.seoSettings.defaultTitle;
      pageDescription = settings.seoSettings.defaultDescription;
    }
  } else if (routePath.startsWith("/services/")) {
    const slug = safeDecodeSlug(routePath.replace("/services/", ""));
    const srv = slug ? await db.findServiceBySlug(slug) : null;
    if (srv && srv.status === "active") {
      pageTitle = srv.seo?.metaTitle || `${srv.title} | ${settings.companyName}`;
      pageDescription = srv.seo?.metaDescription || srv.shortDescription;
      pageKeywords = srv.seo?.keywords || pageKeywords;
      if (srv.image) ogImagePath = srv.image;
      pageHeading = srv.title;
      pageSummary = srv.description;
      pageSchemas.push({
        "@context": "https://schema.org",
        "@type": "Service",
        name: srv.title,
        description: srv.shortDescription,
        provider: {
          "@type": "ProfessionalService",
          name: settings.companyName,
          url: baseUrl
        },
        areaServed: "India"
      });
    } else {
      statusCode = 404;
      pageTitle = `Service Not Found | ${settings.companyName}`;
      pageDescription = "The requested service could not be found.";
      pageHeading = "Service Not Found";
      pageSummary = "The requested service could not be found.";
    }
  } else if (routePath.startsWith("/blog/")) {
    const slug = safeDecodeSlug(routePath.replace("/blog/", ""));
    const post = slug ? await db.findBlogBySlug(slug) : null;
    if (post && post.status === "published") {
      ogType = "article";
      pageTitle = post.seo?.metaTitle || `${post.title} | ${settings.companyName}`;
      pageDescription = post.seo?.metaDescription || post.excerpt;
      pageKeywords = post.seo?.keywords || post.tags.join(", ");
      if (post.featuredImage) ogImagePath = post.featuredImage;
      pageHeading = post.title;
      pageSummary = `${post.excerpt} \u2014 ${post.content.slice(0, 600)}`;
      pageSchemas.push({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        author: { "@type": "Person", name: post.author },
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        publisher: { "@type": "Organization", name: settings.companyName }
      });
    } else {
      statusCode = 404;
      pageTitle = `Article Not Found | ${settings.companyName}`;
      pageDescription = "The requested article could not be found.";
      pageHeading = "Article Not Found";
      pageSummary = "The requested article could not be found.";
    }
  } else if (routePath.startsWith("/portfolio/")) {
    const slug = safeDecodeSlug(routePath.replace("/portfolio/", ""));
    const project = slug ? await db.findPortfolioBySlug(slug) : null;
    if (project && project.status === "active") {
      pageTitle = `${project.title} \u2014 Case Study | ${settings.companyName}`;
      pageDescription = project.description.slice(0, 160);
      if (project.thumbnail) ogImagePath = project.thumbnail;
      pageHeading = project.title;
      pageSummary = project.description;
      pageSchemas.push({
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.title,
        description: project.description,
        creator: { "@type": "Organization", name: settings.companyName }
      });
    } else {
      statusCode = 404;
      pageTitle = `Project Not Found | ${settings.companyName}`;
      pageDescription = "The requested project could not be found.";
      pageHeading = "Project Not Found";
      pageSummary = "The requested project could not be found.";
    }
  } else {
    statusCode = 404;
    pageTitle = `Page Not Found | ${settings.companyName}`;
    pageDescription = "The requested page could not be found.";
    pageHeading = "Page Not Found";
    pageSummary = "The requested page could not be found.";
  }
  const canonicalUrl = `${baseUrl}${routePath}`;
  const fullOgImage = ogImagePath.startsWith("http") ? ogImagePath : `${baseUrl}${ogImagePath.startsWith("/") ? ogImagePath : `/${ogImagePath}`}`;
  const googleVerification = settings.seoSettings.googleSearchConsoleTag?.trim() || env.googleSiteVerification || "";
  const robotsContent = isAdminRoute || statusCode === 404 ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1";
  const baseSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: settings.companyName,
      url: baseUrl,
      telephone: settings.phone,
      email: settings.email,
      description: pageDescription,
      address: {
        "@type": "PostalAddress",
        streetAddress: "CD-279, Narayantala East, Baguiati",
        addressLocality: "Kolkata",
        addressRegion: "West Bengal",
        postalCode: "700059",
        addressCountry: "IN"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: settings.companyName,
      url: baseUrl
    },
    ...pageSchemas
  ];
  const extraHeadTags = [
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    pageKeywords ? `<meta name="keywords" content="${escapeHtml(pageKeywords)}" />` : "",
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(fullOgImage)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(fullOgImage)}" />`,
    googleVerification ? `<meta name="google-site-verification" content="${escapeHtml(googleVerification)}" />` : "",
    `<script id="webz-jsonld-ssr" type="application/ld+json">${safeJsonLd(baseSchemas)}</script>`
  ].filter(Boolean).join("\n    ");
  const crawlerBody = isAdminRoute ? '<main style="padding:2rem;font-family:sans-serif"><h1>Admin Sign In</h1></main>' : `<main style="max-width:72rem;margin:0 auto;padding:2rem;font-family:sans-serif;color:#143B28">
      <header>
        <a href="/">${escapeHtml(settings.companyName)}</a>
        <nav aria-label="Primary">
          <a href="/about">About Us</a> |
          <a href="/services">Services</a> |
          <a href="/pricing">Pricing</a> |
          <a href="/portfolio">Portfolio</a> |
          <a href="/blog">Blog</a> |
          <a href="/contact">Contact Us</a> |
          <a href="/enquiry">Enquire Now</a>
        </nav>
      </header>
      <section>
        <h1>${escapeHtml(pageHeading)}</h1>
        <p>${escapeHtml(pageSummary)}</p>
      </section>
      <section>
        <h2>Our Digital Services</h2>
        <ul>
          ${activeServices.map(
    (s) => `<li><a href="/services/${escapeHtml(s.slug)}">${escapeHtml(s.title)}</a> \u2014 ${escapeHtml(s.shortDescription)}</li>`
  ).join("\n          ")}
        </ul>
      </section>
      ${publishedBlogs.length > 0 ? `<section>
        <h2>Latest Insights</h2>
        <ul>
          ${publishedBlogs.slice(0, 6).map((b) => `<li><a href="/blog/${escapeHtml(b.slug)}">${escapeHtml(b.title)}</a></li>`).join("\n          ")}
        </ul>
      </section>` : ""}
      <footer>
        <p>${escapeHtml(settings.address)} \xB7 ${escapeHtml(settings.phone)} \xB7 ${escapeHtml(settings.email)}</p>
      </footer>
    </main>`;
  let html = shell;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${robotsContent}" />`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(pageDescription)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(pageDescription)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(pageDescription)}" />`
  );
  html = html.replace("<!--WEBZ_SEO_HEAD-->", extraHeadTags);
  html = html.replace("<!--WEBZ_SEO_BODY-->", crawlerBody);
  return {
    statusCode,
    html,
    isNoIndex: isAdminRoute || statusCode === 404
  };
}

// server/app.ts
async function createApp() {
  const { mode: dbMode } = await connectDatabase();
  const app = express();
  app.set("trust proxy", 1);
  const imgOrigins = [
    "'self'",
    "data:",
    "blob:",
    "https://res.cloudinary.com",
    "https://*.google-analytics.com",
    "https://*.googletagmanager.com"
  ];
  const connectOrigins = [
    "'self'",
    "https://www.google-analytics.com",
    "https://region1.google-analytics.com",
    "https://www.googletagmanager.com",
    ...env.allowedOrigins
  ];
  app.use(
    helmet({
      contentSecurityPolicy: isProductionEnvironment() ? {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "https://www.googletagmanager.com"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: imgOrigins,
          connectSrc: connectOrigins,
          frameSrc: ["'none'"],
          frameAncestors: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"]
        }
      } : false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (isOriginAllowed(origin)) {
          callback(null, true);
          return;
        }
        if (!isProductionEnvironment() && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true
    })
  );
  app.use((req, _res, next) => {
    const reqAny = req;
    if (req.body && typeof req.body === "object" && !reqAny._body) {
      reqAny._body = true;
    }
    next();
  });
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(sanitizeBodyMiddleware);
  if (!fs4.existsSync(UPLOADS_DIR)) {
    fs4.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use(
    ["/uploads", "/api/uploads"],
    (req, res, next) => {
      const rawUrl = String(req.originalUrl || req.url || "");
      if (rawUrl.includes("..") || rawUrl.includes("\\") || /%2e/i.test(rawUrl) || /%5c/i.test(rawUrl)) {
        res.status(400).json({ message: "Invalid file path." });
        return;
      }
      next();
    },
    express.static(UPLOADS_DIR, {
      dotfiles: "deny",
      index: false,
      maxAge: "1d",
      setHeaders: (res, filePath) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
        res.setHeader("Cache-Control", "public, max-age=86400");
        if (!/\.(jpg|jpeg|png|webp)$/i.test(filePath)) {
          res.setHeader("Content-Disposition", "attachment");
        }
      }
    }),
    (_req, res) => {
      res.status(404).json({ message: "File not found." });
    }
  );
  app.get(["/robots.txt", "/api/robots.txt"], async (req, res) => {
    const content = await renderRobotsTxt(req);
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.type("text/plain").send(content);
  });
  app.get(["/sitemap.xml", "/api/sitemap.xml"], async (req, res) => {
    const xml = await renderSitemapXml(req);
    res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
    res.type("application/xml").send(xml);
  });
  app.get("/api/ssr", async (req, res) => {
    const { statusCode, html, isNoIndex } = await renderSeoHtml(req);
    if (isNoIndex) {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
    } else {
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    }
    res.status(statusCode).type("text/html").send(html);
  });
  app.use("/api", (_req, res, next) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
  }, createApiRouter(dbMode));
  return { app, dbMode };
}
function attachErrorHandler(app) {
  app.use(
    (err, _req, res, _next) => {
      if (err instanceof URIError || err.name === "URIError") {
        res.status(400).json({ message: "Invalid URL encoding." });
        return;
      }
      if (err.code === 11e3) {
        res.status(409).json({ message: "A record with this unique value already exists." });
        return;
      }
      if (err.name === "ValidationError" || err.name === "CastError") {
        res.status(400).json({ message: "Invalid request data provided." });
        return;
      }
      const isDbError = err.name === "MongooseServerSelectionError" || err.name === "MongoNetworkError" || /mongodb|topology|buffering timed out/i.test(err.message || "");
      console.error("[Server Error]:", err.name || "Error", err.code || "");
      if (isDbError) {
        res.status(503).json({ message: "Database connection unavailable. Please try again shortly." });
        return;
      }
      const status = typeof err.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
      res.status(status).json({ message: status === 500 ? "An unexpected server error occurred." : err.message });
    }
  );
}

// server.ts
async function startServer() {
  const { app, dbMode } = await createApp();
  if (env.nodeEnv !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.get("*", async (req, res, next) => {
      const accept = req.headers.accept || "";
      if (req.path.startsWith("/api") || req.path.startsWith("/src") || req.path.startsWith("/@") || req.path.startsWith("/node_modules") || req.path.includes(".") || !accept.includes("text/html")) {
        return next();
      }
      try {
        const rawHtml = fs5.readFileSync(path4.resolve(process.cwd(), "index.html"), "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const { statusCode, html } = await renderSeoHtml(req, transformed);
        res.status(statusCode).type("text/html").end(html);
      } catch (e) {
        next(e);
      }
    });
    app.use((req, res, next) => {
      const rawUrl = String(req.originalUrl || req.url || "");
      let decoded = "";
      try {
        decoded = decodeURIComponent(req.path || "");
      } catch {
        res.status(400).json({ message: "Invalid URL encoding." });
        return;
      }
      if (rawUrl.includes("..") || rawUrl.includes("\\") || /%2e/i.test(rawUrl) || /%5c/i.test(rawUrl)) {
        res.status(400).json({ message: "Invalid path." });
        return;
      }
      const normalized = path4.posix.normalize(decoded).toLowerCase();
      const blockedPrefixes = [
        "/data/",
        "/server/",
        "/scripts/",
        "/tests/",
        "/dist/",
        "/dist-server/",
        "/.env",
        "/.git",
        "/.github/"
      ];
      const blockedExact = /* @__PURE__ */ new Set([
        "/data",
        "/server",
        "/scripts",
        "/tests",
        "/package.json",
        "/package-lock.json",
        "/bun.lock",
        "/tsconfig.json",
        "/vite.config.ts",
        "/eslint.config.mjs",
        "/firebase-applet-config.json",
        "/firebase-blueprint.json",
        "/draft_firestore.rules",
        "/server.ts",
        "/vercel.json"
      ]);
      if (blockedExact.has(normalized) || blockedPrefixes.some((prefix) => normalized.startsWith(prefix))) {
        res.status(404).end();
        return;
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path4.resolve(process.cwd(), "dist");
    app.use(express2.static(distDir, { index: false }));
    app.get("*", async (req, res) => {
      const { statusCode, html } = await renderSeoHtml(req);
      res.status(statusCode).type("text/html").send(html);
    });
  }
  attachErrorHandler(app);
  const server = app.listen(env.port, "0.0.0.0", () => {
    console.info(`Webz Media Solution server listening on port ${env.port} (${dbMode})`);
  });
  const shutdown = (signal) => {
    console.info(`Received ${signal}; shutting down gracefully...`);
    server.close(async () => {
      try {
        if (mongoose7.connection.readyState !== 0) {
          await mongoose7.disconnect();
        }
      } catch (err) {
        console.error("Error during MongoDB disconnect:", err.name);
      } finally {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(1), 1e4).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
startServer().catch((err) => {
  const errName = err instanceof Error ? err.name : "StartupError";
  const safeMsg = err instanceof Error ? err.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[redacted-mongodb-uri]") : "Unexpected startup error";
  console.error(`Failed to start server: ${errName} \u2014 ${safeMsg}`);
  process.exit(1);
});
