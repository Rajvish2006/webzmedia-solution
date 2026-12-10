import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Phone, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { BrandLogo } from './BrandLogo';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/services', label: 'Services' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/blog', label: 'Blog' },
  { to: '/contact', label: 'Contact Us' },
];

export function Navbar() {
  const { settings } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cleanTel = settings.phone.replace(/[^\d+]/g, '');

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-[#ECF9F0]/95 backdrop-blur-md border-b border-emerald-200 shadow-xs'
          : 'bg-[#F2FBF5] border-b border-emerald-200/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark */}
        <Link to="/" className="shrink-0 focus-visible:outline-none">
          <BrandLogo variant="dark" />
        </Link>

        {/* Zone 2: Clean single-line navigation */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'text-[#0B291C] border-[#16A34A]'
                    : 'text-[#1E4732] border-transparent hover:text-[#0B291C] hover:border-emerald-300'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Direct contact & primary CTA */}
        <div className="hidden lg:flex items-center gap-5 shrink-0">
          <a
            href={`tel:${cleanTel}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B291C] hover:text-[#16A34A] transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
            <span>{settings.phone}</span>
          </a>
          <Link
            to="/enquiry"
            className="px-4 py-2 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            Enquire Now
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0B291C] hover:bg-emerald-100/70 transition-colors"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#F2FBF5] border-t border-emerald-200 px-4 py-5 space-y-4">
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-base font-medium transition-colors ${
                    isActive ? 'bg-[#DCFCE7] text-[#15803D]' : 'text-[#0B2418] hover:bg-[#E7F6EC]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="pt-3 border-t border-emerald-200 flex flex-col gap-3">
            <a
              href={`tel:${cleanTel}`}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#0B291C] tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              <span>{settings.phone}</span>
            </a>
            <Link
              to="/enquiry"
              className="w-full text-center px-4 py-2.5 text-sm font-semibold text-[#ECFDF5] bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
            >
              Enquire Now
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
