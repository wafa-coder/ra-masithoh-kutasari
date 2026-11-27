import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  clearSessionCookie,
  createRateLimiter,
  createSession,
  deleteSession,
  getAdminFromRequest,
  getClientIp,
  getTokensFromRequest,
  hashPassword,
  passesCsrfCheck,
  requireAdmin,
  revokeOtherSessions,
  setSessionCookie,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import {
  db,
  getAdminCount,
  getAllSettings,
  initSchema,
  queryAll,
  queryOne,
  seedPlaceholderContentIfEmpty,
  updateSettings,
} from './server/db';
import { sanitizeRichText } from './server/sanitize';
import {
  deleteUploadedImageIfLocal,
  ensureUploadsDir,
  saveUploadedImage,
  uploadMiddleware,
  UPLOADS_DIR,
} from './server/upload';
import {
  albumSchema,
  bootstrapAdminSchema,
  changePasswordSchema,
  isRegistrationEnabled,
  isSafeUrl,
  loginSchema,
  photoUpdateSchema,
  postSchema,
  registrationSchema,
  registrationStatusSchema,
  registrationsToCsv,
  slugify,
  teacherSchema,
} from './src/lib/validators';
import type { AdminUser, Album, Photo, Post, Registration, SiteSettings, Teacher } from './src/lib/types';
import { injectSeoMeta, notifyIndexNow, INDEXNOW_KEY } from './server/seo';

initSchema();
seedPlaceholderContentIfEmpty();
ensureUploadsDir();

// Optional automatic seed if ADMIN_EMAIL & ADMIN_INITIAL_PASSWORD are provided via environment
if (
  getAdminCount() === 0 &&
  process.env.ADMIN_EMAIL &&
  process.env.ADMIN_INITIAL_PASSWORD &&
  process.env.ADMIN_INITIAL_PASSWORD.length >= 8
) {
  db.prepare(
    'INSERT INTO admins (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
  ).run(
    'Admin Sekolah',
    process.env.ADMIN_EMAIL.trim().toLowerCase(),
    hashPassword(process.env.ADMIN_INITIAL_PASSWORD),
    new Date().toISOString(),
  );
}

const loginLimiter = createRateLimiter(5, 15 * 60 * 1000);
const loginAccountLimiter = createRateLimiter(10, 15 * 60 * 1000);
const registrationLimiter = createRateLimiter(5, 15 * 60 * 1000);

