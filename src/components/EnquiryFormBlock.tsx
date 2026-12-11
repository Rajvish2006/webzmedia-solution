import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Send } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { Service } from '../types';

interface EnquiryFormBlockProps {
  defaultService?: string;
  compact?: boolean;
}

const BUDGET_RANGES = [
  'Under ₹15,000',
  '₹15,000 – ₹35,000',
  '₹35,000 – ₹75,000',
  '₹75,000 – ₹1,50,000',
  '₹1,50,000+ / Monthly Retainer',
];

export function EnquiryFormBlock({ defaultService = '', compact = false }: EnquiryFormBlockProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [service, setService] = useState(defaultService);
  const [budget, setBudget] = useState(BUDGET_RANGES[1]);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [captcha, setCaptcha] = useState<{ question: string; token: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ code: string; emailDispatched: boolean } | null>(null);

  const loadCaptcha = useCallback(async () => {
    try {
      const challenge = await api.getCaptcha();
      setCaptcha(challenge);
      setCaptchaAnswer('');
    } catch {
      // ignore initial failure
    }
  }, []);

  useEffect(() => {
    loadCaptcha();
    api
      .getServices()
      .then((list) => {
        setServices(list);
        if (!defaultService && list.length > 0) {
          setService(list[0].title);
        }
      })
      .catch(() => {});
  }, [defaultService, loadCaptcha]);

  useEffect(() => {
    if (defaultService) {
      setService(defaultService);
    }
  }, [defaultService]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessInfo(null);

    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const digits = phone.replace(/[^\d]/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setError('Please enter a valid 10–15 digit phone number.');
      return;
    }
    if (!service) {
      setError('Please select a service you are interested in.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please share a short summary of your requirements (at least 10 characters).');
      return;
    }
    if (!captcha || !captchaAnswer.trim()) {
      setError('Please answer the security verification question.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitEnquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim(),
        service,
        budget,
        message: message.trim(),
        captchaToken: captcha.token,
        captchaAnswer: captchaAnswer.trim(),
        website: honeypot,
      });
      setSuccessInfo({
        code: res.enquiry.enquiryCode,
        emailDispatched: res.enquiry.emailDispatched,
      });
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setService(defaultService || services[0]?.title || '');
      setBudget(BUDGET_RANGES[1]);
      setMessage('');
      setCaptchaAnswer('');
      setHoneypot('');
      loadCaptcha();
    } catch (err) {
      setError(extractErrorMessage(err));
      loadCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  if (successInfo) {
    return (
      <div className="rounded-xl border border-emerald-300 bg-[#D9F3E3] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-lg font-bold text-[#143B28]">
              Enquiry Received — {successInfo.code}
            </h3>
            <p className="mt-2 text-sm text-[#2F5E46] leading-relaxed">
              Thank you for reaching out to Webz Media Solution. Our team has logged your request and will contact you within one business day.
            </p>
            {successInfo.emailDispatched && (
              <p className="mt-1.5 text-xs text-[#15803D]">
                A confirmation copy has been sent to your email address.
              </p>
            )}
            <button
              type="button"
              onClick={() => setSuccessInfo(null)}
              className="mt-5 px-4 py-2 text-sm font-semibold text-[#ECFDF5] bg-[#15593D] hover:bg-[#16A34A] rounded-lg transition-colors cursor-pointer"
            >
              Submit Another Enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Honeypot field hidden from human visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-field">Leave blank</label>
        <input
          id="website-field"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2'} gap-4`}>
        <div>
          <label htmlFor="enq-name" className="block text-sm font-medium text-[#143B28] mb-1.5">
            Full Name <span className="text-red-600">*</span>
          </label>
          <input
            id="enq-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Subham Sengupta"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="enq-email" className="block text-sm font-medium text-[#143B28] mb-1.5">
            Email Address <span className="text-red-600">*</span>
          </label>
          <input
            id="enq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="enq-phone" className="block text-sm font-medium text-[#143B28] mb-1.5">
            Phone Number <span className="text-red-600">*</span>
          </label>
          <input
            id="enq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98300 00000"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="enq-company" className="block text-sm font-medium text-[#143B28] mb-1.5">
            Company Name
          </label>
          <input
            id="enq-company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Optional"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="enq-service" className="block text-sm font-medium text-[#143B28] mb-1.5">
            Interested Service <span className="text-red-600">*</span>
          </label>
          <select
            id="enq-service"
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          >
            <option value="">Select a service...</option>
            {services.map((srv) => (
              <option key={srv.id} value={srv.title}>
                {srv.title}
              </option>
            ))}
            <option value="Custom Digital Package">Custom Digital Package</option>
          </select>
        </div>

        <div>
          <label htmlFor="enq-budget" className="block text-sm font-medium text-[#143B28] mb-1.5">
            Budget Range
          </label>
          <select
            id="enq-budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
          >
            {BUDGET_RANGES.map((range) => (
              <option key={range} value={range}>
                {range}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="enq-message" className="block text-sm font-medium text-[#143B28] mb-1.5">
          Project Details <span className="text-red-600">*</span>
        </label>
        <textarea
          id="enq-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your business goals, WhatsApp/Meta requirements, or website URL..."
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
        />
      </div>

      {/* Security Math CAPTCHA */}
      <div className="rounded-lg border border-emerald-200 bg-[#EBF8F0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-[#143B28]">
          <span className="font-medium">Security Check:</span>
          <span className="font-mono font-semibold text-[#15803D]">
            {captcha ? captcha.question : 'Loading...'}
          </span>
          <button
            type="button"
            onClick={loadCaptcha}
            title="Refresh question"
            className="p-1 text-[#2F5E46] hover:text-[#143B28] transition-colors"
            aria-label="Refresh verification question"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <input
          type="text"
          inputMode="numeric"
          required
          value={captchaAnswer}
          onChange={(e) => setCaptchaAnswer(e.target.value)}
          placeholder="Enter answer"
          aria-label="Verification answer"
          className="w-full sm:w-36 px-3 py-1.5 text-sm rounded-md border border-emerald-300 bg-[#F6FCF8] text-[#143B28] tabular-nums focus:border-[#16A34A] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
      >
        <Send className="w-4 h-4" />
        <span>{submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}</span>
      </button>
    </form>
  );
}
