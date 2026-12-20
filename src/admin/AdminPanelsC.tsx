import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, Mail, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { api, extractErrorMessage } from '../services/api';
import { WebsiteSettings } from '../types';
import { ImageUploadField } from './ImageUploadField';

// ---------------- Settings Panels (Contact, Social, Homepage, SEO) ----------------
export function SettingsPanel({ section }: { section: 'contact' | 'social' | 'homepage' | 'seo' }) {
  const { settings, refreshSettings } = useSettings();
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await api.updateSettings(form);
      await refreshSettings();
      setMessage('Website settings updated successfully.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
    <form onSubmit={handleSave} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-5 max-w-3xl">
      {message && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-[#D9F3E3] px-4 py-2.5 text-xs text-[#143B28]">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          {error}
        </div>
      )}

      {section === 'contact' && (
        <>
          <h2 className="font-display text-lg font-bold text-[#143B28]">Company &amp; Contact Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Company Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Primary Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
          </div>

          <ImageUploadField
            label="Company Logo (Leave blank to use default SVG mark)"
            value={form.logo}
            onChange={(url) => setForm({ ...form, logo: url })}
          />

          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Office Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Google Maps URL</label>
            <input
              type="url"
              value={form.mapsUrl}
              onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#143B28] mb-1">Footer Company Summary</label>
            <textarea
              rows={2}
              value={form.footerDescription}
              onChange={(e) => setForm({ ...form, footerDescription: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
            />
          </div>
        </>
      )}

      {section === 'social' && (
        <>
          <h2 className="font-display text-lg font-bold text-[#143B28]">Social Media Profile URLs</h2>
          <p className="text-xs text-[#47765E]">
            Configure official social URLs for your agency. Leave blank until a profile is ready.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Facebook Page URL</label>
              <input
                type="url"
                value={form.socialLinks.facebook}
                onChange={(e) =>
                  setForm({ ...form, socialLinks: { ...form.socialLinks, facebook: e.target.value } })
                }
                placeholder="https://facebook.com/yourpage"
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Instagram Profile URL</label>
              <input
                type="url"
                value={form.socialLinks.instagram}
                onChange={(e) =>
                  setForm({ ...form, socialLinks: { ...form.socialLinks, instagram: e.target.value } })
                }
                placeholder="https://instagram.com/yourhandle"
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">YouTube Channel URL</label>
              <input
                type="url"
                value={form.socialLinks.youtube}
                onChange={(e) =>
                  setForm({ ...form, socialLinks: { ...form.socialLinks, youtube: e.target.value } })
                }
                placeholder="https://youtube.com/@yourchannel"
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
          </div>
        </>
      )}

      {section === 'homepage' && (
        <>
          <h2 className="font-display text-lg font-bold text-[#143B28]">Homepage Content</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Hero Headline</label>
              <input
                type="text"
                value={form.homepageContent.heroTitle}
                onChange={(e) =>
                  setForm({
                    ...form,
                    homepageContent: { ...form.homepageContent, heroTitle: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Hero Supporting Text</label>
              <textarea
                rows={2}
                value={form.homepageContent.heroSubtitle}
                onChange={(e) =>
                  setForm({
                    ...form,
                    homepageContent: { ...form.homepageContent, heroSubtitle: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <ImageUploadField
              label="Hero Studio Visual"
              value={form.homepageContent.heroImage}
              onChange={(url) =>
                setForm({
                  ...form,
                  homepageContent: { ...form.homepageContent, heroImage: url },
                })
              }
            />
            <div className="pt-4 border-t border-emerald-200 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">About Heading</label>
                <input
                  type="text"
                  value={form.homepageContent.aboutHeading}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      homepageContent: { ...form.homepageContent, aboutHeading: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">About Description</label>
                <textarea
                  rows={3}
                  value={form.homepageContent.aboutDescription}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      homepageContent: { ...form.homepageContent, aboutDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#143B28] mb-1">Mission</label>
                  <textarea
                    rows={3}
                    value={form.homepageContent.aboutMission}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        homepageContent: { ...form.homepageContent, aboutMission: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#143B28] mb-1">Vision</label>
                  <textarea
                    rows={3}
                    value={form.homepageContent.aboutVision}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        homepageContent: { ...form.homepageContent, aboutVision: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                  />
                </div>
              </div>
              <ImageUploadField
                label="About Team Visual"
                value={form.homepageContent.aboutImage}
                onChange={(url) =>
                  setForm({
                    ...form,
                    homepageContent: { ...form.homepageContent, aboutImage: url },
                  })
                }
              />
            </div>

            <div className="pt-4 border-t border-emerald-200 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Bottom CTA Heading</label>
                <input
                  type="text"
                  value={form.homepageContent.ctaHeading}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      homepageContent: { ...form.homepageContent, ctaHeading: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Bottom CTA Description</label>
                <input
                  type="text"
                  value={form.homepageContent.ctaDescription}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      homepageContent: { ...form.homepageContent, ctaDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
                />
              </div>
            </div>
          </div>
        </>
      )}

      {section === 'seo' && (
        <>
          <h2 className="font-display text-lg font-bold text-[#143B28]">Global SEO &amp; Analytics</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Default Meta Title</label>
              <input
                type="text"
                value={form.seoSettings.defaultTitle}
                onChange={(e) =>
                  setForm({ ...form, seoSettings: { ...form.seoSettings, defaultTitle: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Default Meta Description</label>
              <textarea
                rows={3}
                value={form.seoSettings.defaultDescription}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seoSettings: { ...form.seoSettings, defaultDescription: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143B28] mb-1">Target Keywords</label>
              <textarea
                rows={2}
                value={form.seoSettings.keywords}
                onChange={(e) =>
                  setForm({ ...form, seoSettings: { ...form.seoSettings, keywords: e.target.value } })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">Google Analytics 4 ID</label>
                <input
                  type="text"
                  value={form.seoSettings.googleAnalyticsId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      seoSettings: { ...form.seoSettings, googleAnalyticsId: e.target.value },
                    })
                  }
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143B28] mb-1">
                  Search Console Verification Token
                </label>
                <input
                  type="text"
                  value={form.seoSettings.googleSearchConsoleTag}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      seoSettings: { ...form.seoSettings, googleSearchConsoleTag: e.target.value },
                    })
                  }
                  placeholder="Verification meta content value"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] font-mono"
                />
              </div>
            </div>
          </div>
        </>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
      >
        {saving ? 'Saving Changes...' : 'Save Settings'}
      </button>
    </form>
    {section === 'contact' && <EmailDeliveryCard defaultEmail={form.email} />}
    {section === 'seo' && <GoogleIndexingGuideCard hasVerification={Boolean(form.seoSettings.googleSearchConsoleTag)} />}
    </div>
  );
}

function EmailDeliveryCard({ defaultEmail }: { defaultEmail: string }) {
  const [status, setStatus] = useState<{ configured: boolean; provider: string; fromEmail: string } | null>(null);
  const [recipient, setRecipient] = useState(defaultEmail);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.getEmailStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    if (defaultEmail && !recipient) setRecipient(defaultEmail);
  }, [defaultEmail, recipient]);

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback('');
    setError('');
    try {
      const res = await api.sendTestEmail(recipient);
      setFeedback(res.message);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-6 rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#16A34A]" />
          <h3 className="font-display text-base font-bold text-[#143B28]">Outbound Email Service Status</h3>
        </div>
        {status && (
          <span className="text-xs font-semibold text-[#15803D]">
            {status.configured
              ? `Active (${status.provider.toUpperCase()} · ${status.fromEmail})`
              : 'Not Configured (Add RESEND_API_KEY or SMTP in Env)'}
          </span>
        )}
      </div>

      {feedback && (
        <div role="status" className="rounded-lg bg-[#D9F3E3] border border-emerald-300 px-3.5 py-2 text-xs text-[#143B28]">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleTest} className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          required
          aria-label="Test email recipient address"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="recipient@yourdomain.com"
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#15593D] hover:bg-[#16A34A] rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? 'Sending...' : 'Send Test Email'}</span>
        </button>
      </form>
    </div>
  );
}

function GoogleIndexingGuideCard({ hasVerification }: { hasVerification: boolean }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return (
    <div className="mt-6 rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#16A34A]" />
          <h3 className="font-display text-base font-bold text-[#143B28]">
            Google Search Indexing &amp; Vercel Checklist
          </h3>
        </div>
        <span className="text-xs font-semibold text-[#15803D]">
          {hasVerification ? 'Verification Tag Active in SSR HTML' : 'Add Search Console Token Above'}
        </span>
      </div>

      <p className="text-xs text-[#2F5E46] leading-relaxed">
        Every public route now serves crawler-ready HTML, canonical tags, and Schema.org JSON-LD directly from the server. To appear on Google Search after deploying to Vercel:
      </p>

      <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#143B28]">
        <li>
          Open Google Search Console and add your live Vercel or custom domain URL as a <strong>URL prefix</strong> property.
        </li>
        <li>
          Choose <strong>HTML tag</strong> verification, copy only the <code className="font-mono">content=&quot;...&quot;</code> token, paste it into <strong>Search Console Verification Token</strong> above, and save.
        </li>
        <li>
          Click <strong>Verify</strong> in Search Console, then submit <code className="font-mono">sitemap.xml</code> and click <strong>Request Indexing</strong> for your homepage.
        </li>
      </ol>

      <div className="flex flex-wrap gap-3 pt-1">
        <a
          href="/sitemap.xml"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] hover:border-[#16A34A]"
        >
          <span>Inspect {origin ? `${origin}/sitemap.xml` : '/sitemap.xml'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <a
          href="/robots.txt"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] hover:border-[#16A34A]"
        >
          <span>Inspect /robots.txt</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

// ---------------- Profile & Password Panel ----------------
export function AdminAccountPanel({ mode }: { mode: 'profile' | 'password' }) {
  const { admin, updateLocalAdmin } = useAuth();
  const [name, setName] = useState(admin?.name || '');
  const [email, setEmail] = useState(admin?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setMessage('');
    setError('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  }, [mode]);

  useEffect(() => {
    if (admin) {
      setName(admin.name);
      setEmail(admin.email);
    }
  }, [admin]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.updateProfile({ name, email });
      updateLocalAdmin(res.admin, res.token);
      setMessage('Admin profile updated.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (newPassword.trim().length < 8) {
      setError('New password must be at least 8 non-space characters long.');
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError('New password must be 72 bytes or fewer.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      if (res.admin) {
        updateLocalAdmin(res.admin, res.token);
      }
      setMessage(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'profile') {
    return (
      <form onSubmit={handleProfileSave} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-lg">
        <h2 className="font-display text-lg font-bold text-[#143B28]">Admin Profile</h2>
        {message && (
          <div role="status" className="rounded-lg bg-[#D9F3E3] border border-emerald-300 p-3 text-xs text-[#143B28]">
            {message}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="admin-profile-name" className="block text-xs font-semibold text-[#143B28] mb-1">
            Full Name
          </label>
          <input
            id="admin-profile-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>
        <div>
          <label htmlFor="admin-profile-email" className="block text-xs font-semibold text-[#143B28] mb-1">
            Email Address
          </label>
          <input
            id="admin-profile-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
        >
          {saving ? 'Updating...' : 'Update Profile'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handlePasswordChange} className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 space-y-4 max-w-lg">
      <h2 className="font-display text-lg font-bold text-[#143B28]">Change Password</h2>
      {message && (
        <div role="status" className="rounded-lg bg-[#D9F3E3] border border-emerald-300 p-3 text-xs text-[#143B28]">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="admin-current-pw" className="block text-xs font-semibold text-[#143B28] mb-1">
          Current Password
        </label>
        <input
          id="admin-current-pw"
          type="password"
          required
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
        />
      </div>
      <div>
        <label htmlFor="admin-new-pw" className="block text-xs font-semibold text-[#143B28] mb-1">
          New Password (8–72 chars)
        </label>
        <input
          id="admin-new-pw"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
        />
      </div>
      <div>
        <label htmlFor="admin-confirm-pw" className="block text-xs font-semibold text-[#143B28] mb-1">
          Confirm New Password
        </label>
        <input
          id="admin-confirm-pw"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28]"
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
      >
        {saving ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}
