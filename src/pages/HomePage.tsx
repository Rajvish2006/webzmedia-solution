import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Compass,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  Target,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { SEOHead } from '../components/SEOHead';
import { ServiceIcon } from '../components/ServiceIcon';
import { useSettings } from '../context/SettingsContext';

const AgencyStudioCanvas = lazy(() =>
  import('../components/three/AgencyStudioCanvas').then((m) => ({ default: m.AgencyStudioCanvas }))
);
import { api } from '../services/api';
import { BlogPost, PortfolioProject, PricingPackage, Service, Testimonial } from '../types';

const INDUSTRIES_SERVED = [
  'D2C E-Commerce',
  'Healthcare & Clinics',
  'B2B & Logistics',
  'Real Estate',
  'Education & Coaching',
  'Hospitality & Retail',
];

const WHY_CHOOSE_ITEMS = [
  {
    num: '01',
    title: 'Customized Solutions',
    text: 'Every layout, WhatsApp automation flow, and campaign structure is scoped to your market and customer journey rather than recycled templates.',
  },
  {
    num: '02',
    title: 'Affordable Pricing',
    text: 'Clear deliverables and modular packages built for Indian SMEs and growing brands without agency bloat.',
  },
  {
    num: '03',
    title: 'Experienced Team',
    text: 'Work directly with senior web developers, technical SEO specialists, and Meta media buyers based in Kolkata.',
  },
  {
    num: '04',
    title: 'Result-Oriented Strategies',
    text: 'Campaign decisions are anchored to qualified calls, WhatsApp leads, booked appointments, and cost-per-enquiry.',
  },
  {
    num: '05',
    title: 'Customer Support',
    text: 'Direct phone, WhatsApp, and email access when you need quick updates, troubleshooting, or campaign reviews.',
  },
  {
    num: '06',
    title: 'Quality Work',
    text: 'Clean code, tested mobile responsiveness, verified Meta CAPI events, and crisp visual craft across every touchpoint.',
  },
  {
    num: '07',
    title: 'On-Time Delivery',
    text: 'Structured milestones with clear weekly progress updates so launches and seasonal campaigns stay on schedule.',
  },
];

const WORK_PROCESS = [
  {
    step: '01',
    title: 'Understanding Your Requirements',
    text: 'We audit your current web presence, buyer personas, Meta/WhatsApp funnels, and revenue goals.',
    deliverable: 'Discovery brief, technical audit & competitor gap checklist',
    checkpoint: 'Initial strategy alignment call within 48 hours',
  },
  {
    step: '02',
    title: 'Planning & Strategy',
    text: 'We map out site architecture, WhatsApp automation trees, ad channels, and measurable KPI targets.',
    deliverable: 'Sitemap, chatbot flows, keyword roadmap & channel budget split',
    checkpoint: 'Written milestone sign-off before production begins',
  },
  {
    step: '03',
    title: 'Design & Development',
    text: 'Our designers and engineers build fast, responsive pages, Meta ad creatives, and API integrations.',
    deliverable: 'Interactive UI build, WhatsApp Cloud API & conversion tracking',
    checkpoint: 'Live staging preview URL for team review',
  },
  {
    step: '04',
    title: 'Testing & Optimization',
    text: 'We verify mobile speed, forms, GA4 & Meta Conversions API events, and cross-browser stability.',
    deliverable: 'Core Web Vitals pass, SSL, schema & spam-protection QA',
    checkpoint: 'Pre-launch checklist verification report',
  },
  {
    step: '05',
    title: 'Delivery & Support',
    text: 'After launch, we monitor performance, refine targeting, and handle ongoing maintenance.',
    deliverable: 'Production launch, admin training & monthly KPI review',
    checkpoint: 'Direct WhatsApp & phone support with our Kolkata team',
  },
];

function formatCurrency(amount: number, currency = 'INR') {
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
  return `${currency} ${amount.toLocaleString()}`;
}

