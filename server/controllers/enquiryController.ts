import crypto from 'crypto';
import { Request, Response } from 'express';
import { createCaptchaChallenge, verifyCaptchaToken } from '../services/captchaService.js';
import { db } from '../services/dataStore.js';
import { sendEnquiryEmails } from '../services/emailService.js';
import { EnquiryStatus } from '../types.js';
import { isValidEmail, isValidPhone, sanitizeString } from '../validators/input.js';

const VALID_STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'In Progress', 'Converted', 'Rejected'];

export function getCaptcha(_req: Request, res: Response): void {
  res.json(createCaptchaChallenge());
}

export async function submitEnquiry(req: Request, res: Response): Promise<void> {
  // Honeypot anti-bot field
  if (typeof req.body.website === 'string' && req.body.website.trim().length > 0) {
    res.status(400).json({ message: 'Submission rejected.' });
    return;
  }

  const captchaToken = typeof req.body.captchaToken === 'string' ? req.body.captchaToken : '';
  const captchaAnswer = typeof req.body.captchaAnswer === 'string' ? req.body.captchaAnswer : '';

  if (!verifyCaptchaToken(captchaToken, captchaAnswer)) {
    res.status(400).json({ message: 'Verification check failed or expired. Please solve the math question again.' });
    return;
  }

  const name = sanitizeString(req.body.name, 100);
  const email = sanitizeString(req.body.email, 140).toLowerCase();
  const phone = sanitizeString(req.body.phone, 30);
  const company = sanitizeString(req.body.company, 120);
  const service = sanitizeString(req.body.service, 140);
  const budget = sanitizeString(req.body.budget, 80) || 'Not specified';
  const message = sanitizeString(req.body.message, 3000);

  if (name.length < 2) {
    res.status(400).json({ message: 'Please enter your full name.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid email address.' });
    return;
  }
  if (!isValidPhone(phone)) {
    res.status(400).json({ message: 'Please enter a valid 10–15 digit phone number.' });
    return;
  }
  if (!service) {
    res.status(400).json({ message: 'Please select the service you are interested in.' });
    return;
  }
  if (message.length < 10) {
    res.status(400).json({ message: 'Please provide a brief description of your project (at least 10 characters).' });
    return;
  }

  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  const enquiryCode = `ENQ-${year}-${suffix}`;

  const created = await db.createEnquiry({
    enquiryCode,
    name,
    email,
    phone,
    company,
    service,
    budget,
    message,
    status: 'New',
    adminNotes: '',
    emailDispatched: false,
  });

  const settings = await db.getSettings();
  const emailResult = await sendEnquiryEmails(created, settings.email, settings.companyName);
  if (emailResult.sent) {
    await db.updateEnquiry(created.id, { emailDispatched: true });
    created.emailDispatched = true;
  }

  res.status(201).json({
    message: 'Thank you. Your enquiry has been received and our team will contact you shortly.',
    enquiry: {
      id: created.id,
      enquiryCode: created.enquiryCode,
      emailDispatched: created.emailDispatched,
    },
  });
}

export async function listEnquiries(_req: Request, res: Response): Promise<void> {
  const enquiries = await db.listEnquiries();
  res.json(enquiries);
}

export async function getEnquiryById(req: Request, res: Response): Promise<void> {
  const item = await db.findEnquiryById(String(req.params.id));
  if (!item) {
    res.status(404).json({ message: 'Enquiry not found.' });
    return;
  }
  res.json(item);
}

export async function updateEnquiry(req: Request, res: Response): Promise<void> {
  const status = req.body.status as EnquiryStatus | undefined;
  if (status && !VALID_STATUSES.includes(status)) {
    res.status(400).json({ message: 'Invalid enquiry status.' });
    return;
  }

  const patch: Partial<{ status: EnquiryStatus; adminNotes: string }> = {};
  if (status) patch.status = status;
  if (typeof req.body.adminNotes === 'string') {
    patch.adminNotes = sanitizeString(req.body.adminNotes, 3000);
  }

  const updated = await db.updateEnquiry(String(req.params.id), patch);
  if (!updated) {
    res.status(404).json({ message: 'Enquiry not found.' });
    return;
  }
  res.json(updated);
}

export async function deleteEnquiry(req: Request, res: Response): Promise<void> {
  const deleted = await db.deleteEnquiry(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Enquiry not found.' });
    return;
  }
  res.json({ message: 'Enquiry deleted.' });
}
