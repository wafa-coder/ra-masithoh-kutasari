import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_ALBUMS,
  INITIAL_PHOTOS,
  INITIAL_POSTS,
  INITIAL_TEACHERS,
} from './seedData';
import type { SiteSettings } from '../src/lib/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.resolve(DATA_DIR, 'ra-masithoh.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      admin_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      cover_image TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      photo TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS albums (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      album_id INTEGER,
      url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      child_name TEXT NOT NULL,
      birth_date TEXT NOT NULL,
      gender TEXT NOT NULL CHECK (gender IN ('L', 'P')),
      parent_name TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      address TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'BARU' CHECK (status IN ('BARU', 'DIPROSES', 'DITERIMA', 'DITOLAK')),
      created_at TEXT NOT NULL
    );
  `);
}

export function seedPlaceholderContentIfEmpty(): void {
  const now = new Date().toISOString();

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
  );
  for (const [key, value] of Object.entries(DEFAULT_SITE_SETTINGS)) {
    insertSetting.run(key, value, now);
  }

  const teacherCount = (db.prepare('SELECT COUNT(*) as count FROM teachers').get() as { count: number }).count;
  if (teacherCount === 0) {
    const insertTeacher = db.prepare(
      'INSERT INTO teachers (name, role, bio, photo, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    for (const teacher of INITIAL_TEACHERS) {
      insertTeacher.run(teacher.name, teacher.role, teacher.bio, teacher.photo, teacher.sortOrder, now);
    }
  }

  const albumCount = (db.prepare('SELECT COUNT(*) as count FROM albums').get() as { count: number }).count;
  if (albumCount === 0) {
    const insertAlbum = db.prepare(
      'INSERT INTO albums (title, description, created_at) VALUES (?, ?, ?)',
    );
    const albumIdMap = new Map<string, number>();
    for (const album of INITIAL_ALBUMS) {
      const info = insertAlbum.run(album.title, album.description, now);
      albumIdMap.set(album.title, Number(info.lastInsertRowid));
    }

    const insertPhoto = db.prepare(
      'INSERT INTO photos (album_id, url, caption, created_at) VALUES (?, ?, ?, ?)',
    );
    for (const photo of INITIAL_PHOTOS) {
      insertPhoto.run(albumIdMap.get(photo.albumTitle) ?? null, photo.url, photo.caption, now);
    }
  }

  const postCount = (db.prepare('SELECT COUNT(*) as count FROM posts').get() as { count: number }).count;
  if (postCount === 0) {
    const insertPost = db.prepare(
      'INSERT INTO posts (title, slug, summary, content, cover_image, status, published_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (let i = 0; i < INITIAL_POSTS.length; i++) {
      const post = INITIAL_POSTS[i];
      const postDate = new Date(Date.now() - i * 86400000 * 3).toISOString();
      insertPost.run(
        post.title,
        post.slug,
        post.summary,
        post.content,
        post.coverImage,
        post.status,
        postDate,
        postDate,
        postDate,
      );
    }
  }

  // Upgrade untouched placeholder hero asset path cleanly
  const oldHeroPath = '/src/assets/images/hero_ra_masithoh_1795675538589.jpg';
  const newHeroPath = '/src/assets/images/hero_ra_masithoh_modern_1795685864726.jpg';
  db.prepare("UPDATE site_settings SET value = ? WHERE key = 'heroImage' AND value = ?").run(
    newHeroPath,
    oldHeroPath,
  );
  db.prepare('UPDATE photos SET url = ? WHERE url = ?').run(newHeroPath, oldHeroPath);
  db.prepare('UPDATE posts SET cover_image = ? WHERE cover_image = ?').run(newHeroPath, oldHeroPath);
}

export function getAllSettings(): SiteSettings {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const result: Record<string, string> = { ...DEFAULT_SITE_SETTINGS };
  for (const row of rows) {
    if (row.key in result) {
      result[row.key] = row.value;
    }
  }
  return result as unknown as SiteSettings;
}

export function updateSettings(partial: Partial<SiteSettings>): SiteSettings {
  const now = new Date().toISOString();
  const upsert = db.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  );
  const allowedKeys = new Set(Object.keys(DEFAULT_SITE_SETTINGS));
  for (const [key, value] of Object.entries(partial)) {
    if (allowedKeys.has(key) && typeof value === 'string') {
      upsert.run(key, value, now);
    }
  }
  return getAllSettings();
}

export function getAdminCount(): number {
  const row = db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number };
  return row.count;
}

export function queryAll<T>(sql: string, ...params: Array<string | number | null>): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

export function queryOne<T>(sql: string, ...params: Array<string | number | null>): T | undefined {
  return db.prepare(sql).get(...params) as unknown as T | undefined;
}
