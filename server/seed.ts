import 'dotenv/config';
import { db, initSchema, seedPlaceholderContentIfEmpty } from './db';
import { hashPassword } from './auth';

function runSeed() {
  initSchema();
  seedPlaceholderContentIfEmpty();

  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_INITIAL_PASSWORD || '';

  if (email && password) {
    if (password.length < 8) {
      console.error('ADMIN_INITIAL_PASSWORD minimal harus 8 karakter.');
      process.exit(1);
    }

    const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email) as
      | { id: number }
      | undefined;

    if (existing) {
      db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(
        hashPassword(password),
        existing.id,
      );
      console.log(`Akun admin ${email} berhasil diperbarui.`);
    } else {
      db.prepare(
        'INSERT INTO admins (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
      ).run('Admin Sekolah', email, hashPassword(password), new Date().toISOString());
      console.log(`Akun admin pertama ${email} berhasil dibuat.`);
    }
  } else {
    console.log(
      'Data placeholder sekolah berhasil di-seed. Untuk membuat akun admin lewat CLI, setel ADMIN_EMAIL dan ADMIN_INITIAL_PASSWORD di .env lalu jalankan ulang npm run seed, atau lakukan aktivasi pertama di /admin/login.',
    );
  }
}

runSeed();
