import { useSettings } from '../context/SettingsContext';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
}

export function BrandLogo({ variant = 'dark' }: BrandLogoProps) {
  const { settings } = useSettings();

  if (settings.logo) {
    return (
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <img
          src={settings.logo}
          alt={settings.companyName}
          referrerPolicy="no-referrer"
          className="h-8 w-auto max-w-[160px] object-contain"
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="7" fill={variant === 'light' ? '#16A34A' : '#15593D'} />
        <path
          d="M7.5 11L11.2 21.5L16 13.2L20.8 21.5L24.5 11"
          stroke="#ECFDF5"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24.5" cy="11" r="1.9" fill="#25D366" />
      </svg>
      <span
        className={`font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${
          variant === 'light' ? 'text-[#ECFDF5]' : 'text-[#143B28]'
        }`}
      >
        {settings.companyName}
      </span>
    </span>
  );
}
