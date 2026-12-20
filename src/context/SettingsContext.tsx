import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { WebsiteSettings } from '../types';

const defaultSettings: WebsiteSettings = {
  id: 'site-settings',
  companyName: 'Webz Media Solution',
  logo: '',
  phone: '+91 9330187707',
  whatsappNumber: '+919330187707',
  email: 'info@webzmedia.co.in',
  address: 'CD-279, Narayantala East, Baguiati, Kolkata, West Bengal – 700059, India',
  mapsUrl: 'https://maps.google.com/?q=CD-279,+Narayantala+East,+Baguiati,+Kolkata,+West+Bengal+700059',
  footerDescription:
    'A Kolkata-based digital marketing and website development agency building fast, search-ready websites and measurable acquisition campaigns for growing businesses.',
  socialLinks: {
    facebook: '',
    instagram: '',
    youtube: '',
  },
  homepageContent: {
    heroTitle: 'Grow Your Business With Smart Digital Solutions',
    heroSubtitle:
      'We at Webz Media Solution promise to deliver customized, optimized, and cost-effective Digital Marketing and Website Design Services to our clients.',
    heroImage: '/src/assets/images/hero_agency_workspace_1796722607358.webp',
    aboutHeading: 'Who We Are',
    aboutDescription:
      'Webz Media Solution is a digital solutions agency committed to helping businesses grow through innovative digital marketing, creative website design, and result-oriented online strategies.',
    aboutMission:
      'To make clean web engineering, transparent search marketing, and conversion-focused campaigns accessible and measurable for Indian and global businesses.',
    aboutVision:
      'To be the long-term digital partner businesses trust when turning their website into a reliable source of qualified enquiries and revenue.',
    aboutImage: '/src/assets/images/about_team_collaboration_1796722608834.webp',
    ctaHeading: 'Ready to Grow Your Business Online?',
    ctaDescription:
      "Let's discuss your business goals and create the right digital strategy for your success.",
  },
  seoSettings: {
    defaultTitle: 'Webz Media Solution — Digital Marketing & Website Design Agency in Kolkata',
    defaultDescription:
      'Webz Media Solution delivers customized, optimized, and cost-effective Digital Marketing, SEO, E-commerce, and Website Design Services in Kolkata.',
    keywords:
      'Digital Marketing Agency in Kolkata, Website Design Company in Kolkata, SEO Services in Kolkata, Website Development Services, Social Media Marketing Agency',
    googleAnalyticsId: '',
    googleSearchConsoleTag: '',
  },
  updatedAt: '',
};

interface SettingsContextValue {
  settings: WebsiteSettings;
  loading: boolean;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: defaultSettings,
  loading: true,
  refreshSettings: async () => {},
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<WebsiteSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch {
      // Keep default settings if network call fails briefly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
