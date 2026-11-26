import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import {
  createSession,
  getAdminFromRequest,
  getClientIp,
  getTokensFromRequest,
  hashPassword,
  parseCookies,
  passesCsrfCheck,
  REMEMBER_SESSION_TTL_MS,
  revokeOtherSessions,
  setSessionCookie,
  verifyPassword,
} from './auth';
import { db, initSchema } from './db';

test('hashPassword and verifyPassword validate matching passwords and reject wrong ones', () => {
  const hash = hashPassword('rahasia12345');
  assert.equal(verifyPassword('rahasia12345', hash), true);
  assert.equal(verifyPassword('salah12345', hash), false);
  assert.equal(verifyPassword('rahasia12345', 'malformed-hash'), false);
});

test('parseCookies decodes cookie pairs safely', () => {
  const parsed = parseCookies('foo=bar; ra_admin_session=abc%20123; empty=');
  assert.equal(parsed.foo, 'bar');
  assert.equal(parsed.ra_admin_session, 'abc 123');
  assert.equal(parsed.empty, '');
});

test('getTokensFromRequest extracts both Bearer and cookie tokens cleanly', () => {
  const req = {
    headers: {
      authorization: 'Bearer tok-bearer-999',
      cookie: 'ra_admin_session=tok-cookie-111',
    },
  } as unknown as Request;

  const tokens = getTokensFromRequest(req);
  assert.equal(tokens.bearerToken, 'tok-bearer-999');
  assert.equal(tokens.cookieToken, 'tok-cookie-111');
});

test('getTokensFromRequest ignores empty or non-Bearer authorization headers', () => {
  const req = {
    headers: {
      authorization: 'Basic dXNlcjpwYXNz',
      cookie: 'ra_admin_session=',
    },
  } as unknown as Request;

  const tokens = getTokensFromRequest(req);
  assert.equal(tokens.bearerToken, undefined);
  assert.equal(tokens.cookieToken, undefined);
});

test('passesCsrfCheck requires a non-ambient proof for cookie-authenticated mutations', () => {
  const host = 'sekolah.example';
  const req = (headers: Record<string, string>) =>
    ({ headers, socket: { remoteAddress: '198.51.100.4' } }) as unknown as Request;
  assert.equal(passesCsrfCheck(req({ cookie: 'ra_admin_session=tok', authorization: 'Bearer tok' })), true);
  assert.equal(passesCsrfCheck(req({ cookie: 'ra_admin_session=tok', 'x-requested-with': 'XMLHttpRequest' })), true);
  assert.equal(passesCsrfCheck(req({ cookie: 'ra_admin_session=tok', host, origin: `https://${host}` })), true);
  assert.equal(passesCsrfCheck(req({ cookie: 'ra_admin_session=tok', host, origin: 'https://evil.example' })), false);
  assert.equal(passesCsrfCheck(req({ cookie: 'ra_admin_session=tok', host })), false);
});

test('getClientIp uses the proxy-resolved address, not a client-supplied header', () => {
  const req = {
    headers: { 'x-forwarded-for': '203.0.113.9' },
    ip: '198.51.100.4',
    socket: { remoteAddress: '198.51.100.4' },
  } as unknown as Request;
  assert.equal(getClientIp(req), '198.51.100.4');
});

test('revokeOtherSessions keeps the acting session and drops the others', () => {
  initSchema();
  const email = `revoked-${Date.now()}@example.test`;
  const info = db
    .prepare(
      'INSERT INTO admins (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
    )
    .run('Dummy', email, hashPassword('rahasia12345'), new Date().toISOString());
  const adminId = Number(info.lastInsertRowid);
  try {
    const current = createSession(adminId);
    const stolen = createSession(adminId);
    const req = {
      headers: { authorization: `Bearer ${current.token}` },
    } as unknown as Request;
    const asToken = (token: string) =>
      ({ headers: { authorization: `Bearer ${token}` } }) as unknown as Request;

    assert.ok(getAdminFromRequest(asToken(stolen.token)));
    revokeOtherSessions(adminId, req);
    assert.ok(getAdminFromRequest(asToken(current.token)));
    assert.equal(getAdminFromRequest(asToken(stolen.token)), null);
  } finally {
    db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(adminId);
    db.prepare('DELETE FROM admins WHERE id = ?').run(adminId);
  }
});

test('setSessionCookie includes Max-Age only when rememberMe is true', () => {
  const headers: Record<string, string> = {};
  const req = { headers: {}, secure: false } as unknown as Request;
  const res = {
    setHeader(name: string, val: string) {
      headers[name] = val;
    },
  } as unknown as Response;

  setSessionCookie(req, res, 'tok-short', false);
  assert.ok(headers['Set-Cookie'].includes('HttpOnly'));
  assert.equal(headers['Set-Cookie'].includes('Max-Age='), false);

  setSessionCookie(req, res, 'tok-long', true);
  assert.ok(
    headers['Set-Cookie'].includes(`Max-Age=${Math.floor(REMEMBER_SESSION_TTL_MS / 1000)}`),
  );
});
