import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Mail, MapPin, Phone, Target } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';

export function AboutPage() {
  const { settings } = useSettings();
  const hc = settings.homepageContent;

  return (
    <>
      <SEOHead
        title={`About Us | ${settings.companyName}`}
        description={`Learn about ${settings.companyName}, a digital marketing and website development agency in Baguiati, Kolkata delivering customized growth solutions.`}
        canonicalPath="/about"
      />

      <section className="bg-gradient-to-br from-[#061810] via-[#0B291C] to-[#113B28] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#34D399] mb-2">
            About {settings.companyName}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight max-w-3xl">
            A Kolkata Digital Agency Focused on Measurable Growth
          </h1>
          <p className="mt-4 text-base sm:text-lg text-emerald-100/85 max-w-2xl leading-relaxed">
            {hc.aboutDescription}
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-[#F2FBF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="flex-1 min-h-[340px] rounded-2xl overflow-hidden border border-emerald-200 bg-[#E7F6EC]">
                <SafeImage
                  src={hc.aboutImage}
                  alt="Webz Media Solution team in Kolkata"
                  fallbackTitle={settings.companyName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="grid grid-cols-3 gap-4 rounded-xl bg-[#0B291C] text-[#ECFDF5] p-5">
                <div>
                  <div className="font-display text-xl font-bold tabular-nums">15+</div>
                  <div className="text-xs text-emerald-200/75 mt-0.5">Core Services</div>
                </div>
                <div>
                  <div className="font-display text-xl font-bold text-[#25D366] tabular-nums">
                    5-Step
                  </div>
                  <div className="text-xs text-emerald-200/75 mt-0.5">QA &amp; Launch Process</div>
                </div>
                <div>
                  <div className="font-display text-xl font-bold">Kolkata</div>
                  <div className="text-xs text-emerald-200/75 mt-0.5">Baguiati Studio</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B291C]">
                  {hc.aboutHeading}
                </h2>
                <p className="mt-3 text-base text-[#0B2418]/85 leading-relaxed">
                  Based in Baguiati, Kolkata, {settings.companyName} partners with local enterprises, D2C brands, healthcare clinics, and B2B service providers across India. We combine practical full-stack web engineering with transparent search, Meta advertising, and WhatsApp automation—ensuring every asset we build turns visitors into real buyers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-emerald-200">
                <div className="rounded-xl border border-emerald-200 p-5 bg-[#E7F6EC]">
                  <div className="flex items-center gap-2 text-[#16A34A] mb-2">
                    <Target className="w-4 h-4" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#0B291C]">Our Mission</h3>
                  </div>
                  <p className="text-sm text-[#0B2418]/80 leading-relaxed">{hc.aboutMission}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 p-5 bg-[#E7F6EC]">
                  <div className="flex items-center gap-2 text-[#16A34A] mb-2">
                    <Compass className="w-4 h-4" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#0B291C]">Our Vision</h3>
                  </div>
                  <p className="text-sm text-[#0B2418]/80 leading-relaxed">{hc.aboutVision}</p>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 p-6 space-y-3 text-sm text-[#0B2418]/85 bg-[#E7F6EC]/70">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#16A34A] shrink-0 mt-1" />
                  <span>{settings.address}</span>
                </div>
                <div className="flex items-center gap-2.5 tabular-nums">
                  <Phone className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                    className="hover:text-[#16A34A]"
                  >
                    {settings.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <a href={`mailto:${settings.email}`} className="hover:text-[#16A34A]">
                    {settings.email}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/enquiry"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                >
                  <span>Start a Conversation</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B291C] hover:text-[#16A34A] transition-colors"
                >
                  <span>Explore Our Services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
