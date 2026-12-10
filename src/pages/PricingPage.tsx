import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { PricingPackage } from '../types';

function formatCurrency(amount: number, currency = 'INR') {
  if (currency === 'INR') return `₹${amount.toLocaleString('en-IN')}`;
  return `${currency} ${amount.toLocaleString()}`;
}

export function PricingPage() {
  const { settings } = useSettings();
  const [packages, setPackages] = useState<PricingPackage[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPricing()
      .then(setPackages)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    packages.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [packages]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return packages;
    return packages.filter((p) => p.category === selectedCategory);
  }, [packages, selectedCategory]);

  return (
    <>
      <SEOHead
        title={`Pricing & Packages | ${settings.companyName}`}
        description="Compare customizable pricing plans for Website Development, SEO Services, Meta & WhatsApp Marketing, and E-commerce stores in Kolkata."
        canonicalPath="/pricing"
      />

      <section className="bg-gradient-to-br from-[#061810] via-[#0B291C] to-[#113B28] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#34D399] mb-2">
            Pricing Plans
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight max-w-3xl">
            Flexible Digital Packages Built Around Your Scope
          </h1>
          <p className="mt-4 text-base sm:text-lg text-emerald-100/85 max-w-2xl leading-relaxed">
            Every business has different growth priorities. Use these packages as a clear starting benchmark or request a custom estimate.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#16A34A] text-[#ECFDF5] border-[#16A34A]'
                    : 'bg-[#092217]/80 text-emerald-100 border-emerald-800 hover:border-[#34D399]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#F2FBF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-96 rounded-xl border border-emerald-200 bg-[#E7F6EC] animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-[#E7F6EC] p-12 text-center">
              <p className="text-base text-[#0B2418]/80">
                No active pricing packages in this category yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((pkg) => {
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
                    className={`rounded-2xl bg-[#E7F6EC]/85 p-7 flex flex-col justify-between border ${
                      pkg.isPopular ? 'border-2 border-[#16A34A] shadow-sm' : 'border-emerald-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#28523D] mb-2">
                        <span>{pkg.category}</span>
                        {pkg.isPopular && (
                          <span className="font-semibold text-[#15803D]">Recommended</span>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#0B291C]">{pkg.title}</h2>
                      <p className="mt-2 text-sm text-[#0B2418]/75 leading-relaxed">
                        {pkg.description}
                      </p>

                      <div className="mt-6 pb-6 border-b border-emerald-200 flex items-baseline gap-2.5">
                        <span className="font-display text-3xl font-bold text-[#0B291C] tabular-nums">
                          {formatCurrency(displayPrice, pkg.currency)}
                        </span>
                        {hasDiscount && (
                          <span className="text-sm text-[#3E6B53] line-through tabular-nums">
                            {formatCurrency(pkg.price, pkg.currency)}
                          </span>
                        )}
                        <span className="text-xs text-[#28523D]">/ {pkg.duration}</span>
                      </div>

                      <ul className="mt-6 space-y-2.5 text-sm text-[#0B2418]/85">
                        {pkg.features.map((feat, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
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
                            : 'bg-[#0B291C] text-[#ECFDF5] hover:bg-[#16A34A]'
                        }`}
                      >
                        Enquire Now
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-12 rounded-2xl bg-[#0B291C] text-[#ECFDF5] px-6 py-7 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold">
                Looking for a Combined Web + Meta &amp; WhatsApp Retainer?
              </h2>
              <p className="mt-1 text-sm text-emerald-100/80">
                Tell us your exact pages, timeline, and monthly growth goals for a tailored proposal.
              </p>
            </div>
            <Link
              to="/enquiry"
              className="px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap shrink-0 text-center"
            >
              Request Custom Proposal
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
