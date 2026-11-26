import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db';
import type { AdminUser } from '../src/lib/types';

export const SESSION_COOKIE_NAME = 'ra_admin_session';
export const SHORT_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const REMEMBER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

let cachedFallbackSecret: string | null = null;

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) {
    return process.env.SESSION_SECRET.trim();
  }
  if (cachedFallbackSecret) {
    return cachedFallbackSecret;
  }

  const dataDir = path.resolve(process.cwd(), 'data');
  const secretPath = path.resolve(dataDir, '.session-secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) {
        cachedFallbackSecret = existing;
        return existing;
      }
    }
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    cachedFallbackSecret = generated;
    return generated;
  } catch {
    cachedFallbackSecret = crypto.randomBytes(32).toString('hex');
    return cachedFallbackSecret;
  }
}

function hashSessionToken(token: string): string {
  return crypto.createHmac('sha256', getSessionSecret()).update(token).digest('hex');
}

export function createSession(
  adminId: number,
  rememberMe = false,
): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const ttlMs = rememberMe ? REMEMBER_SESSION_TTL_MS : SHORT_SESSION_TTL_MS;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  db.prepare(
    'INSERT INTO sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, adminId, expiresAt, new Date().toISOString());

  return { token, expiresAt };
}

export function deleteSession(token: string | undefined): void {
  if (!token) return;
  const tokenHash = hashSessionToken(token);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function revokeOtherSessions(adminId: number, req: Request): void {
  const { bearerToken, cookieToken } = getTokensFromRequest(req);
  const current = bearerToken || cookieToken;
  if (!current) {
    db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(adminId);
    return;
  }
  // Keep only the session that performed the change so the acting client
  // stays logged in without needing its token rotated.
  db.prepare('DELETE FROM sessions WHERE admin_id = ? AND token_hash != ?').run(
    adminId,
    hashSessionToken(current),
  );
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string' && forwardedProto.split(',')[0].trim() === 'https') {
    return true;
  }
  return req.secure;
}

export function setSessionCookie(
  req: Request,
  res: Response,
  token: string,
  rememberMe = false,
): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
  ];
  if (rememberMe) {
    parts.push(`Max-Age=${Math.floor(REMEMBER_SESSION_TTL_MS / 1000)}`);
  }
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminUser;
}

export function getTokensFromRequest(req: Request): {
  bearerToken?: string;
  cookieToken?: string;
} {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME] || undefined;
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim() || undefined
      : undefined;
  return { bearerToken, cookieToken };
}

export function getAdminFromRequest(req: Request): AdminUser | null {
  const { bearerToken, cookieToken } = getTokensFromRequest(req);
  const rawToken = bearerToken || cookieToken;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const row = db
    .prepare(
      `SELECT a.id, a.name, a.email, a.created_at as createdAt, s.expires_at as expiresAt
       FROM sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash) as unknown as (AdminUser & { expiresAt: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expiresAt).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt,
  };
}

export function passesCsrfCheck(req: Request): boolean {
  // Bearer auth is inherently CSRF-resistant; cookie-auth requests need proof.
  const { bearerToken } = getTokensFromRequest(req);
  if (bearerToken) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (typeof origin !== 'string' || typeof host !== 'string') return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const admin = getAdminFromRequest(req);
  if (!admin) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau telah berakhir. Silakan masuk kembali.' });
    return;
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !passesCsrfCheck(req)) {
    res.status(403).json({ error: 'Permintaan ditolak karena verifikasi asal tidak cocok.' });
    return;
  }

  req.admin = admin;
  next();
}

interface RateBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(maxAttempts: number, windowMs: number) {
  const buckets = new Map<string, RateBucket>();

  return {
    check(key: string): { allowed: boolean; retryAfterSeconds: number } {
      const now = Date.now();
      const existing = buckets.get(key);
      if (!existing || existing.resetAt <= now) {
        return { allowed: true, retryAfterSeconds: 0 };
      }
      if (existing.count >= maxAttempts) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
    recordFailure(key: string): void {
      const now = Date.now();
      const existing = buckets.get(key);
      if (!existing || existing.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
      } else {
        existing.count += 1;
      }
    },
    reset(key: string): void {
      buckets.delete(key);
    },
  };
}

export function getClientIp(req: Request): string {
  // `req.ip` already resolves the trusted proxy hop configured with
  // `app.set('trust proxy', 1)`; reading X-Forwarded-For here would let the
  // caller choose its own rate-limit bucket.
  return req.ip || req.socket.remoteAddress || 'unknown';
}
