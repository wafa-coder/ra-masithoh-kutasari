import type { Post } from '../src/lib/types.js';

export const SCHOOL_COORDS = {
  latitude: -7.3945404,
  longitude: 108.8004317,
} as const;

export const INDEXNOW_KEY =
  process.env.INDEXNOW_KEY?.trim() || 'a7f3c91e4b824d0ea6c51f8e9b2d4701';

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

interface RouteMeta {
  title: string;
  description: string;
  keywords?: string;
  ogType?: 'website' | 'article';
  image?: string;
  robots?: string;
  breadcrumbName?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function toAbsoluteUrl(value: string | null | undefined, origin: string): string | undefined {
  if (!value || !value.trim()) return undefined;
  const clean = value.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${origin}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

function replaceOrInjectTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function getRouteMeta(
  pathname: string,
  schoolName: string,
  settings: Record<string, string>,
  origin: string,
  post?: Post | null,
): RouteMeta {
  const defaultImage = toAbsoluteUrl(settings.heroImage || settings.logoUrl, origin);

  if (pathname.startsWith('/admin')) {
    return {
      title: `Admin – ${schoolName}`,
      description: `Panel administrasi ${schoolName}.`,
      robots: 'noindex, nofollow',
      image: defaultImage,
    };
  }

  if (pathname.startsWith('/berita/')) {
    if (post) {
      return {
        title: `${post.title} – ${schoolName}`,
        description: post.summary || `Berita dan kegiatan terbaru dari ${schoolName}, Cipari, Cilacap.`,
        keywords: `${post.title}, berita ${schoolName}, kegiatan TK Cipari`,
        ogType: 'article',
        image: toAbsoluteUrl(post.coverImage, origin) || defaultImage,
        breadcrumbName: post.title,
      };
    }
    return {
      title: `Berita & Kegiatan – ${schoolName}`,
      description: `Berita, pengumuman, dan dokumentasi kegiatan ${schoolName} di Cipari, Cilacap.`,
      image: defaultImage,
      breadcrumbName: 'Berita',
    };
  }

  switch (pathname) {
    case '/profil':
      return {
        title: `Profil, Visi & Misi – ${schoolName}`,
        description: `Mengenal sejarah, visi, misi, dan identitas ${schoolName} (NPSN 69739617) di Desa Kutasari, Kec. Cipari, Kab. Cilacap.`,
        keywords: `profil ${schoolName}, visi misi RA Masyitoh Kutasari, NPSN 69739617`,
        image: defaultImage,
        breadcrumbName: 'Profil Sekolah',
      };
    case '/guru':
      return {
        title: `Tenaga Pendidik & Guru – ${schoolName}`,
        description: `Profil kepala sekolah dan dewan guru ramah anak di ${schoolName}, Kecamatan Cipari, Kabupaten Cilacap.`,
        keywords: `guru ${schoolName}, tenaga pendidik PAUD Cipari`,
        image: defaultImage,
        breadcrumbName: 'Tenaga Pendidik',
      };
    case '/program':
      return {
        title: `Program Pendidikan & Kurikulum Islami – ${schoolName}`,
        description: `Program pembelajaran Islami, pembiasaan akhlak mulia, hafalan doa, dan pengembangan karakter anak usia dini di ${schoolName}.`,
        keywords: `kurikulum TK Islam Cipari, program belajar ${schoolName}`,
        image: defaultImage,
        breadcrumbName: 'Program Pendidikan',
      };
    case '/berita':
      return {
        title: `Berita & Kegiatan Sekolah – ${schoolName}`,
        description: `Kabar terbaru, agenda, dan artikel kegiatan siswa ${schoolName} di Desa Kutasari, Cipari, Cilacap.`,
        keywords: `berita ${schoolName}, kegiatan PAUD Kutasari Cipari`,
        image: defaultImage,
        breadcrumbName: 'Berita & Kegiatan',
      };
    case '/galeri':
      return {
        title: `Galeri Kegiatan Anak – ${schoolName}`,
        description: `Dokumentasi foto kegiatan belajar, bermain, dan kreativitas peserta didik ${schoolName}, Cipari, Cilacap.`,
        keywords: `galeri foto ${schoolName}, dokumentasi TK Islam Cipari`,
        image: defaultImage,
        breadcrumbName: 'Galeri',
      };
    case '/pendaftaran':
      return {
        title: `PPDB & Pendaftaran Murid Baru – ${schoolName}`,
        description: `Informasi syarat, jadwal, biaya, dan formulir pendaftaran murid baru (PPDB) online di ${schoolName}, Desa Kutasari, Cipari, Cilacap.`,
        keywords: `PPDB ${schoolName}, daftar TK Islam Cipari, pendaftaran PAUD Kutasari Cilacap`,
        image: defaultImage,
        breadcrumbName: 'Pendaftaran (PPDB)',
      };
    case '/kontak':
      return {
        title: `Kontak, Alamat & Peta Lokasi – ${schoolName}`,
        description: `Alamat lengkap, nomor telepon/WhatsApp, jam layanan, dan peta Google Maps menuju ${schoolName} di Desa Kutasari, Cipari, Cilacap.`,
        keywords: `alamat ${schoolName}, lokasi TK Masyitoh Kutasari Cipari, kontak PAUD Cipari`,
        image: defaultImage,
        breadcrumbName: 'Kontak',
      };
    default:
      return {
        title: `${schoolName} – TK Islam & PAUD Ramah Anak di Cipari, Cilacap`,
        description:
          settings.heroSubtitle ||
          `Website resmi ${schoolName} (NPSN 69739617), Raudhatul Athfal / TK Islam ramah anak di Desa Kutasari, Kecamatan Cipari, Kabupaten Cilacap. Info profil, program Islami, guru, galeri, dan PPDB online.`,
        image: defaultImage,
      };
  }
}

function buildFaqSchema(schoolName: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Di mana lokasi ${schoolName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${schoolName} (NPSN 69739617) berlokasi di Desa Kutasari, Kecamatan Cipari, Kabupaten Cilacap, Jawa Tengah 53262.`,
        },
      },
      {
        '@type': 'Question',
        name: `Berapa usia minimal pendaftaran murid baru (PPDB) di ${schoolName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Pendaftaran murid baru dibuka untuk anak usia dini sekitar 4–6 tahun (Kelompok A dan Kelompok B) sesuai ketentuan Kementerian Agama.`,
        },
      },
      {
        '@type': 'Question',
        name: `Bagaimana cara mendaftar ke ${schoolName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Orang tua atau wali murid dapat mendaftar secara online melalui halaman Pendaftaran (PPDB) di website resmi ra-masyitoh-kutasari.web.id atau datang langsung ke sekolah pada jam kerja.`,
        },
      },
      {
        '@type': 'Question',
        name: `Apa fokus pembelajaran di ${schoolName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Pembelajaran berfokus pada pendidikan anak usia dini berbasis nilai-nilai Islam, pembiasaan akhlak mulia, hafalan surat pendek dan doa harian, serta stimulasi motorik dan kreativitas yang menyenangkan.`,
        },
      },
    ],
  };
}

export function injectSeoMeta(
  templateHtml: string,
  rawPathname: string,
  baseUrl: string,
  settings: Record<string, string>,
  post?: Post | null,
): string {
  const origin = baseUrl.replace(/\/+$/, '');
  const pathname = rawPathname === '/' ? '/' : rawPathname.replace(/\/+$/, '') || '/';
  const schoolName = settings.schoolName?.trim() || 'RA Masyitoh Kutasari';
  const meta = getRouteMeta(pathname, schoolName, settings, origin, post);
  const canonical = `${origin}${pathname}`;
  const fullKeywords = meta.keywords ? `${meta.keywords}, ${DEFAULT_KEYWORDS}` : DEFAULT_KEYWORDS;
  const robots = meta.robots || 'index, follow, max-image-preview:large';
  const ogType = meta.ogType || 'website';

  let html = templateHtml;
  html = replaceOrInjectTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  html = replaceOrInjectTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+name="keywords"[\s\S]*?\/?>/i,
    `<meta name="keywords" content="${escapeHtml(fullKeywords)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+name="robots"[\s\S]*?\/?>/i,
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+property="og:type"[\s\S]*?\/?>/i,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
  );
  html = replaceOrInjectTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
  );

  if (meta.image) {
    html = replaceOrInjectTag(
      html,
      /<meta\s+property="og:image"[\s\S]*?\/?>/i,
      `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    );
    html = replaceOrInjectTag(
      html,
      /<meta\s+name="twitter:image"[\s\S]*?\/?>/i,
      `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
    );
  }

  if (pathname.startsWith('/admin')) {
    return html;
  }

  const sameAs = [settings.instagramUrl, settings.facebookUrl, settings.youtubeUrl].filter(
    (u): u is string => Boolean(u && u.trim()),
  );
  const schoolSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Preschool',
    name: schoolName,
    alternateName: ['RA Masithoh Kutasari', 'Raudhatul Athfal Masyitoh Kutasari', 'TK Islam Kutasari'],
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'NPSN',
      value: '69739617',
    },
    description: meta.description,
    url: origin,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: SCHOOL_COORDS.latitude,
      longitude: SCHOOL_COORDS.longitude,
    },
  };
  if (meta.image) schoolSchema.image = meta.image;
  const phone = settings.phone || settings.whatsapp;
  if (phone) schoolSchema.telephone = phone;
  if (settings.email) schoolSchema.email = settings.email;
  if (settings.address) {
    schoolSchema.address = {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      addressLocality: 'Kutasari, Cipari',
      addressRegion: 'Kabupaten Cilacap, Jawa Tengah',
      postalCode: '53262',
      addressCountry: 'ID',
    };
  }
  if (settings.mapsUrl) schoolSchema.hasMap = settings.mapsUrl;
  if (sameAs.length) schoolSchema.sameAs = sameAs;

  const extraSchemas: unknown[] = [];

  if (pathname !== '/' && meta.breadcrumbName) {
    const items: Array<Record<string, unknown>> = [
      { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${origin}/` },
    ];
    if (pathname.startsWith('/berita/')) {
      items.push({ '@type': 'ListItem', position: 2, name: 'Berita & Kegiatan', item: `${origin}/berita` });
      items.push({ '@type': 'ListItem', position: 3, name: meta.breadcrumbName, item: canonical });
    } else {
      items.push({ '@type': 'ListItem', position: 2, name: meta.breadcrumbName, item: canonical });
    }
    extraSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items,
    });
  }

  if (pathname === '/' || pathname === '/pendaftaran') {
    extraSchemas.push(buildFaqSchema(schoolName));
  }

  if (pathname.startsWith('/berita/') && post) {
    extraSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: post.title,
      description: post.summary || meta.description,
      url: canonical,
      ...(meta.image ? { image: [meta.image] } : {}),
      datePublished: post.publishedAt || post.createdAt,
      dateModified: post.updatedAt || post.publishedAt || post.createdAt,
      author: { '@type': 'Organization', name: schoolName },
      publisher: { '@type': 'Organization', name: schoolName, url: origin },
    });
  }

  const ldScripts = [
    `<script id="ra-masithoh-ld-json" type="application/ld+json">${safeJsonLd(schoolSchema)}</script>`,
    extraSchemas.length
      ? `<script id="ra-masyitoh-extra-ld-json" type="application/ld+json">${safeJsonLd(extraSchemas)}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  return html.replace('</head>', `    ${ldScripts}\n  </head>`);
}

export async function notifyIndexNow(baseUrl: string, urlList: string[]): Promise<void> {
  if (!urlList.length) return;
  try {
    const origin = baseUrl.replace(/\/+$/, '');
    const host = new URL(origin).host;
    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (err) {
    console.warn('IndexNow ping skipped/failed:', err instanceof Error ? err.message : err);
  }
}

