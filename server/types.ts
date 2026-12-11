export type RecordStatus = 'active' | 'inactive';
export type PublishStatus = 'published' | 'draft';
export type EnquiryStatus = 'New' | 'Contacted' | 'In Progress' | 'Converted' | 'Rejected';

export interface SeoFields {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
}

export interface AdminRecord {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'super_admin';
  tokenVersion?: number;
  seededTag?: string;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRecord {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  icon: string;
  image: string;
  features: string[];
  deliverables?: string[];
  status: RecordStatus;
  order: number;
  seo: SeoFields;
  createdAt: string;
  updatedAt: string;
}

export interface PricingRecord {
  id: string;
  title: string;
  category: string;
  price: number;
  discountedPrice?: number | null;
  currency: string;
  duration: string;
  description: string;
  features: string[];
  isPopular: boolean;
  status: RecordStatus;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryRecord {
  id: string;
  enquiryCode: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  status: EnquiryStatus;
  adminNotes: string;
  emailDispatched: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlogRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  author: string;
  category: string;
  tags: string[];
  status: PublishStatus;
  publishedAt: string;
  seo: SeoFields;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  clientName: string;
  description: string;
  outcomeMetric: string;
  thumbnail: string;
  projectImages: string[];
  projectUrl: string;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialRecord {
  id: string;
  customerName: string;
  role: string;
  companyName: string;
  profileImage: string;
  review: string;
  rating: number;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HomepageContent {
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  aboutHeading: string;
  aboutDescription: string;
  aboutMission: string;
  aboutVision: string;
  aboutImage: string;
  ctaHeading: string;
  ctaDescription: string;
}

export interface WebsiteSettingsRecord {
  id: string;
  companyName: string;
  logo: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  mapsUrl: string;
  footerDescription: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
  };
  homepageContent: HomepageContent;
  seoSettings: {
    defaultTitle: string;
    defaultDescription: string;
    keywords: string;
    googleAnalyticsId: string;
    googleSearchConsoleTag: string;
  };
  updatedAt: string;
}
