import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function detectImageExtension(buffer: Buffer, mimeType: string): '.jpg' | '.png' | '.webp' | null {
  if (buffer.length < 12) return null;

  // JPEG magic bytes: FF D8 FF
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff &&
    (mimeType === 'image/jpeg' || mimeType === 'image/jpg')
  ) {
    return '.jpg';
  }

  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a &&
    mimeType === 'image/png'
  ) {
    return '.png';
  }

  // WebP magic bytes: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP' &&
    mimeType === 'image/webp'
  ) {
    return '.webp';
  }

  return null;
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.mimetype)) {
      cb(new Error('Format file harus berupa JPG, PNG, atau WebP.'));
      return;
    }
    cb(null, true);
  },
});

export function saveUploadedImage(file: Express.Multer.File): string {
  ensureUploadsDir();
  const ext = detectImageExtension(file.buffer, file.mimetype);
  if (!ext) {
    throw new Error('Isi file tidak cocok dengan format gambar JPG, PNG, atau WebP yang valid.');
  }
  const filename = `${crypto.randomUUID()}${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Lokasi penyimpanan file tidak valid.');
  }
  fs.writeFileSync(targetPath, file.buffer);
  return `/uploads/${filename}`;
}

export function deleteUploadedImageIfLocal(publicUrl: string): void {
  if (!publicUrl.startsWith('/uploads/')) return;
  const filename = path.basename(publicUrl);
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) return;
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
}
