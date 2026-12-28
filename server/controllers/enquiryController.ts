import crypto from 'crypto';
import { Request, Response } from 'express';
import { setNoStoreHeaders } from '../middleware/auth.js';
import { createCaptchaChallenge, verifyCaptchaToken } from '../services/captchaService.js';
import { db } from '../services/dataStore.js';
import {
  getEmailProviderStatus,
  sendEnquiryEmails,
  sendEnquiryReplyEmail,
  sendTestEmail,
} from '../services/emailService.js';
import { EnquiryStatus } from '../types.js';
import { isValidEmail, isValidPhone, sanitizeHeaderValue, sanitizeString } from '../validators/input.js';

const VALID_STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'In Progress', 'Converted', 'Rejected'];

export async function getCaptcha(_req: Request, res: Response): Promise<void> {
  setNoStoreHeaders(res);
  const challenge = await createCaptchaChallenge();
  res.json(challenge);
}

export async function submitEnquiry(req: Request, res: Response): Promise<void> {
  // Honeypot anti-bot field
  if (typeof req.body.website === 'string' && req.body.website.trim().length > 0) {
    res.status(400).json({ message: 'Submission rejected.' });
    return;
  }

  const captchaToken = typeof req.body.captchaToken === 'string' ? req.body.captchaToken : '';
  const captchaAnswer = typeof req.body.captchaAnswer === 'string' ? req.body.captchaAnswer : '';

  const captchaValid = await verifyCaptchaToken(captchaToken, captchaAnswer);
  if (!captchaValid) {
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
  const makeCode = () => `ENQ-${year}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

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
      status: 'New',
      adminNotes: '',
      emailDispatched: false,
    });
  } catch (err) {
    if ((err as { code?: number })?.code === 11000) {
      created = await db.createEnquiry({
        enquiryCode: makeCode(),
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
    } else {
      throw err;
    }
  }

  const settings = await db.getSettings();
  const emailResult = await sendEnquiryEmails(created, settings.email, settings.companyName);
  if (emailResult.sent) {
    await db.updateEnquiry(created.id, { emailDispatched: true }).catch(() => {});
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

export async function listEnquiries(req: Request, res: Response): Promise<void> {
  const wantsPagination =
    req.query.page !== undefined || req.query.limit !== undefined || req.query.paginated === 'true';
  if (wantsPagination) {
    const result = await db.listEnquiriesPaginated({
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      search: typeof req.query.search === 'string' ? req.query.search : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
    });
    res.json(result);
    return;
  }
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

export async function replyToEnquiry(req: Request, res: Response): Promise<void> {
  const enquiry = await db.findEnquiryById(String(req.params.id));
  if (!enquiry) {
    res.status(404).json({ message: 'Enquiry not found.' });
    return;
  }

  const subject =
    sanitizeHeaderValue(req.body.subject, 160) ||
    sanitizeHeaderValue(`Re: ${enquiry.service} (${enquiry.enquiryCode})`, 160);
  const message = sanitizeString(req.body.message, 4000);

  if (message.length < 5) {
    res.status(400).json({ message: 'Please write a reply message before sending.' });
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
    agencyEmail: settings.email,
  });

  if (!result.sent) {
    if (result.reason === 'email_not_configured') {
      res.status(400).json({
        message:
          'Email provider is not configured yet. Set RESEND_API_KEY or EMAIL_HOST/EMAIL_USER/EMAIL_PASSWORD in your environment variables.',
      });
      return;
    }
    res.status(502).json({
      message: 'Failed to send reply email through the configured provider. Please verify email credentials and sender domain.',
    });
    return;
  }

  const stamp = new Date().toLocaleDateString('en-IN');
  const noteAddition = `[Email Sent ${stamp}] ${subject}: ${message}`;
  const updatedNotes = enquiry.adminNotes ? `${enquiry.adminNotes}\n\n${noteAddition}` : noteAddition;
  const updated = await db.updateEnquiry(enquiry.id, {
    status: enquiry.status === 'New' ? 'Contacted' : enquiry.status,
    adminNotes: updatedNotes.slice(0, 3000),
    emailDispatched: true,
  });

  res.json({
    sent: true,
    message: `Reply sent to ${enquiry.email}.`,
    enquiry: updated,
  });
}

export async function getEmailStatus(_req: Request, res: Response): Promise<void> {
  res.json(getEmailProviderStatus());
}

export async function dispatchTestEmail(req: Request, res: Response): Promise<void> {
  const to = sanitizeString(req.body.to, 140).toLowerCase();
  if (!isValidEmail(to)) {
    res.status(400).json({ message: 'Please enter a valid recipient email address.' });
    return;
  }

  const settings = await db.getSettings();
  const result = await sendTestEmail(to, settings.companyName);
  if (!result.sent) {
    if (result.reason === 'email_not_configured') {
      res.status(400).json({
        message:
          'Email delivery is not configured yet. Add RESEND_API_KEY or SMTP settings in your environment variables.',
      });
      return;
    }
    res.status(502).json({
      message: 'Email delivery failed through the configured provider. Please verify API keys, SMTP credentials, and sender domain.',
    });
    return;
  }

  res.json({ sent: true, message: `Verification email dispatched to ${to}.` });
}

export async function deleteEnquiry(req: Request, res: Response): Promise<void> {
  const deleted = await db.deleteEnquiry(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Enquiry not found.' });
    return;
  }
  res.json({ message: 'Enquiry deleted.' });
}
