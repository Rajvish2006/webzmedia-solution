import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';

interface LegalPageProps {
  type: 'privacy' | 'terms' | 'refund';
}

export function LegalPage({ type }: LegalPageProps) {
  const { settings } = useSettings();

  const meta = {
    privacy: {
      title: 'Privacy Policy',
      path: '/privacy-policy',
      updated: 'December 2026',
    },
    terms: {
      title: 'Terms & Conditions',
      path: '/terms-and-conditions',
      updated: 'December 2026',
    },
    refund: {
      title: 'Refund Policy',
      path: '/refund-policy',
      updated: 'December 2026',
    },
  }[type];

  return (
    <>
      <SEOHead
        title={`${meta.title} | ${settings.companyName}`}
        description={`${meta.title} for ${settings.companyName}, Kolkata.`}
        canonicalPath={meta.path}
      />

      <section className="bg-[#E7F6EC] border-b border-emerald-200 py-12 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#16A34A] mb-2">Legal Information</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B291C]">{meta.title}</h1>
          <p className="mt-2 text-xs text-[#3E6B53]">Last updated: {meta.updated}</p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-[#F2FBF5]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 text-sm sm:text-base text-[#0B2418]/85 leading-relaxed">
          {type === 'privacy' && (
            <>
              <p>
                {settings.companyName} respects your privacy and is committed to protecting the personal and business information you share when submitting an enquiry or browsing our website.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">1. Information We Collect</h2>
              <p>
                When you submit an enquiry or contact form, we collect your full name, email address, phone number, company name, interested service, budget range, and project details solely to evaluate and respond to your request.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">2. How We Use Information</h2>
              <p>
                We use submitted information strictly to prepare project proposals, send enquiry confirmations, communicate regarding services, and improve site performance. We never sell or rent client contact details to third parties.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">3. Contact for Privacy Requests</h2>
              <p>
                To request correction or deletion of your enquiry records, email{' '}
                <a href={`mailto:${settings.email}`} className="text-[#16A34A] underline">
                  {settings.email}
                </a>{' '}
                or write to us at {settings.address}.
              </p>
            </>
          )}

          {type === 'terms' && (
            <>
              <p>
                By accessing this website or engaging {settings.companyName} for website design, e-commerce, SEO, or digital marketing services, you agree to these Terms &amp; Conditions.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">1. Project Scope &amp; Deliverables</h2>
              <p>
                Every engagement is governed by a written scope document or accepted quotation specifying deliverables, timelines, revision rounds, and payment milestones.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">2. Client Content &amp; Approvals</h2>
              <p>
                Project timelines depend on timely delivery of brand assets, product data, domain/hosting access, and feedback approvals from the client.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">3. Search &amp; Advertising Disclaimers</h2>
              <p>
                {settings.companyName} follows industry-standard SEO and paid media practices. Because third-party search algorithms and auction marketplaces change continuously, specific organic rankings cannot be guaranteed.
              </p>
            </>
          )}

          {type === 'refund' && (
            <>
              <p>
                At {settings.companyName}, we aim for transparent milestone billing across all website development and digital marketing retainers.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">1. Website &amp; Development Projects</h2>
              <p>
                Project advance payments reserve engineering and design allocation. Once wireframes, UI layouts, or codebase milestones are delivered and approved, fees for completed stages are non-refundable. If a project is cancelled before kickoff work begins, unused advance balances may be refunded after deducting administrative costs.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">2. Monthly Retainers &amp; Ad Spend</h2>
              <p>
                Monthly SEO, social media, and PPC management retainers cover ongoing specialist hours and are non-refundable once the billing cycle starts. Direct media spend paid to Google or Meta is governed by those respective platforms.
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B291C] pt-2">3. Billing Support</h2>
              <p>
                For any billing clarification, reach us at{' '}
                <a href={`mailto:${settings.email}`} className="text-[#16A34A] underline">
                  {settings.email}
                </a>{' '}
                or {settings.phone}.
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
}
