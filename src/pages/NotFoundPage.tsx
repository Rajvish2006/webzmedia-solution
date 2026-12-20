import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';

export function NotFoundPage() {
  const { settings } = useSettings();

  return (
    <>
      <SEOHead
        title={`Page Not Found | ${settings.companyName}`}
        description="The page you requested could not be found."
        robots="noindex, nofollow"
      />
      <section className="py-24 lg:py-32 bg-[#F6FCF8]">
        <div className="max-w-xl mx-auto px-4 text-center">
          <p className="font-mono text-sm font-semibold text-[#16A34A]">404</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#143B28]">
            This Page Could Not Be Found
          </h1>
          <p className="mt-3 text-base text-[#2F5E46]">
            The link may have moved or been updated. Explore our services or return to the homepage.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return Home</span>
            </Link>
            <Link
              to="/services"
              className="px-5 py-2.5 text-sm font-semibold text-[#143B28] border border-emerald-300 hover:border-[#143B28] rounded-lg transition-colors"
            >
              Browse Services
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
