import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { ServiceIcon } from '../components/ServiceIcon';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { Service } from '../types';

export function ServicesPage() {
  const { settings } = useSettings();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getServices()
      .then(setServices)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEOHead
        title={`Digital Marketing, Meta & WhatsApp Services | ${settings.companyName}`}
        description="Explore all services offered by Webz Media Solution: custom website design, e-commerce, SEO, Meta Click-to-WhatsApp funnels, WhatsApp Business API automation, and branding."
        canonicalPath="/services"
      />

      <section className="bg-gradient-to-br from-[#114932] via-[#15593D] to-[#1D7350] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7] mb-2">
            Our Services
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight max-w-3xl">
            Digital, Meta, Email &amp; Creative Services Engineered for Real Growth
          </h1>
          <p className="mt-4 text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed">
            From responsive corporate websites and e-commerce stores to local SEO, Meta Click-to-WhatsApp ads, email marketing automation, and DaVinci Resolve video colour grading.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20 botanical-grade">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-56 rounded-2xl border border-emerald-200 bg-[#EBF8F0] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((srv, idx) => (
                <article
                  key={srv.id}
                  className="group rounded-2xl border border-emerald-200 bg-[#EBF8F0]/90 p-6 flex flex-col justify-between hover:-translate-y-0.5 hover:border-[#16A34A] transition-all duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="w-11 h-11 rounded-xl bg-[#D9F3E3] border border-emerald-200 flex items-center justify-center text-[#15803D] group-hover:bg-[#16A34A] group-hover:text-[#ECFDF5] transition-colors">
                        <ServiceIcon name={srv.icon} className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs text-[#47765E] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#143B28]">{srv.title}</h2>
                    <p className="mt-2.5 text-sm text-[#2F5E46] leading-relaxed">
                      {srv.shortDescription}
                    </p>
                    {srv.features.length > 0 && (
                      <ul className="mt-4 space-y-1.5 text-xs text-[#2F5E46]">
                        {srv.features.slice(0, 3).map((f, i) => (
                          <li key={i} className="truncate">
                            • {f}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-emerald-200/80 flex items-center justify-between">
                    <Link
                      to={`/services/${srv.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#143B28]"
                    >
                      <span>Learn More</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`/enquiry?service=${encodeURIComponent(srv.title)}`}
                      className="text-xs font-medium text-[#143B28] hover:text-[#16A34A]"
                    >
                      Get Quote
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
