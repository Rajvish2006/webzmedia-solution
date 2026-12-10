import { Router } from 'express';
import multer from 'multer';
import {
  activateCloudAdmin,
  changeAdminPassword,
  forgotPassword,
  getAuthStatus,
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
  resetPassword,
  updateAdminProfile,
} from '../controllers/authController.js';
import {
  createBlog,
  createPortfolio,
  createPricing,
  createService,
  createTestimonial,
  deleteBlog,
  deletePortfolio,
  deletePricing,
  deleteService,
  deleteTestimonial,
  getBlogBySlug,
  getDashboardStats,
  getPortfolioBySlug,
  getServiceBySlug,
  getSettings,
  listBlogs,
  listPortfolio,
  listPricing,
  listServices,
  listTestimonials,
  updateBlog,
  updatePortfolio,
  updatePricing,
  updateService,
  updateSettings,
  updateTestimonial,
  uploadImage,
} from '../controllers/cmsController.js';
import {
  deleteEnquiry,
  dispatchTestEmail,
  getCaptcha,
  getEmailStatus,
  getEnquiryById,
  listEnquiries,
  replyToEnquiry,
  submitEnquiry,
  updateEnquiry,
} from '../controllers/enquiryController.js';
import { authLimiter, enquiryLimiter, requireAdminAuth } from '../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export function createApiRouter(dbMode: 'mongodb' | 'local-store'): Router {
  const router = Router();

  // Health Check
  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: dbMode,
      timestamp: new Date().toISOString(),
    });
  });

  // Single Cloud Admin Authentication
  router.get('/auth/status', getAuthStatus);
  router.post('/auth/activate-cloud-admin', authLimiter, activateCloudAdmin);
  router.post('/auth/login', authLimiter, loginAdmin);
  router.post('/auth/logout', logoutAdmin);
  router.post('/auth/forgot-password', authLimiter, forgotPassword);
  router.post('/auth/reset-password', authLimiter, resetPassword);
  router.get('/auth/me', requireAdminAuth, getCurrentAdmin);
  router.put('/auth/profile', requireAdminAuth, updateAdminProfile);
  router.put('/auth/change-password', requireAdminAuth, changeAdminPassword);

  // Dashboard Stats
  router.get('/dashboard/stats', requireAdminAuth, getDashboardStats);

  // Services
  router.get('/services', listServices);
  router.get('/services/:slug', getServiceBySlug);
  router.post('/services', requireAdminAuth, createService);
  router.put('/services/:id', requireAdminAuth, updateService);
  router.delete('/services/:id', requireAdminAuth, deleteService);

  // Pricing
  router.get('/pricing', listPricing);
  router.post('/pricing', requireAdminAuth, createPricing);
  router.put('/pricing/:id', requireAdminAuth, updatePricing);
  router.delete('/pricing/:id', requireAdminAuth, deletePricing);

  // Enquiries & Outbound Email Services
  router.get('/enquiries/captcha', getCaptcha);
  router.post('/enquiries', enquiryLimiter, submitEnquiry);
  router.get('/enquiries', requireAdminAuth, listEnquiries);
  router.get('/enquiries/:id', requireAdminAuth, getEnquiryById);
  router.put('/enquiries/:id', requireAdminAuth, updateEnquiry);
  router.post('/enquiries/:id/reply', requireAdminAuth, replyToEnquiry);
  router.delete('/enquiries/:id', requireAdminAuth, deleteEnquiry);
  router.get('/email/status', requireAdminAuth, getEmailStatus);
  router.post('/email/test', requireAdminAuth, dispatchTestEmail);

  // Blogs
  router.get('/blogs', listBlogs);
  router.get('/blogs/:slug', getBlogBySlug);
  router.post('/blogs', requireAdminAuth, createBlog);
  router.put('/blogs/:id', requireAdminAuth, updateBlog);
  router.delete('/blogs/:id', requireAdminAuth, deleteBlog);

  // Portfolio
  router.get('/portfolio', listPortfolio);
  router.get('/portfolio/:slug', getPortfolioBySlug);
  router.post('/portfolio', requireAdminAuth, createPortfolio);
  router.put('/portfolio/:id', requireAdminAuth, updatePortfolio);
  router.delete('/portfolio/:id', requireAdminAuth, deletePortfolio);

  // Testimonials
  router.get('/testimonials', listTestimonials);
  router.post('/testimonials', requireAdminAuth, createTestimonial);
  router.put('/testimonials/:id', requireAdminAuth, updateTestimonial);
  router.delete('/testimonials/:id', requireAdminAuth, deleteTestimonial);

  // Website Settings
  router.get('/settings', getSettings);
  router.put('/settings', requireAdminAuth, updateSettings);

  // Media Uploads
  router.post('/upload', requireAdminAuth, upload.single('image'), uploadImage);

  return router;
}
