import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useSchool } from '../../context/SchoolContext';
import { ApiError, apiMutate } from '../../lib/api';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import {
  buildWhatsappUrl,
  isRegistrationEnabled,
  parseMultilineList,
  registrationSchema,
} from '../../lib/validators';

export function RegistrationPage() {
  const { settings } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masithoh Kutasari';

  useDocumentMeta({
    title: `Pendaftaran Murid Baru – ${schoolName}`,
    description: `Informasi persyaratan, biaya, jadwal, dan formulir pendaftaran peserta didik baru di ${schoolName}.`,
    schoolName,
  });

  const formCardRef = useRef<HTMLDivElement>(null);
  const [childName, setChildName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'L' | 'P' | ''>('');
  const [parentName, setParentName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<{
    registrationNumber: string;
    message: string;
    childName: string;
  } | null>(null);

  const requirements = settings ? parseMultilineList(settings.ppdbRequirements) : [];
  const fees = settings ? parseMultilineList(settings.ppdbFees) : [];
  const registrationEnabled = isRegistrationEnabled(settings);
  const waInquiryUrl = settings?.whatsapp
    ? buildWhatsappUrl(
        settings.whatsapp,
        `Assalamu'alaikum, saya ingin menanyakan informasi pendaftaran murid baru di ${schoolName}.`,
      )
    : '';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const parsed = registrationSchema.safeParse({
      childName,
      birthDate,
      gender,
      parentName,
      whatsapp,
      address,
      notes,
      website,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      const firstInvalid = Object.keys(nextErrors).find((key) => key !== 'website');
      if (firstInvalid) {
        formCardRef.current
          ?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
          ?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiMutate<{ registrationNumber: string; message: string }>(
        'POST',
        '/api/public/registrations',
        parsed.data,
      );
      setSuccessData({
        registrationNumber: res.registrationNumber,
        message: res.message,
        childName: parsed.data.childName,
      });
      setChildName('');
      setBirthDate('');
      setGender('');
      setParentName('');
      setWhatsapp('');
      setAddress('');
      setNotes('');
      formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setServerError('Terjadi kendala saat mengirim formulir. Silakan coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const waConfirmUrl =
    settings?.whatsapp && successData
      ? buildWhatsappUrl(
          settings.whatsapp,
          `Assalamu'alaikum, saya telah mengisi formulir pendaftaran atas nama ${successData.childName} (No. ${successData.registrationNumber}).`,
        )
      : '';

  // Keep aria-invalid and the error link in sync with the custom (Zod) validation.
  const fieldProps = (key: string) => ({
    'aria-invalid': fieldErrors[key] ? ('true' as const) : ('false' as const),
    'aria-describedby': fieldErrors[key] ? `${key}-error` : undefined,
  });

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-3">
          <p className="text-sm font-semibold text-emerald-primary">
            {settings?.ppdbStatus || 'Penerimaan Peserta Didik Baru'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight text-balance max-w-3xl">
            Pendaftaran Murid Baru {schoolName}
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl">
            Bapak/Ibu dapat mempelajari persyaratan dan perkiraan biaya di bawah ini, lalu mengisi formulir pendaftaran awal secara daring.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Informasi Persyaratan, Jadwal & Biaya */}
          <div className="lg:col-span-5 space-y-5">
            <section className="p-6 rounded-2xl bg-forest-deep text-white space-y-2.5">
              <h2 className="font-display text-lg font-bold text-white">Jadwal Pendaftaran</h2>
              <p className="text-sm text-white/80 leading-relaxed whitespace-pre-line">
                {settings?.ppdbSchedule}
              </p>
            </section>

            <section className="p-6 rounded-2xl border border-border-hair bg-surface space-y-3">
              <h2 className="font-display text-lg font-bold text-ink">Persyaratan Berkas</h2>
              <ul className="space-y-2 text-sm text-ink-muted list-disc pl-5 leading-relaxed">
                {requirements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="p-6 rounded-2xl border border-border-hair bg-surface space-y-3">
              <h2 className="font-display text-lg font-bold text-ink">Informasi Biaya</h2>
              <ul className="space-y-2 text-sm text-ink-muted list-disc pl-5 leading-relaxed">
                {fees.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* Formulir Pendaftaran */}
          <div className="lg:col-span-7 min-w-0" ref={formCardRef}>
            <div className="p-5 sm:p-9 rounded-3xl border border-border-hair bg-surface shadow-[0_12px_36px_-14px_rgba(15,36,25,0.08)]">
              {!registrationEnabled ? (
                <div className="space-y-5 py-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                      Status Formulir: Nonaktif
                    </p>
                    <h2 className="font-display text-2xl font-bold text-ink">
                      Pendaftaran Murid Baru Sedang Ditutup
                    </h2>
                    <p className="text-base text-ink-muted leading-relaxed">
                      Saat ini tombol dan formulir pendaftaran murid baru secara daring sedang dinonaktifkan oleh pengelola sekolah. Bapak/Ibu tetap dapat mempelajari jadwal, persyaratan, dan informasi biaya di halaman ini.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-ink-muted bg-surface-soft border border-border-hair rounded-xl opacity-75 cursor-not-allowed"
                    >
                      Pendaftaran Ditutup
                    </button>
                    {waInquiryUrl && (
                      <a
                        href={waInquiryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Tanya Panitia via WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              ) : successData ? (
                <div className="space-y-5 py-4">
                  <div className="flex items-start gap-3 text-emerald-primary">
                    <CheckCircle2 className="w-7 h-7 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1 min-w-0">
                      <h2 className="font-display text-2xl font-bold text-ink">
                        Pendaftaran Berhasil Dikirim
                      </h2>
                      <p className="text-sm text-ink-subtle font-mono tabular-nums break-all">
                        Nomor Referensi: {successData.registrationNumber}
                      </p>
                    </div>
                  </div>
                  <p className="text-base text-ink-muted leading-relaxed">{successData.message}</p>
                  <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
                    {waConfirmUrl && (
                      <a
                        href={waConfirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Konfirmasi via WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setSuccessData(null)}
                      className="px-5 py-3 text-sm font-medium text-ink bg-surface-soft hover:bg-border-hair/50 rounded-xl"
                    >
                      Daftarkan Anak Lainnya
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-bold text-ink">
                      Formulir Pendaftaran Calon Murid
                    </h2>
                    <p className="text-sm text-ink-muted">
                      Kolom bertanda bintang (*) wajib diisi dengan data yang benar.
                    </p>
                  </div>

                  {serverError && (
                    <div
                      role="alert"
                      className="p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
                    >
                      {serverError}
                    </div>
                  )}

                  {/* Honeypot Anti-Spam (disembunyikan dari pengguna) */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="ppdb-website">Kosongkan kolom ini</label>
                    <input
                      id="ppdb-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="childName"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Nama Lengkap Anak *
                    </label>
                    <input
                      id="childName"
                      name="childName"
                      type="text"
                      required
                      autoComplete="off"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="Contoh: Aisyah Humaira"
                      {...fieldProps('childName')}
                      className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                    />
                    {fieldErrors.childName && (
                      <p id="childName-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.childName}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="birthDate"
                        className="block text-sm font-medium text-ink mb-1.5"
                      >
                        Tanggal Lahir Anak *
                      </label>
                      <input
                        id="birthDate"
                        name="birthDate"
                        type="date"
                        required
                        autoComplete="bday"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        {...fieldProps('birthDate')}
                        className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                      />
                      {fieldErrors.birthDate && (
                        <p id="birthDate-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.birthDate}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="gender"
                        className="block text-sm font-medium text-ink mb-1.5"
                      >
                        Jenis Kelamin *
                      </label>
                      <select
                        id="gender"
                        name="gender"
                        required
                        value={gender}
                        onChange={(e) => setGender(e.target.value as 'L' | 'P' | '')}
                        {...fieldProps('gender')}
                        className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                      >
                        <option value="">Pilih jenis kelamin</option>
                        <option value="L">Laki-laki</option>
                        <option value="P">Perempuan</option>
                      </select>
                      {fieldErrors.gender && (
                        <p id="gender-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.gender}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="parentName"
                        className="block text-sm font-medium text-ink mb-1.5"
                      >
                        Nama Orang Tua / Wali *
                      </label>
                      <input
                        id="parentName"
                        name="parentName"
                        type="text"
                        required
                        autoComplete="name"
                        value={parentName}
                        onChange={(e) => setParentName(e.target.value)}
                        placeholder="Nama ayah atau ibu"
                        {...fieldProps('parentName')}
                        className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                      />
                      {fieldErrors.parentName && (
                        <p id="parentName-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.parentName}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="whatsapp"
                        className="block text-sm font-medium text-ink mb-1.5"
                      >
                        Nomor WhatsApp Aktif *
                      </label>
                      <input
                        id="whatsapp"
                        name="whatsapp"
                        type="tel"
                        required
                        inputMode="tel"
                        autoComplete="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        {...fieldProps('whatsapp')}
                        className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                      />
                      {fieldErrors.whatsapp && (
                        <p id="whatsapp-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.whatsapp}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="address"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Alamat Lengkap *
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      rows={3}
                      required
                      autoComplete="street-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Nama jalan/dusun, RT/RW, desa, dan kecamatan"
                      {...fieldProps('address')}
                      className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                    />
                    {fieldErrors.address && (
                      <p id="address-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.address}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="notes"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Catatan Tambahan (Opsional)
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Misal: kondisi khusus anak, alergi makanan, atau pilihan kelompok"
                      {...fieldProps('notes')}
                      className="w-full px-3.5 py-2.5 text-base rounded-lg border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary"
                    />
                    {fieldErrors.notes && (
                      <p id="notes-error" role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.notes}</p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto px-7 py-3.5 text-base font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-xl shadow-[0_6px_20px_-4px_rgba(23,105,63,0.35)] transition-all duration-200"
                    >
                      {submitting ? 'Mengirim Formulir...' : 'Kirim Pendaftaran'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
