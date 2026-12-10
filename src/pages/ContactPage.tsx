import { Mail, MapPin, Phone, ExternalLink } from 'lucide-react';
import { EnquiryFormBlock } from '../components/EnquiryFormBlock';
import { SEOHead } from '../components/SEOHead';
import { useSettings } from '../context/SettingsContext';

export function ContactPage() {
  const { settings } = useSettings();
  const cleanPhone = settings.phone.replace(/[^\d+]/g, '');

  return (
    <>
      <SEOHead
        title={`Contact Us | ${settings.companyName}`}
        description={`Contact ${settings.companyName} in Baguiati, Kolkata. Call ${settings.phone} or email ${settings.email} for website design and digital marketing enquiries.`}
        canonicalPath="/contact"
      />

      <section className="bg-gradient-to-br from-[#114932] via-[#15593D] to-[#1D7350] text-[#ECFDF5] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7] mb-2">
            Contact Us
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#ECFDF5] tracking-tight max-w-3xl">
            Let’s Talk About Your Website &amp; Digital Growth
          </h1>
          <p className="mt-4 text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed">
            Reach us by phone, email, or visit our Baguiati, Kolkata studio—or send your requirements directly using the form below.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#F6FCF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-emerald-200 p-7 bg-[#EBF8F0] space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#143B28]">Direct Contact</h2>
                <p className="mt-1 text-sm text-[#2F5E46]">Monday to Saturday · 10:00 AM – 7:00 PM IST</p>
              </div>

              <div className="space-y-4 text-sm">
                <a
                  href={`tel:${cleanPhone}`}
                  className="flex items-start gap-3 text-[#143B28] hover:text-[#16A34A] transition-colors"
                >
                  <Phone className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Phone</div>
                    <div className="tabular-nums text-[#2F5E46]">{settings.phone}</div>
                  </div>
                </a>

                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-start gap-3 text-[#143B28] hover:text-[#16A34A] transition-colors"
                >
                  <Mail className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Email</div>
                    <div className="text-[#2F5E46]">{settings.email}</div>
                  </div>
                </a>

                <div className="flex items-start gap-3 text-[#143B28]">
                  <MapPin className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Office Address</div>
                    <div className="text-[#2F5E46] leading-relaxed">{settings.address}</div>
                    {settings.mapsUrl && (
                      <a
                        href={settings.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#16A34A] hover:underline"
                      >
                        <span>Open in Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-emerald-200 p-6 sm:p-8 bg-[#EBF8F0]">
              <h2 className="font-display text-2xl font-bold text-[#143B28] mb-2">Send Us a Message</h2>
              <p className="text-sm text-[#2F5E46] mb-6">
                Fill in your details and our team will respond within one business day.
              </p>
              <EnquiryFormBlock />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
