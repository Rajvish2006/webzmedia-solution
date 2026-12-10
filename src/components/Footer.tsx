import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { settings } = useSettings();
  const cleanTel = settings.phone.replace(/[^\d+]/g, '');
  const year = new Date().getFullYear();

  const socialItems = [
    { name: 'Facebook', url: settings.socialLinks.facebook, Icon: Facebook },
    { name: 'Instagram', url: settings.socialLinks.instagram, Icon: Instagram },
    { name: 'YouTube', url: settings.socialLinks.youtube, Icon: Youtube },
  ];

  return (
    <footer className="bg-[#114932] text-emerald-50/90 border-t border-emerald-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Column 1: Company */}
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo variant="light" />
            </Link>
            <p className="text-sm leading-relaxed text-emerald-50/85">
              {settings.footerDescription}
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-display text-sm font-semibold text-[#ECFDF5] mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { to: '/', label: 'Home' },
                { to: '/about', label: 'About Us' },
                { to: '/services', label: 'Services' },
                { to: '/pricing', label: 'Pricing' },
                { to: '/portfolio', label: 'Portfolio' },
                { to: '/blog', label: 'Blog' },
                { to: '/contact', label: 'Contact Us' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-emerald-50/85 hover:text-[#6EE7B7] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Connect With Us */}
          <div>
            <h3 className="font-display text-sm font-semibold text-[#ECFDF5] mb-4">Connect With Us</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={`tel:${cleanTel}`}
                  className="inline-flex items-center gap-2.5 text-emerald-50/90 hover:text-[#ECFDF5] transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                  <span>{settings.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-2.5 text-emerald-50/90 hover:text-[#ECFDF5] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                  <span>{settings.email}</span>
                </a>
              </li>
            </ul>
            <div className="mt-5 flex items-center gap-3">
              {socialItems.map(({ name, url, Icon }) =>
                url ? (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    className="w-9 h-9 rounded-lg border border-emerald-600/60 bg-[#15593D] flex items-center justify-center text-emerald-50 hover:text-[#ECFDF5] hover:border-[#34D399] transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ) : (
                  <Link
                    key={name}
                    to="/contact"
                    title={`${name} profile link can be configured in Admin Settings`}
                    aria-label={name}
                    className="w-9 h-9 rounded-lg border border-emerald-600/50 bg-[#15593D]/80 flex items-center justify-center text-emerald-100/85 hover:text-[#ECFDF5] hover:border-emerald-400 transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </Link>
                )
              )}
            </div>
          </div>

          {/* Column 4: Address */}
          <div>
            <h3 className="font-display text-sm font-semibold text-[#ECFDF5] mb-4">Kolkata Office</h3>
            <div className="flex items-start gap-2.5 text-sm leading-relaxed text-emerald-50/90">
              <MapPin className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-1" aria-hidden="true" />
              <span>{settings.address}</span>
            </div>
            {settings.mapsUrl && (
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-xs font-medium text-[#6EE7B7] hover:text-[#ECFDF5] transition-colors underline underline-offset-4"
              >
                View on Google Maps
              </a>
            )}
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-emerald-700/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-100/80">
          <p>
            © {year} {settings.companyName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-[#ECFDF5] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-[#ECFDF5] transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link to="/refund-policy" className="hover:text-[#ECFDF5] transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
