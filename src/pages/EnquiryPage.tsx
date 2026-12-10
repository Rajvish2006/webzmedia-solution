import { useSearchParams } from 'react-router-dom';
import { EnquiryFormBlock } from '../components/EnquiryFormBlock';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';

export function EnquiryPage() {
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const serviceParam = searchParams.get('service') || '';
  const packageParam = searchParams.get('package') || '';

  return (
    <>
      <SEOHead
        title={`Enquire Now | Free Consultation | ${settings.companyName}`}
        description="Request a free consultation and custom project quote for website development, e-commerce, SEO, or digital marketing."
        canonicalPath="/enquiry"
      />

      <section className="bg-gradient-to-br from-[#114932] via-[#15593D] to-[#1D7350] text-[#ECFDF5] py-14 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7] mb-2">
            Project Enquiry
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#ECFDF5] tracking-tight">
            Request a Free Consultation &amp; Custom Quote
          </h1>
          <p className="mt-3 text-base text-emerald-50/90 leading-relaxed">
            {packageParam
              ? `Selected package: ${packageParam}. Tell us about your business goals so we can tailor the exact scope.`
              : 'Share your goals, timeline, and preferred budget. We will reply with a practical plan and transparent estimate.'}
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-[#F6FCF8]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 sm:p-8">
            <EnquiryFormBlock defaultService={serviceParam} />
          </div>
        </div>
      </section>
    </>
  );
}
