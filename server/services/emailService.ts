import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { EnquiryRecord } from '../types.js';
import { escapeHtml } from '../validators/input.js';

export type EmailProvider = 'resend' | 'smtp' | 'none';

function isResendConfigured(): boolean {
  return Boolean(env.email.resendApiKey);
}

function isSmtpConfigured(): boolean {
  return Boolean(env.email.host && env.email.user && env.email.password);
}

export function getEmailProviderStatus(): {
  configured: boolean;
  provider: EmailProvider;
  fromEmail: string;
} {
  const provider: EmailProvider = isResendConfigured()
    ? 'resend'
    : isSmtpConfigured()
      ? 'smtp'
      : 'none';
  return {
    configured: provider !== 'none',
    provider,
    fromEmail: env.email.from,
  };
}

function createTransporter() {
  return nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.port === 465,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 10_000,
    auth: {
      user: env.email.user,
      pass: env.email.password,
    },
  });
}

async function dispatchEmail(options: {
  fromName: string;
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    return { sent: false, reason: 'email_not_configured' };
  }

  if (status.provider === 'resend') {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(8_000),
        headers: {
          Authorization: `Bearer ${env.email.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${options.fromName} <${env.email.from}>`,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          ...(options.replyTo ? { reply_to: options.replyTo } : {}),
        }),
      });
      if (!response.ok) {
        console.error('[Email/Resend] API error status:', response.status);
        return { sent: false, reason: 'resend_error' };
      }
      return { sent: true };
    } catch (error) {
      console.error('[Email/Resend] Network error:', (error as Error)?.name || 'NetworkError');
      return { sent: false, reason: 'resend_error' };
    }
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"${options.fromName}" <${env.email.from}>`,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      html: options.html,
    });
    return { sent: true };
  } catch (error) {
    console.error('[Email/SMTP] Failed to send email:', (error as Error)?.name || 'SmtpError');
    return { sent: false, reason: 'smtp_error' };
  }
}

function wrapBrandedEmail(companyName: string, title: string, bodyHtml: string): string {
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
        ${safeCompany} · CD-279, Narayantala East, Baguiati, Kolkata – 700059 · +91 9330187707
      </div>
    </div>
  `;
}

export async function sendEnquiryEmails(
  enquiry: EnquiryRecord,
  agencyEmail: string,
  companyName: string
): Promise<{ sent: boolean; reason?: string }> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    console.info(`[Email] Provider not configured. Enquiry ${enquiry.enquiryCode} saved.`);
    return { sent: false, reason: 'email_not_configured' };
  }

  const safeCompany = escapeHtml(companyName);
  const safeName = escapeHtml(enquiry.name);
  const safeService = escapeHtml(enquiry.service);
  const safeBudget = escapeHtml(enquiry.budget);
  const safeMessage = escapeHtml(enquiry.message).replace(/\n/g, '<br/>');

  const [customerResult, agencyResult] = await Promise.all([
    dispatchEmail({
      fromName: companyName,
      to: enquiry.email,
      subject: `We received your enquiry (${enquiry.enquiryCode}) — ${companyName}`,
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
      ),
    }),
    dispatchEmail({
      fromName: `${companyName} Lead Desk`,
      to: agencyEmail || 'info@webzmedia.co.in',
      replyTo: enquiry.email,
      subject: `New Enquiry [${enquiry.enquiryCode}]: ${enquiry.service} — ${enquiry.name}`,
      html: wrapBrandedEmail(
        companyName,
        'New Website Enquiry Received',
        `
          <p><strong>Reference:</strong> ${enquiry.enquiryCode}</p>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(enquiry.phone)}</p>
          <p><strong>Company:</strong> ${escapeHtml(enquiry.company || 'N/A')}</p>
          <p><strong>Interested Service:</strong> ${safeService}</p>
          <p><strong>Budget Range:</strong> ${safeBudget}</p>
          <div style="background: #EBF8F0; border: 1px solid #A7F3D0; border-radius: 8px; padding: 14px; margin-top: 12px;">
            ${safeMessage}
          </div>
        `
      ),
    }),
  ]);

  return customerResult.sent || agencyResult.sent
    ? { sent: true }
    : { sent: false, reason: customerResult.reason || agencyResult.reason };
}

export async function sendEnquiryReplyEmail(params: {
  to: string;
  customerName: string;
  enquiryCode: string;
  subject: string;
  message: string;
  companyName: string;
  agencyEmail: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const safeName = escapeHtml(params.customerName);
  const safeBody = escapeHtml(params.message).replace(/\n/g, '<br/>');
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
    ),
  });
}

export async function sendTestEmail(
  recipientEmail: string,
  companyName: string
): Promise<{ sent: boolean; reason?: string }> {
  return dispatchEmail({
    fromName: companyName,
    to: recipientEmail,
    subject: `Email Delivery Verification — ${companyName}`,
    html: wrapBrandedEmail(
      companyName,
      'Email Delivery Verified',
      `
        <p>Your outbound email integration for <strong>${escapeHtml(companyName)}</strong> is active and delivering messages properly.</p>
        <p style="font-size: 12px; color: #2F5E46;">Sent at ${new Date().toISOString()}</p>
      `
    ),
  });
}

export async function sendPasswordResetEmail(
  recipientEmail: string,
  resetUrl: string,
  companyName: string
): Promise<{ sent: boolean }> {
  const res = await dispatchEmail({
    fromName: companyName,
    to: recipientEmail,
    subject: `Admin Password Reset — ${companyName}`,
    html: wrapBrandedEmail(
      companyName,
      'Admin Password Reset Request',
      `
        <p>Click the button below within 15 minutes to set a new cloud admin password:</p>
        <p style="margin: 20px 0;">
          <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:11px 20px;background:#16A34A;color:#ECFDF5;text-decoration:none;border-radius:8px;font-weight:600;">Reset Admin Password</a>
        </p>
        <p style="font-size:12px;color:#47765E;">If you did not request this reset, you can safely ignore this email.</p>
      `
    ),
  });
  return { sent: res.sent };
}
