import { useEffect } from 'react';
import { useSchool } from '../context/SchoolContext';

interface MetaOptions {
  title: string;
  description: string;
  schoolName?: string;
  keywords?: string;
}

const DEFAULT_KEYWORDS = [
  'RA Masyitoh Kutasari',
  'RA Masithoh Kutasari',
  'Raudhatul Athfal Kutasari',
  'TK Islam Kutasari',
  'TK Cipari',
  'RA Cipari',
  'PAUD Cipari',
  'TK Islam Cilacap',
  'RA Cilacap',
  'PAUD Cilacap',
  'sekolah anak usia dini Cipari',
  'PPDB RA Masyitoh Kutasari',
  'pendaftaran TK Cipari Cilacap',
  'pendidikan anak usia dini Islami',
  'NPSN 69739617',
].join(', ');

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel: string, href: string, hreflang?: string) {
  const selector = `link[rel="${rel}"]${hreflang ? `[hreflang="${hreflang}"]` : ''}`;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function toAbsolute(value: string | null | undefined, origin: string): string | undefined {
  if (!value || !value.trim()) return undefined;
  const clean = value.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${origin}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

export function useDocumentMeta({ title, description, schoolName, keywords }: MetaOptions) {
  const { settings } = useSchool();

  useEffect(() => {
    const origin = (__SITE_URL__ || window.location.origin).replace(/\/+$/, '');
    const canonical = `${origin}${window.location.pathname}`;
    const image = toAbsolute(settings?.heroImage || settings?.logoUrl, origin);

    document.title = title;
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'keywords', keywords ? `${keywords}, ${DEFAULT_KEYWORDS}` : DEFAULT_KEYWORDS);
    setMetaTag('name', 'robots', 'index, follow, max-image-preview:large');
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:locale', 'id_ID');
    setMetaTag('property', 'og:site_name', 'RA Masyitoh Kutasari');
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonical);
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    if (image) {
      setMetaTag('property', 'og:image', image);
      setMetaTag('name', 'twitter:image', image);
    }

    setLink('canonical', canonical);
    setLink('alternate', canonical, 'id');
    setLink('alternate', canonical, 'x-default');

    const name = schoolName || settings?.schoolName;
    if (name) {
      const sameAs = [settings?.instagramUrl, settings?.facebookUrl, settings?.youtubeUrl]
        .filter((url): url is string => Boolean(url && url.trim()));
      const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Preschool',
        name,
        alternateName: ['RA Masithoh Kutasari', 'Raudhatul Athfal Masyitoh Kutasari', 'TK Islam Kutasari'],
        identifier: {
          '@type': 'PropertyValue',
          propertyID: 'NPSN',
          value: '69739617',
        },
        description,
        url: origin,
        geo: {
          '@type': 'GeoCoordinates',
          latitude: -7.3945404,
          longitude: 108.8004317,
        },
      };
      if (image) schema.image = image;
      const phone = settings?.phone || settings?.whatsapp;
      if (phone) schema.telephone = phone;
      if (settings?.email) schema.email = settings.email;
      if (settings?.address) {
        schema.address = {
          '@type': 'PostalAddress',
          streetAddress: settings.address,
          addressLocality: 'Kutasari, Cipari',
          addressRegion: 'Kabupaten Cilacap, Jawa Tengah',
          postalCode: '53262',
          addressCountry: 'ID',
        };
      }
      if (settings?.mapsUrl) schema.hasMap = settings.mapsUrl;
      if (sameAs.length) schema.sameAs = sameAs;

      const ldId = 'ra-masithoh-ld-json';
      let script = document.getElementById(ldId) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = ldId;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(schema);
    }
  }, [title, description, schoolName, keywords, settings]);
}