export function HomePage() {
  const { settings } = useSettings();
  const [services, setServices] = useState<Service[]>([]);
  const [pricing, setPricing] = useState<PricingPackage[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioProject[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePricingCategory, setActivePricingCategory] = useState<string>('');
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getServices(),
      api.getPricing(),
      api.getPortfolio(),
      api.getTestimonials(),
      api.getBlogs(),
    ])
      .then(([srv, prc, pf, tst, blg]) => {
        if (!active) return;
        setServices(srv);
        setPricing(prc);
        setPortfolio(pf);
        setTestimonials(tst);
        setBlogs(blg);
        if (prc.length > 0) {
          setActivePricingCategory(prc[0].category);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pricingCategories = useMemo(() => {
    const seen = new Set<string>();
    pricing.forEach((p) => seen.add(p.category));
    return Array.from(seen);
  }, [pricing]);

  const visiblePackages = useMemo(() => {
    if (!activePricingCategory) return pricing.slice(0, 3);
    return pricing.filter((p) => p.category === activePricingCategory);
  }, [pricing, activePricingCategory]);

  const metaWhatsappServices = useMemo(
    () =>
      services.filter((s) =>
        /whatsapp|meta|facebook-instagram/i.test(`${s.slug} ${s.title}`)
      ),
    [services]
  );

  const hc = settings.homepageContent;
  const activeProcess = WORK_PROCESS[activeStepIdx] || WORK_PROCESS[0];
  const featuredServices = services.slice(0, 3);
  const remainingServices = services.slice(3);
  const cleanPhone = settings.phone.replace(/[^\d+]/g, '');
  const cleanWa = (settings.whatsappNumber || settings.phone).replace(/[^\d]/g, '');

  return (
    <>
      <SEOHead
        title={settings.seoSettings.defaultTitle}
        description={settings.seoSettings.defaultDescription}
        keywords={settings.seoSettings.keywords}
        canonicalPath="/"
        ogImage={hc.heroImage}
      />

      {/* Section 2: Flagship Emerald Hero with Interactive 3D Studio */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#114932] via-[#15593D] to-[#1D7350] text-[#ECFDF5]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[560px] h-[560px] rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(34,197,94,0.45) 0%, rgba(52,211,153,0.18) 45%, transparent 72%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-semibold tracking-wider uppercase text-[#6EE7B7] mb-3.5">
                Web, Meta Ads &amp; WhatsApp Growth Studio · Kolkata
              </p>
              <h1
                className="font-display font-bold text-[#ECFDF5] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.7rem)' }}
              >
                {hc.heroTitle}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-emerald-50/90 leading-relaxed max-w-xl">
                {hc.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg shadow-lg shadow-[#16A34A]/25 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Our Services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/enquiry"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#ECFDF5] border border-emerald-400/60 hover:border-[#6EE7B7] hover:bg-emerald-800/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get a Free Consultation</span>
                </Link>
              </div>

              <div className="mt-9 pt-6 border-t border-emerald-600/50 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-emerald-100/85">
                <span>Custom Web Architecture</span>
                <span aria-hidden="true">·</span>
                <span>WhatsApp &amp; Email Automation</span>
                <span aria-hidden="true">·</span>
                <span>Meta Funnels &amp; Brand Design</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 flex"
            >
              <Suspense
                fallback={
                  <div className="w-full min-h-[340px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-emerald-500/30 bg-[#15593D]">
                    <SafeImage
                      src={hc.heroImage}
                      alt="Webz Media Solution digital studio"
                      fallbackTitle="Webz Media Solution"
                      priority
                      className="w-full h-full object-cover"
                    />
                  </div>
                }
              >
                <AgencyStudioCanvas fallbackImage={hc.heroImage} />
              </Suspense>
            </motion.div>
          </div>

          {/* Full-width anchor strip */}
          <div className="mt-12 pt-8 border-t border-emerald-600/50 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#ECFDF5] tabular-nums">
                {services.length > 0 ? `${services.length}+` : '16+'}
              </p>
              <p className="mt-1 text-sm text-emerald-100/85">
                Web, Meta, WhatsApp &amp; Email Services
              </p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#ECFDF5] tabular-nums">
                5-Step
              </p>
              <p className="mt-1 text-sm text-emerald-100/85">Structured Delivery &amp; QA Workflow</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#4ADE80] tabular-nums">
                100%
              </p>
              <p className="mt-1 text-sm text-emerald-100/85">
                Mobile-First, SEO &amp; Meta CAPI Ready
              </p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#ECFDF5]">
                Kolkata &amp; PAN India
              </p>
              <p className="mt-1 text-sm text-emerald-100/85">
                Baguiati Studio &amp; Remote Partnerships
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Industries Served Strip */}
      <div className="bg-[#EBF8F0] border-b border-emerald-200 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#2F5E46] shrink-0">
            Industries We Partner With
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm font-medium text-[#143B28]">
            {INDUSTRIES_SERVED.map((sector, idx) => (
              <span key={sector} className="inline-flex items-center gap-6">
                <span>{sector}</span>
                {idx < INDUSTRIES_SERVED.length - 1 && (
                  <span className="hidden sm:inline text-emerald-300" aria-hidden="true">
                    /
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Section 3: About Webz Media Solution */}
      <section className="py-16 lg:py-24 bg-[#F6FCF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="relative flex-1 rounded-2xl overflow-hidden border border-emerald-200 bg-[#EBF8F0] min-h-[300px]">
                <SafeImage
                  src={hc.aboutImage}
                  alt="Webz Media Solution strategy and engineering team collaborating"
                  className="w-full h-full object-cover media-grade"
                  fallbackTitle="Webz Media Solution Team"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#114932]/45 via-transparent to-emerald-200/10"
                />
              </div>
              <div className="rounded-xl bg-[#165E40] text-[#ECFDF5] px-5 py-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs text-emerald-100/85">Kolkata Studio</div>
                    <div className="font-display text-sm font-semibold text-[#ECFDF5]">
                      Baguiati · Narayantala East
                    </div>
                  </div>
                </div>
                <Link
                  to="/contact"
                  className="text-xs font-semibold text-[#6EE7B7] hover:text-[#ECFDF5] whitespace-nowrap shrink-0 transition-colors"
                >
                  Book Office Visit
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                About {settings.companyName}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                {hc.aboutHeading}
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#2F5E46] leading-relaxed">
                {hc.aboutDescription}
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-emerald-200">
                <div className="rounded-xl border border-emerald-200 p-5 bg-[#EBF8F0]">
                  <div className="flex items-center gap-2 text-[#16A34A] mb-2">
                    <Target className="w-4 h-4" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#143B28]">Our Mission</h3>
                  </div>
                  <p className="text-sm text-[#2F5E46] leading-relaxed">{hc.aboutMission}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 p-5 bg-[#EBF8F0]">
                  <div className="flex items-center gap-2 text-[#16A34A] mb-2">
                    <Compass className="w-4 h-4" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#143B28]">Our Vision</h3>
                  </div>
                  <p className="text-sm text-[#2F5E46] leading-relaxed">{hc.aboutVision}</p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#15593D] hover:bg-[#16A34A] rounded-lg transition-colors"
                >
                  <span>Read More About Us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/portfolio"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#143B28] transition-colors"
                >
                  <span>Inspect Client Outcomes</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Meta & WhatsApp Solutions Spotlight */}
      {metaWhatsappServices.length > 0 && (
        <section className="py-14 lg:py-20 bg-[#E1F6EA] text-[#143B28] border-y border-emerald-300/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                  Meta &amp; WhatsApp Growth Suite
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                  Turn Facebook, Instagram &amp; WhatsApp Into Automated Sales Channels
                </h2>
                <p className="mt-3 text-base text-[#2F5E46]">
                  Capture high-intent enquiries directly in WhatsApp with Click-to-WhatsApp Meta funnels, Cloud API chatbots, and catalog commerce.
                </p>
              </div>
              <a
                href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                  `Hello ${settings.companyName}, I want to enquire about Meta & WhatsApp Automation services.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#052E16] bg-[#25D366] hover:bg-[#1EB954] rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Discuss on WhatsApp</span>
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {metaWhatsappServices.map((srv) => (
                <article
                  key={srv.id}
                  className="rounded-2xl border border-emerald-300/80 bg-[#F6FCF8] p-6 flex flex-col justify-between hover:border-[#16A34A] hover:shadow-sm transition-all"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-[#D9F3E3] border border-emerald-200 flex items-center justify-center text-[#15803D] mb-4">
                      <ServiceIcon name={srv.icon} className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#143B28] leading-snug">
                      {srv.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#2F5E46] leading-relaxed">
                      {srv.shortDescription}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-emerald-200/80 flex items-center justify-between">
                    <Link
                      to={`/services/${srv.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#143B28] transition-colors"
                    >
                      <span>View Scope</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`/enquiry?service=${encodeURIComponent(srv.title)}`}
                      className="text-xs font-medium text-[#2F5E46] hover:text-[#143B28]"
                    >
                      Get Quote
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Our Services — Bento Spotlight + Full Directory */}
      <section className="py-16 lg:py-24 bg-[#EBF8F0] border-b border-emerald-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                Full Service Directory
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                Our Digital Marketing &amp; Web Services
              </h2>
              <p className="mt-3 text-base text-[#2F5E46]">
                Full-stack web engineering, search visibility, Meta &amp; WhatsApp automation, email delivery systems, and brand design under one roof.
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143B28] hover:text-[#16A34A] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore All {services.length || 16} Services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-60 rounded-2xl bg-[#F6FCF8] border border-emerald-200 animate-pulse p-6"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-8">
              {/* Top 3 Flagship Featured Service Cards */}
              {featuredServices.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {featuredServices.map((srv, idx) => (
                    <article
                      key={srv.id}
                      className="group bg-[#F6FCF8] rounded-2xl border border-emerald-200 overflow-hidden flex flex-col justify-between hover:-translate-y-0.5 hover:border-[#16A34A]/70 hover:shadow-md transition-all duration-200"
                    >
                      <div>
                        <div className="aspect-[16/9] bg-[#15593D] relative overflow-hidden">
                          <SafeImage
                            src={srv.image || hc.heroImage}
                            alt={srv.title}
                            fallbackTitle={srv.title}
                            className="w-full h-full object-cover opacity-90 media-grade group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#114932]/65 via-[#15593D]/15 to-transparent"
                          />
                          <div className="absolute top-3 left-3 w-10 h-10 rounded-xl bg-[#15593D] text-[#ECFDF5] flex items-center justify-center border border-emerald-500/60">
                            <ServiceIcon name={srv.icon} className="w-5 h-5 text-[#6EE7B7]" />
                          </div>
                          <span className="absolute top-3 right-3 rounded-md bg-[#114932]/90 px-2 py-0.5 font-mono text-xs font-semibold text-[#ECFDF5] tabular-nums">
                            0{idx + 1}
                          </span>
                        </div>

                        <div className="p-6">
                          <h3 className="font-display text-xl font-bold text-[#143B28] leading-snug">
                            {srv.title}
                          </h3>
                          <p className="mt-2.5 text-sm text-[#2F5E46] leading-relaxed">
                            {srv.shortDescription}
                          </p>
                          {srv.features && srv.features.length > 0 && (
                            <ul className="mt-4 pt-4 border-t border-emerald-200/80 space-y-1.5 text-xs text-[#2F5E46]">
                              {srv.features.slice(0, 3).map((feat, fIdx) => (
                                <li key={fIdx} className="flex items-start gap-2">
                                  <Check
                                    className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className="px-6 pb-6 pt-3 border-t border-emerald-200/70 flex items-center justify-between">
                        <Link
                          to={`/services/${srv.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#143B28] transition-colors"
                        >
                          <span>Learn More</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          to={`/enquiry?service=${encodeURIComponent(srv.title)}`}
                          className="text-xs font-semibold text-[#143B28] hover:text-[#16A34A] transition-colors"
                        >
                          Request Quote
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Remaining Specialized Services Directory */}
              {remainingServices.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {remainingServices.map((srv, idx) => (
                    <article
                      key={srv.id}
                      className="group bg-[#F6FCF8] rounded-xl border border-emerald-200 p-6 flex flex-col justify-between hover:border-[#16A34A]/70 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <div className="w-10 h-10 rounded-lg bg-[#D9F3E3] border border-emerald-200 flex items-center justify-center text-[#15803D] group-hover:bg-[#16A34A] group-hover:text-[#ECFDF5] transition-colors">
                            <ServiceIcon name={srv.icon} className="w-5 h-5" />
                          </div>
                          <span className="font-mono text-xs text-[#47765E] tabular-nums">
                            {String(idx + 4).padStart(2, '0')}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#143B28] leading-snug">
                          {srv.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#2F5E46] leading-relaxed">
                          {srv.shortDescription}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-emerald-200/70 flex items-center justify-between">
                        <Link
                          to={`/services/${srv.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#143B28] transition-colors"
                        >
                          <span>Learn More</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          to={`/enquiry?service=${encodeURIComponent(srv.title)}`}
                          className="text-xs font-medium text-[#2F5E46] hover:text-[#143B28] transition-colors"
                        >
                          Get Quote
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 5: Why Choose Us — Asymmetric Studio Visual + 7 Pillars */}
      <section className="py-16 lg:py-24 bg-[#F6FCF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                  Why Choose Us
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                  Built for Long-Term Business Reliability
                </h2>
                <p className="mt-3 text-base text-[#2F5E46] leading-relaxed">
                  We work as an accountable digital growth partner—focused on durable code, transparent pricing, and enquiries that convert.
                </p>
              </div>

              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-emerald-200 bg-[#15593D]">
                <SafeImage
                  src="/src/assets/images/hero_agency_workspace_1796722607358.webp"
                  alt="Webz Media Solution engineering workstation"
                  fallbackTitle="Webz Media Solution Workspace"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="rounded-xl bg-[#186344] text-[#ECFDF5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#6EE7B7] font-semibold">Direct Kolkata Team</div>
                  <div className="text-sm font-medium text-emerald-50 mt-0.5">
                    Weekly reporting &amp; accountable milestones
                  </div>
                </div>
                <Link
                  to="/enquiry"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Book Strategy Call</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {WHY_CHOOSE_ITEMS.map((item, idx) => (
                <div
                  key={item.num}
                  className={`rounded-2xl border p-6 ${
                    idx === 0
                      ? 'sm:col-span-2 bg-[#165E40] text-[#ECFDF5] border-[#165E40]'
                      : 'bg-[#EBF8F0] border-emerald-200'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      idx === 0 ? 'text-[#6EE7B7]' : 'text-[#15803D]'
                    }`}
                  >
                    {item.num}.
                  </span>
                  <h3
                    className={`mt-2 font-display text-lg font-bold ${
                      idx === 0 ? 'text-[#ECFDF5]' : 'text-[#143B28]'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      idx === 0 ? 'text-emerald-50/90' : 'text-[#2F5E46]'
                    }`}
                  >
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Our Work / Portfolio */}
      <section className="py-16 lg:py-24 bg-[#134E36] text-[#ECFDF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7] mb-2">
                Our Work
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#ECFDF5] tracking-tight">
                Recent Client Projects &amp; Outcomes
              </h2>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6EE7B7] hover:text-[#ECFDF5] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore Full Portfolio</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {portfolio.slice(0, 4).map((project) => (
              <article
                key={project.id}
                className="group rounded-2xl border border-emerald-600/45 bg-[#196345] overflow-hidden flex flex-col hover:border-emerald-400 transition-colors"
              >
                <div className="relative aspect-[4/3] bg-[#0E3D2A] overflow-hidden">
                  <SafeImage
                    src={project.thumbnail}
                    alt={project.title}
                    fallbackTitle={project.title}
                    className="w-full h-full object-cover media-grade group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#114932]/55 via-transparent to-emerald-400/10"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-100/85 mb-2">
                      <span>{project.category}</span>
                      {project.outcomeMetric && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#4ADE80] font-semibold">{project.outcomeMetric}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#ECFDF5]">
                      {project.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-emerald-50/85 leading-relaxed line-clamp-3">
                      {project.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-emerald-600/40 flex items-center justify-between gap-4">
                    <Link
                      to={`/portfolio/${project.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ECFDF5] hover:text-[#6EE7B7] transition-colors"
                    >
                      <span>Project Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {project.projectUrl && (
                      <a
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-100/85 hover:text-[#ECFDF5] transition-colors"
                      >
                        <span>Live Site</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Interactive 5-Step Working Process */}
      <section className="py-16 lg:py-24 bg-[#F6FCF8] border-b border-emerald-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                How We Work
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                Our 5-Step Working Process
              </h2>
            </div>
            <p className="text-xs text-[#2F5E46]">Select any stage below to inspect deliverables</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {WORK_PROCESS.map((item, idx) => {
              const selected = idx === activeStepIdx;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveStepIdx(idx)}
                  className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#16A34A] bg-[#15593D] text-[#ECFDF5]'
                      : 'border-emerald-200 bg-[#EBF8F0] text-[#143B28] hover:border-emerald-400'
                  }`}
                >
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      selected ? 'text-[#6EE7B7]' : 'text-[#15803D]'
                    }`}
                  >
                    {item.step}.
                  </span>
                  <h3 className="mt-2 font-display text-base font-semibold leading-snug">
                    {item.title}
                  </h3>
                  <p
                    className={`mt-2 text-xs leading-relaxed ${
                      selected ? 'text-emerald-50/90' : 'text-[#2F5E46]'
                    }`}
                  >
                    {item.text}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-emerald-200 bg-[#EBF8F0] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-semibold text-[#15803D]">
                Stage {activeProcess.step} Deliverable
              </div>
              <div className="mt-1 font-display text-base font-bold text-[#143B28]">
                {activeProcess.deliverable}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#15803D]">Client Checkpoint</div>
              <div className="mt-1 font-display text-base font-bold text-[#143B28]">
                {activeProcess.checkpoint}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Pricing Plans */}
      <section className="py-16 lg:py-24 bg-[#EBF8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                Pricing Plans
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                Transparent, Customizable Packages
              </h2>
              <p className="mt-2 text-sm text-[#2F5E46]">
                Select a service category to inspect starting packages, or request a tailored quote.
              </p>
            </div>

            {pricingCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F6FCF8] border border-emerald-200 rounded-xl">
                {pricingCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActivePricingCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activePricingCategory === cat
                        ? 'bg-[#15593D] text-[#ECFDF5]'
                        : 'text-[#2F5E46] hover:text-[#143B28]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visiblePackages.map((pkg) => {
              const displayPrice =
                pkg.discountedPrice !== null && pkg.discountedPrice !== undefined
                  ? pkg.discountedPrice
                  : pkg.price;
              const hasDiscount =
                pkg.discountedPrice !== null &&
                pkg.discountedPrice !== undefined &&
                pkg.discountedPrice < pkg.price;

              return (
                <div
                  key={pkg.id}
                  className={`rounded-2xl bg-[#F6FCF8] p-7 flex flex-col justify-between border ${
                    pkg.isPopular ? 'border-2 border-[#16A34A] shadow-sm' : 'border-emerald-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#2F5E46] mb-2">
                      <span>{pkg.category}</span>
                      {pkg.isPopular && (
                        <span className="font-semibold text-[#15803D]">Recommended</span>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#143B28]">{pkg.title}</h3>
                    <p className="mt-2 text-sm text-[#2F5E46] leading-relaxed">
                      {pkg.description}
                    </p>

                    <div className="mt-6 pb-6 border-b border-emerald-200/80 flex items-baseline gap-2.5">
                      <span className="font-display text-3xl font-bold text-[#143B28] tabular-nums">
                        {formatCurrency(displayPrice, pkg.currency)}
                      </span>
                      {hasDiscount && (
                        <span className="text-sm text-[#47765E] line-through tabular-nums">
                          {formatCurrency(pkg.price, pkg.currency)}
                        </span>
                      )}
                      <span className="text-xs text-[#2F5E46]">/ {pkg.duration}</span>
                    </div>

                    <ul className="mt-6 space-y-2.5 text-sm text-[#2F5E46]">
                      {pkg.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <Check
                            className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8">
                    <Link
                      to={`/enquiry?service=${encodeURIComponent(pkg.category)}&package=${encodeURIComponent(pkg.title)}`}
                      className={`block w-full text-center px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                        pkg.isPopular
                          ? 'bg-[#16A34A] text-[#ECFDF5] hover:bg-[#15803D]'
                          : 'bg-[#15593D] text-[#ECFDF5] hover:bg-[#16A34A]'
                      }`}
                    >
                      Enquire Now
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 rounded-2xl bg-[#15593D] text-[#ECFDF5] px-6 py-6 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold">
                Need a Custom Scope Combining Web, Meta Ads &amp; WhatsApp Automation?
              </h3>
              <p className="mt-1 text-sm text-emerald-50/85">
                All packages are customizable through our Kolkata studio based on your exact pages, message volume, and timelines.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/pricing"
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#ECFDF5] border border-emerald-400/60 hover:border-[#6EE7B7] rounded-lg transition-colors whitespace-nowrap"
              >
                Compare All Packages
              </Link>
              <Link
                to="/enquiry"
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap"
              >
                Request Custom Quote
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Testimonials */}
      <section className="py-16 lg:py-24 bg-[#F6FCF8] border-t border-emerald-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
              Client Feedback
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
              What Businesses Say About Working With Us
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.slice(0, 4).map((item) => (
              <blockquote
                key={item.id}
                className="rounded-2xl border border-emerald-200 p-6 sm:p-7 bg-[#EBF8F0]/85 flex flex-col justify-between"
              >
                <div>
                  <div
                    className="flex items-center gap-1 text-amber-500 mb-4"
                    aria-label={`${item.rating} out of 5 stars`}
                  >
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-base text-[#143B28]/90 leading-relaxed">“{item.review}”</p>
                </div>

                <footer className="mt-6 pt-4 border-t border-emerald-200/80 flex items-center gap-3.5">
                  {item.profileImage ? (
                    <img
                      src={item.profileImage}
                      alt={item.customerName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-emerald-200"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#15593D] text-[#ECFDF5] font-display text-sm font-semibold flex items-center justify-center shrink-0">
                      {item.customerName
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                  )}
                  <div>
                    <div className="font-display text-sm font-semibold text-[#143B28]">
                      {item.customerName}
                    </div>
                    <div className="text-xs text-[#2F5E46]">
                      {item.role ? `${item.role}, ` : ''}
                      {item.companyName}
                    </div>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Section 10: Latest Blog Posts */}
      <section className="py-16 lg:py-24 bg-[#EBF8F0] border-t border-emerald-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                Insights
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143B28] tracking-tight">
                Latest Articles &amp; Guides
              </h2>
            </div>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143B28] hover:text-[#16A34A] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Read All Articles</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blogs.slice(0, 3).map((post) => (
              <article
                key={post.id}
                className="group rounded-2xl bg-[#F6FCF8] border border-emerald-200 overflow-hidden flex flex-col hover:border-[#16A34A]/60 transition-colors"
              >
                <Link
                  to={`/blog/${post.slug}`}
                  className="aspect-[4/3] block overflow-hidden bg-[#D9F3E3]"
                >
                  <SafeImage
                    src={post.featuredImage}
                    alt={post.title}
                    fallbackTitle={post.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </Link>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#2F5E46] mb-2">
                      <span>{post.author}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={post.publishedAt} className="tabular-nums">
                        {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </time>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#143B28] leading-snug">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="hover:text-[#16A34A] transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p className="mt-2.5 text-sm text-[#2F5E46] leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-emerald-200/70">
                    <Link
                      to={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#143B28] transition-colors"
                    >
                      <span>Read More</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 11: Flagship Emerald CTA Card */}
      <section className="py-16 lg:py-20 bg-[#F6FCF8] border-t border-emerald-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-[#114932] via-[#165E40] to-[#1F7552] text-[#ECFDF5] px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7] mb-3">
                Start Your Next Project
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {hc.ctaHeading}
              </h2>
              <p className="mt-4 text-base sm:text-lg text-emerald-50/90 leading-relaxed">
                {hc.ctaDescription}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3.5 shrink-0">
              <Link
                to="/enquiry"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg shadow-lg shadow-[#16A34A]/25 transition-colors whitespace-nowrap"
              >
                <span>Enquire Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#ECFDF5] border border-emerald-400/60 hover:border-[#6EE7B7] rounded-lg transition-colors whitespace-nowrap tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#6EE7B7]" aria-hidden="true" />
                <span>{settings.phone}</span>
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-emerald-100 hover:text-[#ECFDF5] transition-colors whitespace-nowrap"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
