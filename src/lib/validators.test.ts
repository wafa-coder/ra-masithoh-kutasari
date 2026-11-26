import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsappUrl,
  escapeCsvCell,
  isRegistrationEnabled,
  isSafeUrl,
  normalizeWhatsappNumber,
  parseProgramsJson,
  registrationSchema,
  registrationsToCsv,
  slugify,
} from './validators';

test('slugify converts Indonesian titles into clean URL slugs', () => {
  assert.equal(slugify('Penerimaan Peserta Didik Baru 2026/2027!'), 'penerimaan-peserta-didik-baru-20262027');
  assert.equal(slugify('  Kegiatan Manasik Haji Anak  '), 'kegiatan-manasik-haji-anak');
});

test('isSafeUrl blocks javascript and data schemes while allowing relative and https', () => {
  assert.equal(isSafeUrl('https://maps.google.com/?q=Kutasari'), true);
  assert.equal(isSafeUrl('/uploads/foto-1.jpg'), true);
  assert.equal(isSafeUrl(''), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl('//evil.example.com/x.js'), false);
});

test('WhatsApp normalization formats Indonesian local numbers to 62 prefix', () => {
  assert.equal(normalizeWhatsappNumber('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWhatsappNumber('+62 812 3456 7890'), '6281234567890');
  assert.equal(
    buildWhatsappUrl('08123456789', 'Assalamualaikum'),
    'https://wa.me/628123456789?text=Assalamualaikum',
  );
});

test('registrationSchema validates valid child registration and rejects bad inputs', () => {
  const valid = registrationSchema.safeParse({
    childName: 'Aisyah Putri',
    birthDate: '2021-05-14',
    gender: 'P',
    parentName: 'Siti Aminah',
    whatsapp: '081234567890',
    address: 'Desa Kutasari RT 02 RW 01',
    notes: 'Alergi kacang',
    website: '',
  });
  assert.equal(valid.success, true);

  const invalid = registrationSchema.safeParse({
    childName: 'A',
    birthDate: 'invalid-date',
    gender: 'X',
    parentName: '',
    whatsapp: '123',
    address: 'abc',
  });
  assert.equal(invalid.success, false);
});

test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  assert.equal(escapeCsvCell('+628123'), '"\'+628123"');
  assert.equal(escapeCsvCell('Desa Kutasari'), '"Desa Kutasari"');
});

test('registrationsToCsv prepends UTF-8 BOM and formats rows cleanly', () => {
  const csv = registrationsToCsv([
    {
      id: 1,
      childName: 'Zaid',
      birthDate: '2021-01-10',
      gender: 'L',
      parentName: 'Budi',
      whatsapp: '08123456789',
      address: 'Kutasari',
      notes: '',
      status: 'BARU',
      createdAt: '2026-11-25T10:00:00.000Z',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFF"ID","Nama Anak"'));
  assert.ok(csv.includes('"Zaid"'));
  assert.ok(csv.includes('"Laki-laki"'));
});

test('parseProgramsJson returns empty array on malformed JSON and valid array otherwise', () => {
  assert.deepEqual(parseProgramsJson('{bad json'), []);
  const parsed = parseProgramsJson(
    JSON.stringify([{ title: 'Tahfidz', description: 'Hafalan surat pendek', schedule: 'Setiap pagi' }]),
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'Tahfidz');
});

test('isRegistrationEnabled treats missing or true as enabled and false or 0 as disabled', () => {
  assert.equal(isRegistrationEnabled(null), true);
  assert.equal(isRegistrationEnabled(undefined), true);
  assert.equal(isRegistrationEnabled({ registrationEnabled: 'true' }), true);
  assert.equal(isRegistrationEnabled({ registrationEnabled: 'false' }), false);
  assert.equal(isRegistrationEnabled({ registrationEnabled: '0' }), false);
});
