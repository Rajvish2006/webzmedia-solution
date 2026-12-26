import axios from 'axios';
import {
  AdminUser,
  BlogPost,
  DashboardStats,
  Enquiry,
  PortfolioProject,
  PricingPackage,
  Service,
  Testimonial,
  WebsiteSettings,
} from '../types';

const rawApiUrl = import.meta.env.VITE_API_URL
  ? String(import.meta.env.VITE_API_URL).trim().replace(/\/+$/, '')
  : '';
const baseURL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : '/api';

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let memoryToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function getStoredAuthToken(): string | null {
  return memoryToken;
}

export function setApiAuthToken(token: string | null): void {
  memoryToken = token;
}

export function setOnUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

apiClient.interceptors.request.use((config) => {
  if (memoryToken) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const reqUrl = String(error.config?.url || '');
      const isExpectedUnauthProbe =
        reqUrl.includes('/auth/me') ||
        reqUrl.includes('/auth/login') ||
        reqUrl.includes('/auth/activate-cloud-admin') ||
        reqUrl.includes('/auth/forgot-password') ||
        reqUrl.includes('/auth/reset-password');
      if (!isExpectedUnauthProbe) {
        setApiAuthToken(null);
        onUnauthorizedCallback?.();
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    return (err.response?.data as { message?: string } | undefined)?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export const api = {
  // Settings
  getSettings: () => apiClient.get<WebsiteSettings>('/settings').then((r) => r.data),
  updateSettings: (payload: Partial<WebsiteSettings>) =>
    apiClient.put<WebsiteSettings>('/settings', payload).then((r) => r.data),

  // Services
  getServices: (all = false) =>
    apiClient.get<Service[]>('/services', { params: all ? { all: 'true' } : {} }).then((r) => r.data),
  getServiceBySlug: (slug: string) => apiClient.get<Service>(`/services/${slug}`).then((r) => r.data),
  createService: (payload: Partial<Service>) => apiClient.post<Service>('/services', payload).then((r) => r.data),
  updateService: (id: string, payload: Partial<Service>) =>
    apiClient.put<Service>(`/services/${id}`, payload).then((r) => r.data),
  deleteService: (id: string) => apiClient.delete(`/services/${id}`).then((r) => r.data),

  // Pricing
  getPricing: (all = false) =>
    apiClient.get<PricingPackage[]>('/pricing', { params: all ? { all: 'true' } : {} }).then((r) => r.data),
  createPricing: (payload: Partial<PricingPackage>) =>
    apiClient.post<PricingPackage>('/pricing', payload).then((r) => r.data),
  updatePricing: (id: string, payload: Partial<PricingPackage>) =>
    apiClient.put<PricingPackage>(`/pricing/${id}`, payload).then((r) => r.data),
  deletePricing: (id: string) => apiClient.delete(`/pricing/${id}`).then((r) => r.data),

  // Portfolio
  getPortfolio: (all = false) =>
    apiClient.get<PortfolioProject[]>('/portfolio', { params: all ? { all: 'true' } : {} }).then((r) => r.data),
  getPortfolioBySlug: (slug: string) =>
    apiClient.get<PortfolioProject>(`/portfolio/${slug}`).then((r) => r.data),
  createPortfolio: (payload: Partial<PortfolioProject>) =>
    apiClient.post<PortfolioProject>('/portfolio', payload).then((r) => r.data),
  updatePortfolio: (id: string, payload: Partial<PortfolioProject>) =>
    apiClient.put<PortfolioProject>(`/portfolio/${id}`, payload).then((r) => r.data),
  deletePortfolio: (id: string) => apiClient.delete(`/portfolio/${id}`).then((r) => r.data),

  // Blogs
  getBlogs: (all = false) =>
    apiClient.get<BlogPost[]>('/blogs', { params: all ? { all: 'true' } : {} }).then((r) => r.data),
  getBlogBySlug: (slug: string) => apiClient.get<BlogPost>(`/blogs/${slug}`).then((r) => r.data),
  createBlog: (payload: Partial<BlogPost>) => apiClient.post<BlogPost>('/blogs', payload).then((r) => r.data),
  updateBlog: (id: string, payload: Partial<BlogPost>) =>
    apiClient.put<BlogPost>(`/blogs/${id}`, payload).then((r) => r.data),
  deleteBlog: (id: string) => apiClient.delete(`/blogs/${id}`).then((r) => r.data),

  // Testimonials
  getTestimonials: (all = false) =>
    apiClient.get<Testimonial[]>('/testimonials', { params: all ? { all: 'true' } : {} }).then((r) => r.data),
  createTestimonial: (payload: Partial<Testimonial>) =>
    apiClient.post<Testimonial>('/testimonials', payload).then((r) => r.data),
  updateTestimonial: (id: string, payload: Partial<Testimonial>) =>
    apiClient.put<Testimonial>(`/testimonials/${id}`, payload).then((r) => r.data),
  deleteTestimonial: (id: string) => apiClient.delete(`/testimonials/${id}`).then((r) => r.data),

  // Enquiries
  getCaptcha: () => apiClient.get<{ question: string; token: string }>('/enquiries/captcha').then((r) => r.data),
  submitEnquiry: (payload: {
    name: string;
    email: string;
    phone: string;
    company?: string;
    service: string;
    budget: string;
    message: string;
    captchaToken: string;
    captchaAnswer: string;
    website?: string;
  }) =>
    apiClient
      .post<{ message: string; enquiry: { id: string; enquiryCode: string; emailDispatched: boolean } }>(
        '/enquiries',
        payload
      )
      .then((r) => r.data),
  getEnquiries: () => apiClient.get<Enquiry[]>('/enquiries').then((r) => r.data),
  updateEnquiry: (id: string, payload: { status?: Enquiry['status']; adminNotes?: string }) =>
    apiClient.put<Enquiry>(`/enquiries/${id}`, payload).then((r) => r.data),
  replyToEnquiry: (id: string, payload: { subject: string; message: string }) =>
    apiClient
      .post<{ sent: boolean; message: string; enquiry: Enquiry }>(`/enquiries/${id}/reply`, payload)
      .then((r) => r.data),
  deleteEnquiry: (id: string) => apiClient.delete(`/enquiries/${id}`).then((r) => r.data),
  getEmailStatus: () =>
    apiClient.get<{ configured: boolean; provider: 'resend' | 'smtp' | 'none'; fromEmail: string }>('/email/status').then((r) => r.data),
  sendTestEmail: (to: string) =>
    apiClient.post<{ sent: boolean; message: string }>('/email/test', { to }).then((r) => r.data),

  // Dashboard
  getDashboardStats: () => apiClient.get<DashboardStats>('/dashboard/stats').then((r) => r.data),

  // Upload
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiClient
      .post<{ url: string; storage: string }>('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  // Auth
  getAuthStatus: () =>
    apiClient
      .get<{ adminConfigured: boolean; cloudAdminExists: boolean; storage?: 'mongodb' | 'local-store' }>('/auth/status')
      .then((r) => r.data),
  activateCloudAdmin: (payload: { name: string; email: string; password: string }) =>
    apiClient.post<{ token: string; admin: AdminUser }>('/auth/activate-cloud-admin', payload).then((r) => r.data),
  loginAdmin: (payload: { email: string; password: string }) =>
    apiClient.post<{ token: string; admin: AdminUser }>('/auth/login', payload).then((r) => r.data),
  logoutAdmin: () => apiClient.post('/auth/logout').then((r) => r.data),
  forgotPassword: (email: string) =>
    apiClient.post<{ message: string }>('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiClient.post<{ message: string }>('/auth/reset-password', payload).then((r) => r.data),
  getMe: () => apiClient.get<{ admin: AdminUser }>('/auth/me').then((r) => r.data),
  updateProfile: (payload: { name: string; email: string }) =>
    apiClient.put<{ admin: AdminUser; token?: string }>('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiClient
      .put<{ message: string; token?: string; admin?: AdminUser }>('/auth/change-password', payload)
      .then((r) => r.data),
};
