import { MessageCircle, Phone } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export function FloatingContact() {
  const { settings } = useSettings();
  const cleanPhone = settings.phone.replace(/[^\d+]/g, '');
  const cleanWa = (settings.whatsappNumber || settings.phone).replace(/[^\d]/g, '');
  const prefilledMessage = encodeURIComponent(
    `Hello ${settings.companyName}, I would like to discuss a website, Meta Ads, or WhatsApp automation requirement.`
  );

  return (
    <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2.5">
      <a
        href={`tel:${cleanPhone}`}
        aria-label={`Call ${settings.companyName}`}
        className="w-11 h-11 rounded-full bg-[#15593D] text-[#ECFDF5] shadow-lg border border-emerald-500/60 flex items-center justify-center hover:bg-[#16A34A] transition-colors"
      >
        <Phone className="w-4 h-4" />
      </a>
      <a
        href={`https://wa.me/${cleanWa}?text=${prefilledMessage}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="h-11 px-4 rounded-full bg-[#25D366] text-[#052E16] shadow-lg flex items-center gap-2 text-sm font-semibold hover:bg-[#1EB954] transition-colors whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
