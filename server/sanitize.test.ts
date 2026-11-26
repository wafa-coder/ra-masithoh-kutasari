import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeRichText } from './sanitize';

test('sanitizeRichText removes script tags, event handlers, and javascript URLs', () => {
  const dirty =
    '<p>Halo <strong onclick="alert(1)">Bunda</strong></p><script>alert("xss")</script><a href="javascript:alert(2)">Klik</a><img src="https://example.com/foto.jpg" onerror="alert(3)" alt="Kegiatan" />';
  const clean = sanitizeRichText(dirty);

  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('onerror'), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.ok(clean.includes('<strong>Bunda</strong>'));
  assert.ok(clean.includes('<img src="https://example.com/foto.jpg" alt="Kegiatan" />'));
});

test('sanitizeRichText preserves safe formatting tags and relative upload images', () => {
  const input =
    '<h2>Jadwal</h2><ul><li>Senin: Mengaji</li></ul><p><img src="/uploads/abc.jpg" alt="Kelas" /></p>';
  const clean = sanitizeRichText(input);
  assert.ok(clean.includes('<h2>Jadwal</h2>'));
  assert.ok(clean.includes('<li>Senin: Mengaji</li>'));
  assert.ok(clean.includes('/uploads/abc.jpg'));
});
