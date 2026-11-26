import { z } from 'zod';
import type { ProgramItem, Registration, SiteSettings } from './types';

export const ALLOWED_URL_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validates that a URL is either a safe relative path (starting with "/" but not "//")
 * or an http/https URL. Blocks javascript:, data:, vbscript:, etc.
 */
export function isSafeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_URL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function safeUrlOrEmpty(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  return isSafeUrl(trimmed) ? trimmed : '';
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
}

export function normalizeWhatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return '62' + digits.slice(1);
  }
  if (digits.startsWith('8')) {
    return '62' + digits;
  }
  return digits;
}

export function buildWhatsappUrl(phone: string, message?: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  if (!normalized) return '';
  const base = `https://wa.me/${normalized}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function formatIndonesianDate(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function parseMultilineList(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function isRegistrationEnabled(
  settings?: Pick<SiteSettings, 'registrationEnabled'> | null,
): boolean {
  return settings?.registrationEnabled !== 'false' && settings?.registrationEnabled !== '0';
}

export function parseProgramsJson(raw: string): ProgramItem[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProgramItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ProgramItem).title === 'string' &&
        typeof (item as ProgramItem).description === 'string' &&
        typeof (item as ProgramItem).schedule === 'string',
    );
  } catch {
    return [];
  }
}

export function parseDailyScheduleJson(
  raw: string,
): Array<{ time: string; activity: string }> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is { time: string; activity: string } =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { time: string }).time === 'string' &&
        typeof (item as { activity: string }).activity === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Escapes CSV cell values and guards against spreadsheet formula injection
 * (=, +, -, @, tab, CR) before wrapping in quotes.
 */
export function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function registrationsToCsv(rows: Registration[]): string {
  const headers = [
    'ID',
    'Nama Anak',
    'Tanggal Lahir',
    'Jenis Kelamin',
    'Nama Orang Tua/Wali',
    'No. WhatsApp',
    'Alamat',
    'Catatan',
    'Status',
    'Tanggal Daftar',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [
        String(row.id),
        row.childName,
        row.birthDate,
        row.gender === 'L' ? 'Laki-laki' : 'Perempuan',
        row.parentName,
        row.whatsapp,
        row.address,
        row.notes,
        row.status,
        row.createdAt,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export const registrationSchema = z.object({
  childName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap anak minimal 2 karakter')
    .max(120, 'Nama anak terlalu panjang'),
  birthDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal lahir harus YYYY-MM-DD')
    .refine((val) => {
      const d = new Date(val);
      const now = new Date();
      return !Number.isNaN(d.getTime()) && d <= now && d.getFullYear() >= 2015;
    }, 'Tanggal lahir anak tidak valid'),
  gender: z.enum(['L', 'P'], {
    message: 'Pilih jenis kelamin anak',
  }),
  parentName: z
    .string()
    .trim()
    .min(2, 'Nama orang tua atau wali minimal 2 karakter')
    .max(120, 'Nama orang tua terlalu panjang'),
  whatsapp: z
    .string()
    .trim()
    .min(9, 'Nomor WhatsApp minimal 9 digit')
    .max(20, 'Nomor WhatsApp terlalu panjang')
    .regex(/^[0-9+\-\s()]+$/, 'Nomor WhatsApp hanya boleh berisi angka dan tanda +, -, spasi'),
  address: z
    .string()
    .trim()
    .min(5, 'Alamat lengkap minimal 5 karakter')
    .max(500, 'Alamat maksimal 500 karakter'),
  notes: z.string().trim().max(500, 'Catatan maksimal 500 karakter').optional().default(''),
  website: z.string().optional().default(''), // Honeypot field: must remain empty
});

export const registrationStatusSchema = z.object({
  status: z.enum(['BARU', 'DIPROSES', 'DITERIMA', 'DITOLAK']),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid').max(120),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const bootstrapAdminSchema = z.object({
  name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(80),
  email: z.string().trim().email('Format email tidak valid').max(120),
  password: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(128, 'Kata sandi terlalu panjang'),
  rememberMe: z.boolean().optional().default(false),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi'),
  newPassword: z
    .string()
    .min(8, 'Kata sandi baru minimal 8 karakter')
    .max(128, 'Kata sandi terlalu panjang'),
});

export const teacherSchema = z.object({
  name: z.string().trim().min(2, 'Nama guru minimal 2 karakter').max(120),
  role: z.string().trim().min(2, 'Jabatan wajib diisi').max(120),
  bio: z.string().trim().max(400, 'Deskripsi singkat maksimal 400 karakter').optional().default(''),
  photo: z
    .string()
    .trim()
    .max(400)
    .refine(isSafeUrl, 'URL foto tidak valid')
    .optional()
    .default(''),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const postSchema = z.object({
  title: z.string().trim().min(3, 'Judul berita minimal 3 karakter').max(180),
  slug: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default(''),
  summary: z.string().trim().min(10, 'Ringkasan minimal 10 karakter').max(350),
  content: z.string().trim().min(10, 'Isi berita minimal 10 karakter').max(50000),
  coverImage: z
    .string()
    .trim()
    .max(400)
    .refine(isSafeUrl, 'URL gambar sampul tidak valid')
    .optional()
    .default(''),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
});

export const albumSchema = z.object({
  title: z.string().trim().min(2, 'Judul album minimal 2 karakter').max(120),
  description: z.string().trim().max(400).optional().default(''),
});

export const photoUpdateSchema = z.object({
  albumId: z.number().int().positive().nullable(),
  caption: z.string().trim().max(240).default(''),
});