function formatZodErrors(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

function makeUniqueSlug(baseSlug: string, excludePostId?: number): string {
  const clean = slugify(baseSlug) || `berita-${Date.now()}`;
  let candidate = clean;
  let counter = 2;
  while (true) {
    const existing = excludePostId
      ? (db.prepare('SELECT id FROM posts WHERE slug = ? AND id != ?').get(candidate, excludePostId) as
          | { id: number }
          | undefined)
      : (db.prepare('SELECT id FROM posts WHERE slug = ?').get(candidate) as { id: number } | undefined);
    if (!existing) return candidate;
    candidate = `${clean}-${counter}`;
    counter += 1;
  }
}

function escapeXml(value: string): string {
  const entities: Record<string, string> = {
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
  };
  return value.replace(/[<>&"']/g, (char) => entities[char]);
}

function getBaseUrl(): string {
  const configured = process.env.APP_URL;
  if (configured && configured !== 'MY_APP_URL' && configured !== 'http://localhost:3000') {
    return configured.replace(/\/+$/, '');
  }
  // Never derive the public origin from request headers: a caller-controlled
  // Host/X-Forwarded-* would otherwise choose the URLs crawlers publish.
  return `http://localhost:${process.env.PORT || 3000}`;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Serve uploaded images safely
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      next();
    },
    express.static(UPLOADS_DIR),
  );

  // SEO: robots.txt, llms.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl();
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        '# AI Crawlers',
        'User-agent: Google-Extended',
        'Allow: /',
        '',
        'User-agent: Googlebot',
        'Allow: /',
        '',
        'User-agent: GPTBot',
        'Allow: /',
        '',
        'User-agent: ChatGPT-User',
        'Allow: /',
        '',
        'User-agent: Bingbot',
        'Allow: /',
        '',
        'User-agent: PerplexityBot',
        'Allow: /',
        '',
        `Sitemap: ${escapeXml(baseUrl)}/sitemap.xml`,
        '',
      ].join('\n'),
    );
  });

  // llms.txt — AI-friendly site summary (https://llmstxt.org)
  app.get('/llms.txt', (_req, res) => {
    const settings = getAllSettings() as unknown as Record<string, string>;
    const schoolName = settings.schoolName?.trim() || 'RA Masyitoh Kutasari';
    const baseUrl = getBaseUrl();
    res.type('text/plain').send(
      [
        `# ${schoolName}`,
        '',
        `> ${schoolName} (NPSN 69739617) adalah satuan pendidikan Raudhatul Athfal / Taman Kanak-Kanak Islam di Desa Kutasari, Kecamatan Cipari, Kabupaten Cilacap, Jawa Tengah 53262.`,
        `> Website resmi: ${baseUrl}`,
        '',
        '## Halaman Utama',
        '',
        `- [Beranda](${baseUrl}/)`,
        `- [Profil, Visi & Misi](${baseUrl}/profil)`,
        `- [Tenaga Pendidik & Guru](${baseUrl}/guru)`,
        `- [Program Pendidikan](${baseUrl}/program)`,
        `- [Berita & Kegiatan](${baseUrl}/berita)`,
        `- [Galeri Kegiatan](${baseUrl}/galeri)`,
        `- [Pendaftaran Murid Baru (PPDB)](${baseUrl}/pendaftaran)`,
        `- [Kontak & Lokasi](${baseUrl}/kontak)`,
        '',
        '## Informasi Penting',
        '',
        '- Nama resmi: RA Masyitoh Kutasari (juga dikenal sebagai RA Masithoh Kutasari)',
        '- NPSN: 69739617',
        '- Jenjang: Raudhatul Athfal (setara TK/PAUD) di bawah Kementerian Agama',
        `- Alamat: ${settings.address || 'Desa Kutasari, Kec. Cipari, Kab. Cilacap, Jawa Tengah 53262'}`,
        '- Fokus: Pendidikan anak usia dini berbasis nilai-nilai Islam, pembiasaan akhlak mulia, hafalan surat pendek dan doa harian',
        '- Kelompok: A (usia 4-5 tahun) dan B (usia 5-6 tahun)',
        '',
      ].join('\n'),
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl();
    const staticRoutes = ['', '/profil', '/guru', '/program', '/berita', '/galeri', '/pendaftaran', '/kontak'];
    const posts = db
      .prepare("SELECT slug, updated_at as updatedAt FROM posts WHERE status = 'PUBLISHED' ORDER BY published_at DESC")
      .all() as Array<{ slug: string; updatedAt: string }>;

    const urls = [
      ...staticRoutes.map(
        (route) => `  <url>\n    <loc>${escapeXml(`${baseUrl}${route || '/'}`)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${route ? '0.8' : '1.0'}</priority>\n  </url>`,
      ),
      ...posts.map(
        (p) =>
          `  <url>\n    <loc>${escapeXml(`${baseUrl}/berita/${encodeURIComponent(p.slug)}`)}</loc>\n    <lastmod>${new Date(p.updatedAt).toISOString().split('T')[0]}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
      ),
    ];

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
      );
  });

  // IndexNow key verification file
  app.get(`/${INDEXNOW_KEY}.txt`, (_req, res) => {
    res.type('text/plain').send(INDEXNOW_KEY);
  });

  // ---------------- PUBLIC API ----------------
  app.get('/api/public/bootstrap', (_req, res) => {
    try {
      const settings = getAllSettings();
      const teachers = queryAll<Teacher>(
        'SELECT id, name, role, bio, photo, sort_order as sortOrder, created_at as createdAt FROM teachers ORDER BY sort_order ASC, id ASC',
      );
      const posts = queryAll<Post>(
        `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
         FROM posts WHERE status = 'PUBLISHED' ORDER BY published_at DESC, id DESC LIMIT 3`,
      );
      const photos = queryAll<Photo>(
        `SELECT p.id, p.album_id as albumId, a.title as albumTitle, p.url, p.caption, p.created_at as createdAt
         FROM photos p LEFT JOIN albums a ON a.id = p.album_id
         ORDER BY p.id DESC LIMIT 6`,
      );
      res.json({ settings, teachers, posts, photos });
    } catch (error) {
      console.error('Error in /api/public/bootstrap:', error);
      res.status(500).json({ error: 'Gagal memuat data sekolah.' });
    }
  });

  app.get('/api/public/settings', (_req, res) => {
    try {
      res.json({ settings: getAllSettings() });
    } catch {
      res.status(500).json({ error: 'Gagal memuat pengaturan sekolah.' });
    }
  });

  app.get('/api/public/teachers', (_req, res) => {
    try {
      const teachers = queryAll<Teacher>(
        'SELECT id, name, role, bio, photo, sort_order as sortOrder, created_at as createdAt FROM teachers ORDER BY sort_order ASC, id ASC',
      );
      res.json({ teachers });
    } catch {
      res.status(500).json({ error: 'Gagal memuat data guru.' });
    }
  });

  app.get('/api/public/posts', (req, res) => {
    try {
      const limit = Number(req.query.limit || 0);
      const posts =
        limit > 0 && limit <= 50
          ? queryAll<Post>(
              `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
               FROM posts WHERE status = 'PUBLISHED' ORDER BY published_at DESC, id DESC LIMIT ?`,
              limit,
            )
          : queryAll<Post>(
              `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
               FROM posts WHERE status = 'PUBLISHED' ORDER BY published_at DESC, id DESC`,
            );
      res.json({ posts });
    } catch {
      res.status(500).json({ error: 'Gagal memuat daftar berita.' });
    }
  });

  app.get('/api/public/posts/:slug', (req, res) => {
    try {
      const post = queryOne<Post>(
        `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
         FROM posts WHERE slug = ? AND status = 'PUBLISHED'`,
        req.params.slug,
      );
      if (!post) {
        res.status(404).json({ error: 'Berita tidak ditemukan.' });
        return;
      }
      res.json({ post });
    } catch {
      res.status(500).json({ error: 'Gagal memuat detail berita.' });
    }
  });

  app.get('/api/public/gallery', (_req, res) => {
    try {
      const albums = queryAll<Album>(
        `SELECT a.id, a.title, a.description, a.created_at as createdAt, COUNT(p.id) as photoCount
         FROM albums a LEFT JOIN photos p ON p.album_id = a.id
         GROUP BY a.id ORDER BY a.id DESC`,
      );
      const photos = queryAll<Photo>(
        `SELECT p.id, p.album_id as albumId, a.title as albumTitle, p.url, p.caption, p.created_at as createdAt
         FROM photos p LEFT JOIN albums a ON a.id = p.album_id
         ORDER BY p.id DESC`,
      );
      res.json({ albums, photos });
    } catch {
      res.status(500).json({ error: 'Gagal memuat galeri foto.' });
    }
  });

  app.post('/api/public/registrations', (req, res) => {
    try {
      const settings = getAllSettings();
      if (!isRegistrationEnabled(settings)) {
        res.status(403).json({
          error: 'Pendaftaran murid baru saat ini sedang ditutup oleh pihak sekolah.',
        });
        return;
      }

      const ip = getClientIp(req);
      const limit = registrationLimiter.check(ip);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Terlalu banyak pengiriman pendaftaran. Silakan coba lagi dalam ${Math.ceil(limit.retryAfterSeconds / 60)} menit.`,
        });
        return;
      }

      const parsed = registrationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Mohon periksa kembali isian formulir pendaftaran.',
          fields: formatZodErrors(parsed.error),
        });
        return;
      }

      // Honeypot check against automated bots
      if (parsed.data.website && parsed.data.website.trim().length > 0) {
        res.status(400).json({ error: 'Pengiriman tidak valid.' });
        return;
      }

      registrationLimiter.recordFailure(ip);

      const now = new Date().toISOString();
      const info = db
        .prepare(
          `INSERT INTO registrations (child_name, birth_date, gender, parent_name, whatsapp, address, notes, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'BARU', ?)`,
        )
        .run(
          parsed.data.childName,
          parsed.data.birthDate,
          parsed.data.gender,
          parsed.data.parentName,
          parsed.data.whatsapp,
          parsed.data.address,
          parsed.data.notes || '',
          now,
        );

      res.status(201).json({
        registrationNumber: `PPDB-${String(info.lastInsertRowid).padStart(4, '0')}`,
        message:
          'Alhamdulillah, formulir pendaftaran ananda telah kami terima. Panitia sekolah akan menghubungi Bapak/Ibu melalui WhatsApp.',
      });
    } catch (error) {
      console.error('Error creating registration:', error);
      res.status(500).json({ error: 'Terjadi kesalahan saat menyimpan pendaftaran.' });
    }
  });

  // ---------------- AUTH API ----------------
  app.get('/api/auth/status', (req, res) => {
    try {
      const initialized = getAdminCount() > 0;
      const admin = getAdminFromRequest(req);
      res.json({ initialized, admin });
    } catch {
      res.status(500).json({ error: 'Gagal memeriksa status akun admin.' });
    }
  });

  app.post('/api/auth/bootstrap', (req, res) => {
    try {
      if (getAdminCount() > 0) {
        res.status(403).json({ error: 'Akun admin utama sudah dibuat. Silakan masuk menggunakan email dan kata sandi.' });
        return;
      }

      const parsed = bootstrapAdminSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Periksa kembali data aktivasi admin.',
          fields: formatZodErrors(parsed.error),
        });
        return;
      }

      const email = parsed.data.email.toLowerCase();
      const now = new Date().toISOString();

      db.exec('BEGIN IMMEDIATE');
      try {
        if (getAdminCount() > 0) {
          db.exec('ROLLBACK');
          res.status(403).json({ error: 'Akun admin utama sudah aktif.' });
          return;
        }
        const info = db
          .prepare('INSERT INTO admins (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
          .run(parsed.data.name, email, hashPassword(parsed.data.password), now);
        db.exec('COMMIT');

        const adminId = Number(info.lastInsertRowid);
        const { token } = createSession(adminId, parsed.data.rememberMe);
        setSessionCookie(req, res, token, parsed.data.rememberMe);
        res.status(201).json({
          admin: { id: adminId, name: parsed.data.name, email, createdAt: now },
          token,
        });
      } catch (innerError) {
        db.exec('ROLLBACK');
        throw innerError;
      }
    } catch (error) {
      console.error('Bootstrap error:', error);
      res.status(500).json({ error: 'Gagal mengaktifkan akun admin.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const ip = getClientIp(req);
      const limit = loginLimiter.check(ip);
      if (!limit.allowed) {
        res.status(429).json({
          error: `Terlalu banyak percobaan masuk yang gagal. Silakan tunggu ${Math.ceil(limit.retryAfterSeconds / 60)} menit sebelum mencoba lagi.`,
        });
        return;
      }

      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Email atau kata sandi belum valid.',
          fields: formatZodErrors(parsed.error),
        });
        return;
      }

      const email = parsed.data.email.toLowerCase();
      const accountKey = `account:${email}`;
      const accountLimit = loginAccountLimiter.check(accountKey);
      if (!accountLimit.allowed) {
        res.status(429).json({
          error: `Terlalu banyak percobaan masuk untuk akun ini. Silakan tunggu ${Math.ceil(accountLimit.retryAfterSeconds / 60)} menit.`,
        });
        return;
      }

      const row = db
        .prepare(
          'SELECT id, name, email, password_hash as passwordHash, created_at as createdAt FROM admins WHERE email = ?',
        )
        .get(email) as
        | { id: number; name: string; email: string; passwordHash: string; createdAt: string }
        | undefined;

      if (!row || !verifyPassword(parsed.data.password, row.passwordHash)) {
        loginLimiter.recordFailure(ip);
        loginAccountLimiter.recordFailure(accountKey);
        res.status(401).json({ error: 'Email atau kata sandi salah.' });
        return;
      }

      loginLimiter.reset(ip);
      loginAccountLimiter.reset(accountKey);
      const { token } = createSession(row.id, parsed.data.rememberMe);
      setSessionCookie(req, res, token, parsed.data.rememberMe);
      res.json({
        admin: {
          id: row.id,
          name: row.name,
          email: row.email,
          createdAt: row.createdAt,
        },
        token,
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Gagal memproses login.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!passesCsrfCheck(req)) {
      res.status(403).json({ error: 'Permintaan ditolak karena verifikasi asal tidak cocok.' });
      return;
    }
    const { bearerToken, cookieToken } = getTokensFromRequest(req);
    deleteSession(bearerToken);
    deleteSession(cookieToken);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ---------------- ADMIN API (PROTECTED) ----------------
  app.get('/api/admin/summary', requireAdmin, (_req, res) => {
    try {
      const totalPublishedPosts = (
        db.prepare("SELECT COUNT(*) as c FROM posts WHERE status = 'PUBLISHED'").get() as { c: number }
      ).c;
      const totalDraftPosts = (
        db.prepare("SELECT COUNT(*) as c FROM posts WHERE status = 'DRAFT'").get() as { c: number }
      ).c;
      const totalPhotos = (db.prepare('SELECT COUNT(*) as c FROM photos').get() as { c: number }).c;
      const totalTeachers = (db.prepare('SELECT COUNT(*) as c FROM teachers').get() as { c: number }).c;
      const newRegistrations = (
        db.prepare("SELECT COUNT(*) as c FROM registrations WHERE status = 'BARU'").get() as { c: number }
      ).c;
      const totalRegistrations = (
        db.prepare('SELECT COUNT(*) as c FROM registrations').get() as { c: number }
      ).c;

      res.json({
        summary: {
          totalPublishedPosts,
          totalDraftPosts,
          totalPhotos,
          totalTeachers,
          newRegistrations,
          totalRegistrations,
        },
      });
    } catch {
      res.status(500).json({ error: 'Gagal memuat ringkasan dashboard.' });
    }
  });

  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json({ settings: getAllSettings() });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    try {
      const body = req.body as Partial<SiteSettings>;
      const urlFields: Array<keyof SiteSettings> = [
        'heroImage',
        'logoUrl',
        'mapsUrl',
        'mapsEmbedUrl',
        'instagramUrl',
        'facebookUrl',
        'youtubeUrl',
      ];
      for (const field of urlFields) {
        const val = body[field];
        if (typeof val === 'string' && !isSafeUrl(val)) {
          res.status(400).json({
            error: `Tautan pada kolom ${field} tidak valid. Gunakan http://, https://, atau path lokal /uploads/...`,
          });
          return;
        }
      }

      if (typeof body.programsJson === 'string') {
        try {
          const parsed = JSON.parse(body.programsJson);
          if (!Array.isArray(parsed)) throw new Error('Must be array');
        } catch {
          res.status(400).json({ error: 'Format data program unggulan tidak valid.' });
          return;
        }
      }

      if (typeof body.dailyScheduleJson === 'string') {
        try {
          const parsed = JSON.parse(body.dailyScheduleJson);
          if (!Array.isArray(parsed)) throw new Error('Must be array');
        } catch {
          res.status(400).json({ error: 'Format jadwal harian tidak valid.' });
          return;
        }
      }

      if (
        body.registrationEnabled !== undefined &&
        body.registrationEnabled !== 'true' &&
        body.registrationEnabled !== 'false'
      ) {
        res.status(400).json({ error: 'Nilai status tombol pendaftaran tidak valid.' });
        return;
      }

      const settings = updateSettings(body);
      res.json({ settings, message: 'Pengaturan sekolah berhasil disimpan.' });
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan pengaturan sekolah.' });
    }
  });

  // Single image upload for cover / logo / teacher photo
  app.post('/api/admin/upload', requireAdmin, (req, res, next) => {
    uploadMiddleware.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengunggah gambar.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Pilih file gambar terlebih dahulu (JPG, PNG, WebP maksimal 5 MB).' });
        return;
      }
      try {
        const url = saveUploadedImage(req.file);
        res.status(201).json({ url });
      } catch (saveErr) {
        res.status(400).json({
          error: saveErr instanceof Error ? saveErr.message : 'File gambar tidak valid.',
        });
      }
      void next;
    });
  });

  // Teachers CRUD
  app.get('/api/admin/teachers', requireAdmin, (_req, res) => {
    const teachers = queryAll<Teacher>(
      'SELECT id, name, role, bio, photo, sort_order as sortOrder, created_at as createdAt FROM teachers ORDER BY sort_order ASC, id ASC',
    );
    res.json({ teachers });
  });

  app.post('/api/admin/teachers', requireAdmin, (req, res) => {
    const parsed = teacherSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Data guru belum lengkap.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    const now = new Date().toISOString();
    const info = db
      .prepare(
        'INSERT INTO teachers (name, role, bio, photo, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        parsed.data.name,
        parsed.data.role,
        parsed.data.bio,
        parsed.data.photo,
        parsed.data.sortOrder,
        now,
      );
    const teacher = queryOne<Teacher>(
      'SELECT id, name, role, bio, photo, sort_order as sortOrder, created_at as createdAt FROM teachers WHERE id = ?',
      Number(info.lastInsertRowid),
    )!;
    res.status(201).json({ teacher, message: 'Data guru berhasil ditambahkan.' });
  });

  app.put('/api/admin/teachers/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID guru tidak valid.' });
      return;
    }
    const parsed = teacherSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Data guru belum valid.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    const result = db
      .prepare('UPDATE teachers SET name = ?, role = ?, bio = ?, photo = ?, sort_order = ? WHERE id = ?')
      .run(
        parsed.data.name,
        parsed.data.role,
        parsed.data.bio,
        parsed.data.photo,
        parsed.data.sortOrder,
        id,
      );
    if (result.changes === 0) {
      res.status(404).json({ error: 'Data guru tidak ditemukan.' });
      return;
    }
    const teacher = queryOne<Teacher>(
      'SELECT id, name, role, bio, photo, sort_order as sortOrder, created_at as createdAt FROM teachers WHERE id = ?',
      id,
    )!;
    res.json({ teacher, message: 'Data guru berhasil diperbarui.' });
  });

  app.patch('/api/admin/teachers/reorder', requireAdmin, (req, res) => {
    const orderedIds = (req.body as { orderedIds?: unknown }).orderedIds;
    if (!Array.isArray(orderedIds) || orderedIds.some((v) => !Number.isInteger(v))) {
      res.status(400).json({ error: 'Urutan ID guru tidak valid.' });
      return;
    }
    const stmt = db.prepare('UPDATE teachers SET sort_order = ? WHERE id = ?');
    orderedIds.forEach((id, index) => {
      stmt.run(index + 1, Number(id));
    });
    res.json({ message: 'Urutan guru berhasil diperbarui.' });
  });

  app.delete('/api/admin/teachers/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID guru tidak valid.' });
      return;
    }
    const existing = db.prepare('SELECT photo FROM teachers WHERE id = ?').get(id) as
      | { photo: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Data guru tidak ditemukan.' });
      return;
    }
    db.prepare('DELETE FROM teachers WHERE id = ?').run(id);
    res.json({ message: 'Data guru berhasil dihapus.' });
  });

  // Posts CRUD
  app.get('/api/admin/posts', requireAdmin, (_req, res) => {
    const posts = queryAll<Post>(
      `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
       FROM posts ORDER BY updated_at DESC, id DESC`,
    );
    res.json({ posts });
  });

  app.post('/api/admin/posts', requireAdmin, (req, res) => {
    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Data berita belum lengkap.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    const cleanContent = sanitizeRichText(parsed.data.content);
    if (!cleanContent.trim()) {
      res.status(400).json({ error: 'Isi berita tidak boleh kosong.' });
      return;
    }

    const now = new Date().toISOString();
    const slug = makeUniqueSlug(parsed.data.slug || parsed.data.title);
    const publishedAt = parsed.data.status === 'PUBLISHED' ? now : null;

    const info = db
      .prepare(
        `INSERT INTO posts (title, slug, summary, content, cover_image, status, published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        parsed.data.title,
        slug,
        parsed.data.summary,
        cleanContent,
        parsed.data.coverImage,
        parsed.data.status,
        publishedAt,
        now,
        now,
      );

    const post = queryOne<Post>(
      `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
       FROM posts WHERE id = ?`,
      Number(info.lastInsertRowid),
    )!;
    res.status(201).json({ post, message: 'Berita berhasil disimpan.' });

    // Notify search engines via IndexNow
    if (post.status === 'PUBLISHED') {
      const baseUrl = getBaseUrl();
      notifyIndexNow(baseUrl, [`${baseUrl}/berita/${encodeURIComponent(post.slug)}`, `${baseUrl}/berita`, `${baseUrl}/`]);
    }
  });

  app.put('/api/admin/posts/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID berita tidak valid.' });
      return;
    }
    const existing = db.prepare('SELECT id, published_at as publishedAt FROM posts WHERE id = ?').get(id) as
      | { id: number; publishedAt: string | null }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Berita tidak ditemukan.' });
      return;
    }

    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Data berita belum valid.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }

    const cleanContent = sanitizeRichText(parsed.data.content);
    const now = new Date().toISOString();
    const slug = makeUniqueSlug(parsed.data.slug || parsed.data.title, id);
    const publishedAt =
      parsed.data.status === 'PUBLISHED' ? existing.publishedAt || now : null;

    db.prepare(
      `UPDATE posts SET title = ?, slug = ?, summary = ?, content = ?, cover_image = ?, status = ?, published_at = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      parsed.data.title,
      slug,
      parsed.data.summary,
      cleanContent,
      parsed.data.coverImage,
      parsed.data.status,
      publishedAt,
      now,
      id,
    );

    const post = queryOne<Post>(
      `SELECT id, title, slug, summary, content, cover_image as coverImage, status, published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
       FROM posts WHERE id = ?`,
      id,
    )!;
    res.json({ post, message: 'Berita berhasil diperbarui.' });

    // Notify search engines via IndexNow
    if (post.status === 'PUBLISHED') {
      const baseUrl = getBaseUrl();
      notifyIndexNow(baseUrl, [`${baseUrl}/berita/${encodeURIComponent(post.slug)}`, `${baseUrl}/berita`]);
    }
  });

  app.delete('/api/admin/posts/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID berita tidak valid.' });
      return;
    }
    const result = db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Berita tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Berita berhasil dihapus.' });
  });

  // Gallery Albums & Photos CRUD
  app.get('/api/admin/gallery', requireAdmin, (_req, res) => {
    const albums = queryAll<Album>(
      `SELECT a.id, a.title, a.description, a.created_at as createdAt, COUNT(p.id) as photoCount
       FROM albums a LEFT JOIN photos p ON p.album_id = a.id
       GROUP BY a.id ORDER BY a.id DESC`,
    );
    const photos = queryAll<Photo>(
      `SELECT p.id, p.album_id as albumId, a.title as albumTitle, p.url, p.caption, p.created_at as createdAt
       FROM photos p LEFT JOIN albums a ON a.id = p.album_id
       ORDER BY p.id DESC`,
    );
    res.json({ albums, photos });
  });

  app.post('/api/admin/albums', requireAdmin, (req, res) => {
    const parsed = albumSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Nama album belum valid.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO albums (title, description, created_at) VALUES (?, ?, ?)')
      .run(parsed.data.title, parsed.data.description, now);
    const album = queryOne<Album>(
      'SELECT id, title, description, created_at as createdAt FROM albums WHERE id = ?',
      Number(info.lastInsertRowid),
    )!;
    res.status(201).json({ album: { ...album, photoCount: 0 }, message: 'Album berhasil dibuat.' });
  });

  app.put('/api/admin/albums/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID album tidak valid.' });
      return;
    }
    const parsed = albumSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Data album tidak valid.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    const result = db
      .prepare('UPDATE albums SET title = ?, description = ? WHERE id = ?')
      .run(parsed.data.title, parsed.data.description, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Album tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Album berhasil diperbarui.' });
  });

  app.delete('/api/admin/albums/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID album tidak valid.' });
      return;
    }
    const result = db.prepare('DELETE FROM albums WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Album tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Album berhasil dihapus (foto tetap tersimpan tanpa album).' });
  });

  app.post('/api/admin/photos/upload', requireAdmin, (req, res) => {
    uploadMiddleware.array('files', 10)(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengunggah foto.' });
        return;
      }
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length === 0) {
        res.status(400).json({ error: 'Pilih minimal satu foto (JPG, PNG, atau WebP).' });
        return;
      }

      const rawAlbumId = (req.body as { albumId?: string }).albumId;
      const albumId = rawAlbumId && Number(rawAlbumId) > 0 ? Number(rawAlbumId) : null;
      const caption = String((req.body as { caption?: string }).caption || '').trim().slice(0, 240);
      const now = new Date().toISOString();

      try {
        const created: Photo[] = [];
        const stmt = db.prepare(
          'INSERT INTO photos (album_id, url, caption, created_at) VALUES (?, ?, ?, ?)',
        );
        for (const file of files) {
          const url = saveUploadedImage(file);
          const info = stmt.run(albumId, url, caption, now);
          const inserted = queryOne<Photo>(
            `SELECT p.id, p.album_id as albumId, a.title as albumTitle, p.url, p.caption, p.created_at as createdAt
             FROM photos p LEFT JOIN albums a ON a.id = p.album_id WHERE p.id = ?`,
            Number(info.lastInsertRowid),
          )!;
          created.push(inserted);
        }
        res.status(201).json({
          photos: created,
          message: `${created.length} foto berhasil diunggah.`,
        });
      } catch (saveErr) {
        res.status(400).json({
          error: saveErr instanceof Error ? saveErr.message : 'Sebagian file foto tidak valid.',
        });
      }
    });
  });

  app.put('/api/admin/photos/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID foto tidak valid.' });
      return;
    }
    const parsed = photoUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data foto tidak valid.' });
      return;
    }
    const result = db
      .prepare('UPDATE photos SET album_id = ?, caption = ? WHERE id = ?')
      .run(parsed.data.albumId, parsed.data.caption, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Keterangan foto berhasil diperbarui.' });
  });

  app.delete('/api/admin/photos/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID foto tidak valid.' });
      return;
    }
    const existing = db.prepare('SELECT url FROM photos WHERE id = ?').get(id) as
      | { url: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }
    db.prepare('DELETE FROM photos WHERE id = ?').run(id);
    deleteUploadedImageIfLocal(existing.url);
    res.json({ message: 'Foto berhasil dihapus.' });
  });

  // Registrations (Pendaftar) — Admin Only!
  app.get('/api/admin/registrations', requireAdmin, (req, res) => {
    const status = String(req.query.status || '').trim().toUpperCase();
    const search = String(req.query.search || '').trim().toLowerCase();

    const conditions: string[] = [];
    const params: string[] = [];

    if (['BARU', 'DIPROSES', 'DITERIMA', 'DITOLAK'].includes(status)) {
      conditions.push('status = ?');
      params.push(status);
    }
    if (search) {
      conditions.push('(LOWER(child_name) LIKE ? OR LOWER(parent_name) LIKE ? OR LOWER(whatsapp) LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const registrations = queryAll<Registration>(
      `SELECT id, child_name as childName, birth_date as birthDate, gender, parent_name as parentName, whatsapp, address, notes, status, created_at as createdAt
       FROM registrations ${whereClause} ORDER BY id DESC`,
      ...params,
    );

    res.json({ registrations });
  });

  app.get('/api/admin/registrations/export', requireAdmin, (req, res) => {
    const status = String(req.query.status || '').trim().toUpperCase();
    const hasFilter = ['BARU', 'DIPROSES', 'DITERIMA', 'DITOLAK'].includes(status);
    const whereClause = hasFilter ? 'WHERE status = ?' : '';
    const sql = `SELECT id, child_name as childName, birth_date as birthDate, gender, parent_name as parentName, whatsapp, address, notes, status, created_at as createdAt
                 FROM registrations ${whereClause} ORDER BY id DESC`;
    const rows = hasFilter ? queryAll<Registration>(sql, status) : queryAll<Registration>(sql);
    const csv = registrationsToCsv(rows);
    const filename = `pendaftar-ra-masithoh-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  });

  app.patch('/api/admin/registrations/:id/status', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID pendaftar tidak valid.' });
      return;
    }
    const parsed = registrationStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Status pendaftaran tidak valid.' });
      return;
    }
    const result = db
      .prepare('UPDATE registrations SET status = ? WHERE id = ?')
      .run(parsed.data.status, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Status pendaftar berhasil diperbarui.' });
  });

  app.delete('/api/admin/registrations/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID pendaftar tidak valid.' });
      return;
    }
    const result = db.prepare('DELETE FROM registrations WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Data pendaftar berhasil dihapus.' });
  });

  // Admin Accounts & Password management
  app.get('/api/admin/accounts', requireAdmin, (_req, res) => {
    const admins = queryAll<AdminUser>(
      'SELECT id, name, email, created_at as createdAt FROM admins ORDER BY id ASC',
    );
    res.json({ admins });
  });

  app.post('/api/admin/accounts', requireAdmin, (req, res) => {
    const parsed = bootstrapAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Data akun admin belum valid.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const exists = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
    if (exists) {
      res.status(409).json({ error: 'Email tersebut sudah terdaftar sebagai admin.' });
      return;
    }
    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO admins (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
      .run(parsed.data.name, email, hashPassword(parsed.data.password), now);
    res.status(201).json({
      admin: { id: Number(info.lastInsertRowid), name: parsed.data.name, email, createdAt: now },
      message: 'Akun admin baru berhasil ditambahkan.',
    });
  });

  app.delete('/api/admin/accounts/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'ID akun tidak valid.' });
      return;
    }
    if (req.admin && req.admin.id === id) {
      res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang digunakan.' });
      return;
    }
    if (getAdminCount() <= 1) {
      res.status(400).json({ error: 'Minimal harus ada satu akun admin aktif.' });
      return;
    }
    const result = db.prepare('DELETE FROM admins WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Akun admin tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Akun admin berhasil dihapus.' });
  });

  app.post('/api/admin/change-password', requireAdmin, (req: AuthenticatedRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Periksa kembali input kata sandi.',
        fields: formatZodErrors(parsed.error),
      });
      return;
    }
    if (!req.admin) {
      res.status(401).json({ error: 'Sesi tidak valid.' });
      return;
    }
    const row = db
      .prepare('SELECT password_hash as passwordHash FROM admins WHERE id = ?')
      .get(req.admin.id) as { passwordHash: string } | undefined;
    if (!row || !verifyPassword(parsed.data.currentPassword, row.passwordHash)) {
      res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
      return;
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(
        hashPassword(parsed.data.newPassword),
        req.admin.id,
      );
      revokeOtherSessions(req.admin.id, req);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    res.json({ message: 'Kata sandi berhasil diperbarui.' });
  });

  // Error fallback for API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  });

  // Vite dev middleware or static dist in production
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.resolve(distDir, 'index.html');
    let templateHtml = '';
    if (fs.existsSync(indexHtmlPath)) {
      templateHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
    }

    app.use(express.static(distDir, { index: false }));

    app.get('*', (req, res) => {
      if (!templateHtml) {
        res.status(500).send('Build aplikasi belum tersedia. Jalankan npm run build.');
        return;
      }

      const baseUrl = getBaseUrl();
      const settings = getAllSettings() as unknown as Record<string, string>;

      // If this is a blog post URL, fetch the post data for rich meta
      let post: Post | null = null;
      const blogMatch = req.path.match(/^\/berita\/([^/]+)\/?$/);
      if (blogMatch) {
        post =
          queryOne<Post>(
            `SELECT id, title, slug, summary, content, cover_image as coverImage, status,
                    published_at as publishedAt, created_at as createdAt, updated_at as updatedAt
             FROM posts WHERE slug = ? AND status = 'PUBLISHED'`,
            decodeURIComponent(blogMatch[1]),
          ) || null;
      }

      const html = injectSeoMeta(templateHtml, req.path, baseUrl, settings, post);
      res.type('html').send(html);
    });
  }

  app.listen(port, isProd ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Server RA Masithoh Kutasari berjalan di http://localhost:${port}`);
  });
}

startServer();
