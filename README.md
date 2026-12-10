# Webz Media Solution — Full-Stack Agency Website & CMS

Production-ready business website, enquiry management platform, and protected admin CMS for **Webz Media Solution** (Baguiati, Kolkata).

## Architecture Overview

- **Frontend (`/src`)**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Framer Motion (`motion/react`), Lucide Icons.
- **Backend (`/server`, `server.ts`)**: Node.js, Express, Mongoose ODM (with automatic local atomic JSON store fallback when `MONGODB_URI` is not set), JWT authentication, bcrypt password hashing, Helmet security headers, rate limiting, Multer + Cloudinary/local disk media uploads, Nodemailer SMTP notifications, and dynamic `/sitemap.xml` & `/robots.txt`.

## Local Installation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your environment variables:
   ```bash
   cp .env.example .env
   ```
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Build for production and start:
   ```bash
   npm run build
   npm start
   ```

## Admin Dashboard Access (`/admin`)

- **MongoDB Cloud Single Admin**: Sign in directly at `/admin`. Your single administrator account is stored in MongoDB (using `bcrypt` password hashing) and managed directly from the Admin Profile and Change Password tabs—no `.env` admin credentials required. If your MongoDB database is brand new with 0 admin accounts yet, use the inline one-time MongoDB activation option inside the Sign In card (which locks permanently once saved).

## MongoDB Atlas Setup

1. Create a free or dedicated cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions.
3. Restrict Network Access to your backend server's outbound IPs (or `0.0.0.0/0` only if required by PaaS dynamic IPs).
4. Copy the connection string into `MONGODB_URI` in `.env`. On boot, the server connects via Mongoose, ensures indexes, and seeds initial services, pricing, portfolio, blog, testimonials, and website settings if collections are empty.

## Deployment Guide

### Option A: One-Click Full-Stack Push on Vercel (Recommended)
This repository includes `vercel.json` and the serverless Express entry point `/api/index.ts`, so pushing directly to GitHub/GitLab/Bitbucket and importing into Vercel deploys both the Vite React frontend and `/api/*` backend together:
1. Push this repository to GitHub and import it in [Vercel](https://vercel.com/new).
2. Vercel automatically detects `vercel.json` (`npm run build` -> `dist/` + `/api` serverless function).
3. In **Project Settings -> Environment Variables**, add:
   - `MONGODB_URI` (recommended for persistent production data across serverless invocations)
   - `JWT_SECRET` and `JWT_REFRESH_SECRET` (random 32+ char strings)
   - Optional: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (for persistent image uploads)
   - Optional: `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM`
4. Redeploy or visit `/api/health` to verify live status.

### Option B: Single-Service Node Deployment (Render / Railway / Cloud Run / VPS)
1. Set all environment variables from `.env.example` (`MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `EMAIL_*`, `CLOUDINARY_*`, `NODE_ENV=production`).
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Health check endpoint: `GET /api/health`

## REST API Summary

- **Auth**: `GET /api/auth/status`, `POST /api/auth/activate-cloud-admin`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/change-password`
- **Services**: `GET /api/services`, `GET /api/services/:slug`, `POST /api/services`, `PUT /api/services/:id`, `DELETE /api/services/:id`
- **Pricing**: `GET /api/pricing`, `POST /api/pricing`, `PUT /api/pricing/:id`, `DELETE /api/pricing/:id`
- **Enquiries & Email**: `GET /api/enquiries/captcha`, `POST /api/enquiries`, `GET /api/enquiries`, `GET /api/enquiries/:id`, `PUT /api/enquiries/:id`, `POST /api/enquiries/:id/reply`, `DELETE /api/enquiries/:id`, `GET /api/email/status`, `POST /api/email/test`
- **Blogs**: `GET /api/blogs`, `GET /api/blogs/:slug`, `POST /api/blogs`, `PUT /api/blogs/:id`, `DELETE /api/blogs/:id`
- **Portfolio**: `GET /api/portfolio`, `GET /api/portfolio/:slug`, `POST /api/portfolio`, `PUT /api/portfolio/:id`, `DELETE /api/portfolio/:id`
- **Testimonials**: `GET /api/testimonials`, `POST /api/testimonials`, `PUT /api/testimonials/:id`, `DELETE /api/testimonials/:id`
- **Settings & Media**: `GET /api/settings`, `PUT /api/settings`, `POST /api/upload`, `GET /api/dashboard/stats`, `GET /api/health`
- **SEO**: `GET /sitemap.xml`, `GET /robots.txt`

## Production Testing Checklist

- [ ] All public routes (`/`, `/about`, `/services`, `/services/:slug`, `/pricing`, `/portfolio`, `/portfolio/:slug`, `/blog`, `/blog/:slug`, `/contact`, `/enquiry`, legal pages, 404) render cleanly across mobile, tablet, and desktop.
- [ ] Enquiry form validates phone/email, passes math CAPTCHA, persists enquiry, and dispatches confirmation/notification emails when SMTP is configured.
- [ ] `/admin` protects all write APIs with JWT verification and rejects unauthenticated requests (`401`).
- [ ] Services, pricing, blogs, portfolio, testimonials, settings, and image uploads persist across page reloads.
- [ ] `/sitemap.xml` and `/robots.txt` resolve with valid XML/text.
