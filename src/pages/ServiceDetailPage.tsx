import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { EnquiryFormBlock } from '../components/EnquiryFormBlock';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { ServiceIcon } from '../components/ServiceIcon';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { Service } from '../types';

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSettings();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    api
      .getServiceBySlug(slug)
      .then(setService)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="h-10 w-64 bg-[#E7F6EC] rounded animate-pulse mb-4" />
        <div className="h-64 w-full bg-[#E7F6EC] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (notFound || !service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#0B291C]">Service Not Found</h1>
        <p className="mt-3 text-sm text-[#0B2418]/75">
          The requested service page could not be found.
        </p>
        <Link
          to="/services"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Services</span>
        </Link>
      </div>
    );
  }

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.seo?.metaDescription || service.shortDescription,
    provider: {
      '@type': 'Organization',
      name: settings.companyName,
    },
    areaServed: 'Kolkata, West Bengal, India',
  };

  return (
    <>
      <SEOHead
        title={service.seo?.metaTitle || `${service.title} | ${settings.companyName}`}
        description={service.seo?.metaDescription || service.shortDescription}
        keywords={service.seo?.keywords}
        canonicalPath={`/services/${service.slug}`}
        ogImage={service.image}
        structuredData={serviceSchema}
      />

      <section className="bg-gradient-to-br from-[#061810] via-[#0B291C] to-[#113B28] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:text-[#ECFDF5] mb-6 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Services</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="w-12 h-12 rounded-xl bg-[#0B291C] border border-emerald-700 flex items-center justify-center text-[#34D399] mb-5">
                <ServiceIcon name={service.icon} className="w-6 h-6" />
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight">
                {service.title}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-emerald-100/85 leading-relaxed">
                {service.shortDescription}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#service-enquiry"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                >
                  <span>Request a Proposal</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/pricing"
                  className="px-6 py-3 text-sm font-semibold text-[#ECFDF5] border border-emerald-700 hover:border-[#34D399] rounded-lg transition-colors"
                >
                  View Pricing
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-emerald-800 bg-[#061810]">
                <SafeImage
                  src={service.image}
                  alt={service.title}
                  fallbackTitle={service.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#F2FBF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B291C]">
                How We Deliver This Service
              </h2>
              <div className="mt-4 space-y-4 text-base text-[#0B2418]/85 leading-relaxed">
                {service.description.split('\n\n').map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>

            {service.features.length > 0 && (
              <div className="pt-6 border-t border-emerald-200">
                <h3 className="font-display text-xl font-bold text-[#0B291C] mb-4">
                  Key Capabilities Included
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {service.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#0B2418]/85">
                      <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {service.deliverables && service.deliverables.length > 0 && (
              <div className="pt-6 border-t border-emerald-200">
                <h3 className="font-display text-xl font-bold text-[#0B291C] mb-4">
                  Standard Deliverables
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {service.deliverables.map((del, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-emerald-200 bg-[#E7F6EC] px-4 py-3 text-sm font-medium text-[#0B291C]"
                    >
                      {del}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div id="service-enquiry" className="lg:col-span-5">
            <div className="rounded-2xl border border-emerald-200 bg-[#E7F6EC] p-6 sm:p-7 sticky top-24">
              <h3 className="font-display text-xl font-bold text-[#0B291C]">
                Enquire About {service.title}
              </h3>
              <p className="mt-1.5 text-sm text-[#0B2418]/75 mb-5">
                Share your goals and we will send a tailored scope &amp; estimate.
              </p>
              <EnquiryFormBlock defaultService={service.title} compact />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
