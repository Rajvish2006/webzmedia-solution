import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { EnquiryRecord } from '../types.js';
import { escapeHtml } from '../validators/input.js';

function isSmtpConfigured(): boolean {
  return Boolean(env.email.host && env.email.user && env.email.password);
}

function createTransporter() {
  return nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.port === 465,
    auth: {
      user: env.email.user,
      pass: env.email.password,
    },
  });
}

export async function sendEnquiryEmails(
  enquiry: EnquiryRecord,
  agencyEmail: string,
  companyName: string
): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    console.info(
      `[Email] SMTP not configured. Enquiry ${enquiry.enquiryCode} saved for ${enquiry.email} (notify ${agencyEmail}).`
    );
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const transporter = createTransporter();
  const safeCompany = escapeHtml(companyName);
  const safeName = escapeHtml(enquiry.name);
  const safeService = escapeHtml(enquiry.service);
  const safeBudget = escapeHtml(enquiry.budget);
  const safeMessage = escapeHtml(enquiry.message).replace(/\n/g, '<br/>');

  try {
    await Promise.all([
      // Customer confirmation
      transporter.sendMail({
        from: `"${companyName}" <${env.email.from}>`,
        to: enquiry.email,
        subject: `We received your enquiry (${enquiry.enquiryCode}) — ${companyName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; color: #202938; line-height: 1.6;">
            <h2 style="color: #101B35;">Thank you for contacting ${safeCompany}</h2>
            <p>Hi ${safeName},</p>
            <p>We have received your enquiry regarding <strong>${safeService}</strong> (Reference: <strong>${enquiry.enquiryCode}</strong>). Our strategy team will review your requirements and get back to you within one business day.</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 13px; color: #64748b;">
              Summary:<br/>
              Service: ${safeService}<br/>
              Estimated Budget: ${safeBudget}<br/>
              Need urgent help? Call +91 9330187707.
            </p>
          </div>
        `,
      }),
      // Internal agency alert
      transporter.sendMail({
        from: `"Webz Lead Desk" <${env.email.from}>`,
        to: agencyEmail || 'info@webzmedia.co.in',
        replyTo: enquiry.email,
        subject: `New Enquiry [${enquiry.enquiryCode}]: ${enquiry.service} — ${enquiry.name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; color: #202938; line-height: 1.6;">
            <h2 style="color: #101B35;">New Website Enquiry Received</h2>
            <p><strong>Reference:</strong> ${enquiry.enquiryCode}</p>
            <p><strong>Name:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(enquiry.phone)}</p>
            <p><strong>Company:</strong> ${escapeHtml(enquiry.company || 'N/A')}</p>
            <p><strong>Interested Service:</strong> ${safeService}</p>
            <p><strong>Budget Range:</strong> ${safeBudget}</p>
            <p><strong>Message:</strong><br/>${safeMessage}</p>
          </div>
        `,
      }),
    ]);

    return { sent: true };
  } catch (error) {
    console.error('[Email] Failed to send enquiry emails:', (error as Error).message);
    return { sent: false, reason: 'smtp_error' };
  }
}

export async function sendPasswordResetEmail(
  recipientEmail: string,
  resetUrl: string,
  companyName: string
): Promise<{ sent: boolean }> {
  if (!isSmtpConfigured()) {
    console.info(`[Email] SMTP not configured. Password reset requested for ${recipientEmail}.`);
    return { sent: false };
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"${companyName}" <${env.email.from}>`,
      to: recipientEmail,
      subject: `Admin Password Reset — ${companyName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; color: #202938; line-height: 1.6;">
          <h2 style="color: #101B35;">Password Reset Request</h2>
          <p>Click the link below within 15 minutes to set a new admin password:</p>
          <p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:10px 18px;background:#2563EB;color:#ffffff;text-decoration:none;border-radius:6px;">Reset Admin Password</a></p>
          <p style="font-size:12px;color:#64748b;">If you did not request this reset, you can safely ignore this email.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (error) {
    console.error('[Email] Failed to send password reset email:', (error as Error).message);
    return { sent: false };
  }
}
