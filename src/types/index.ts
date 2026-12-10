export type RecordStatus = 'active' | 'inactive';
export type PublishStatus = 'published' | 'draft';
export type EnquiryStatus = 'New' | 'Contacted' | 'In Progress' | 'Converted' | 'Rejected';

export interface SeoFields {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface Service {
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

export interface PricingPackage {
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

export interface Enquiry {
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

export interface BlogPost {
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

export interface PortfolioProject {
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

export interface Testimonial {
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

export interface WebsiteSettings {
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
  homepageContent: {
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
  };
  seoSettings: {
    defaultTitle: string;
    defaultDescription: string;
    keywords: string;
    googleAnalyticsId: string;
    googleSearchConsoleTag: string;
  };
  updatedAt: string;
}

export interface DashboardStats {
  totalEnquiries: number;
  newEnquiries: number;
  totalServices: number;
  totalBlogs: number;
  totalPortfolio: number;
  totalTestimonials: number;
  totalPricingPackages: number;
  recentEnquiries: Enquiry[];
}
