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
import { getDatabaseHealthStatus } from '../config/db.js';
import {
  asyncHandler,
  authLimiter,
  captchaLimiter,
  enquiryLimiter,
  forgotPasswordLimiter,
  publicApiLimiter,
  requireAdminAuth,
  setNoStoreHeaders,
  uploadLimiter,
} from '../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export function createApiRouter(_initialDbMode?: 'mongodb' | 'local-store'): Router {
  const router = Router();
  router.use(publicApiLimiter);

  // Live Health Check (never exposes connection strings, hostnames, or credentials)
  router.get('/health', (_req, res) => {
    setNoStoreHeaders(res);
    const dbHealth = getDatabaseHealthStatus();
    res.json({
      status: 'ok',
      database: dbHealth.database,
      connected: dbHealth.connected,
      state: dbHealth.state,
      reason: dbHealth.reason,
      timestamp: new Date().toISOString(),
    });
  });

  // Single Cloud Admin Authentication
  router.get('/auth/status', asyncHandler(getAuthStatus));
  router.post('/auth/activate-cloud-admin', authLimiter, asyncHandler(activateCloudAdmin));
  router.post('/auth/login', authLimiter, asyncHandler(loginAdmin));
  router.post('/auth/logout', asyncHandler(logoutAdmin));
  router.post('/auth/forgot-password', forgotPasswordLimiter, asyncHandler(forgotPassword));
  router.post('/auth/reset-password', authLimiter, asyncHandler(resetPassword));
  router.get('/auth/me', requireAdminAuth, asyncHandler(getCurrentAdmin));
  router.put('/auth/profile', requireAdminAuth, asyncHandler(updateAdminProfile));
  router.put('/auth/change-password', requireAdminAuth, authLimiter, asyncHandler(changeAdminPassword));

  // Dashboard Stats
  router.get('/dashboard/stats', requireAdminAuth, asyncHandler(getDashboardStats));

  // Services
  router.get('/services', asyncHandler(listServices));
  router.get('/services/:slug', asyncHandler(getServiceBySlug));
  router.post('/services', requireAdminAuth, asyncHandler(createService));
  router.put('/services/:id', requireAdminAuth, asyncHandler(updateService));
  router.delete('/services/:id', requireAdminAuth, asyncHandler(deleteService));

  // Pricing
  router.get('/pricing', asyncHandler(listPricing));
  router.post('/pricing', requireAdminAuth, asyncHandler(createPricing));
  router.put('/pricing/:id', requireAdminAuth, asyncHandler(updatePricing));
  router.delete('/pricing/:id', requireAdminAuth, asyncHandler(deletePricing));

  // Enquiries & Outbound Email Services
  router.get('/enquiries/captcha', captchaLimiter, asyncHandler(getCaptcha));
  router.post('/enquiries', enquiryLimiter, asyncHandler(submitEnquiry));
  router.get('/enquiries', requireAdminAuth, asyncHandler(listEnquiries));
  router.get('/enquiries/:id', requireAdminAuth, asyncHandler(getEnquiryById));
  router.put('/enquiries/:id', requireAdminAuth, asyncHandler(updateEnquiry));
  router.post('/enquiries/:id/reply', requireAdminAuth, asyncHandler(replyToEnquiry));
  router.delete('/enquiries/:id', requireAdminAuth, asyncHandler(deleteEnquiry));
  router.get('/email/status', requireAdminAuth, asyncHandler(getEmailStatus));
  router.post('/email/test', requireAdminAuth, asyncHandler(dispatchTestEmail));

  // Blogs
  router.get('/blogs', asyncHandler(listBlogs));
  router.get('/blogs/:slug', asyncHandler(getBlogBySlug));
  router.post('/blogs', requireAdminAuth, asyncHandler(createBlog));
  router.put('/blogs/:id', requireAdminAuth, asyncHandler(updateBlog));
  router.delete('/blogs/:id', requireAdminAuth, asyncHandler(deleteBlog));

  // Portfolio
  router.get('/portfolio', asyncHandler(listPortfolio));
  router.get('/portfolio/:slug', asyncHandler(getPortfolioBySlug));
  router.post('/portfolio', requireAdminAuth, asyncHandler(createPortfolio));
  router.put('/portfolio/:id', requireAdminAuth, asyncHandler(updatePortfolio));
  router.delete('/portfolio/:id', requireAdminAuth, asyncHandler(deletePortfolio));

  // Testimonials
  router.get('/testimonials', asyncHandler(listTestimonials));
  router.post('/testimonials', requireAdminAuth, asyncHandler(createTestimonial));
  router.put('/testimonials/:id', requireAdminAuth, asyncHandler(updateTestimonial));
  router.delete('/testimonials/:id', requireAdminAuth, asyncHandler(deleteTestimonial));

  // Website Settings
  router.get('/settings', asyncHandler(getSettings));
  router.put('/settings', requireAdminAuth, asyncHandler(updateSettings));

  // Media Uploads
  router.post('/upload', requireAdminAuth, uploadLimiter, upload.single('image'), asyncHandler(uploadImage));

  // Structured JSON 404 for unmatched /api/* routes
  router.use((_req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });

  return router;
}
