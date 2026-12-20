import { useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  robots?: string;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SEOHead({
  title,
  description,
  keywords,
  canonicalPath,
  ogType = 'website',
  ogImage,
  robots,
  structuredData,
}: SEOHeadProps) {
  const { settings } = useSettings();

  useEffect(() => {
    const resolvedTitle = title || settings.seoSettings.defaultTitle || settings.companyName;
    const resolvedDesc = description || settings.seoSettings.defaultDescription;
    const resolvedKeywords = keywords || settings.seoSettings.keywords;
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${canonicalPath || window.location.pathname}`;

    document.title = resolvedTitle;
    setMetaTag('name', 'description', resolvedDesc);
    if (resolvedKeywords) setMetaTag('name', 'keywords', resolvedKeywords);

    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:title', resolvedTitle);
    setMetaTag('property', 'og:description', resolvedDesc);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:site_name', settings.companyName);
    if (ogImage) {
      const fullImg = ogImage.startsWith('http') ? ogImage : `${origin}${ogImage}`;
      setMetaTag('property', 'og:image', fullImg);
      setMetaTag('name', 'twitter:image', fullImg);
    }

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', resolvedTitle);
    setMetaTag('name', 'twitter:description', resolvedDesc);

    const existingRobots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (robots) {
      setMetaTag('name', 'robots', robots);
    } else if (existingRobots) {
      existingRobots.remove();
    }

    // Search Console verification
    if (settings.seoSettings.googleSearchConsoleTag) {
      setMetaTag('name', 'google-site-verification', settings.seoSettings.googleSearchConsoleTag);
    }

    // Canonical Link
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    // LocalBusiness Schema + Page-specific Schema
    const localBusinessSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: settings.companyName,
      url: origin,
      telephone: settings.phone,
      email: settings.email,
      description: resolvedDesc,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'CD-279, Narayantala East, Baguiati',
        addressLocality: 'Kolkata',
        addressRegion: 'West Bengal',
        postalCode: '700059',
        addressCountry: 'IN',
      },
    };

    const payload = structuredData
      ? Array.isArray(structuredData)
        ? [localBusinessSchema, ...structuredData]
        : [localBusinessSchema, structuredData]
      : [localBusinessSchema];

    const ssrLd = document.getElementById('webz-jsonld-ssr');
    if (ssrLd) ssrLd.remove();

    let ldScript = document.getElementById('webz-jsonld') as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'webz-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(payload);

    // Optional Google Analytics 4 injection if configured in Admin SEO Settings
    const gaId = settings.seoSettings.googleAnalyticsId?.trim();
    if (gaId && /^G-[A-Z0-9]+$/i.test(gaId) && !document.getElementById('webz-ga4-script')) {
      const s1 = document.createElement('script');
      s1.id = 'webz-ga4-script';
      s1.async = true;
      s1.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s1);

      const s2 = document.createElement('script');
      s2.id = 'webz-ga4-init';
      s2.src = '/ga-init.js';
      s2.setAttribute('data-ga-id', gaId);
      document.head.appendChild(s2);
    }
  }, [title, description, keywords, canonicalPath, ogType, ogImage, robots, structuredData, settings]);

  return null;
}
