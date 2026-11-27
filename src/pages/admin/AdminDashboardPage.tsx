import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useSchool } from '../../context/SchoolContext';
import { apiGet, apiMutate } from '../../lib/api';
import type { DashboardSummary, Registration, SiteSettings } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { formatIndonesianDate, isRegistrationEnabled } from '../../lib/validators';

export function AdminDashboardPage() {
  const { settings, refreshSettings } = useSchool();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentRegs, setRecentRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingReg, setTogglingReg] = useState(false);
  const [regNotice, setRegNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const registrationEnabled = isRegistrationEnabled(settings);

  useDocumentMeta({
    title: 'Dashboard Admin – RA Masyitoh Kutasari',
    description: 'Ringkasan konten dan pendaftar sekolah.',
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<{ summary: DashboardSummary }>('/api/admin/summary'),
      apiGet<{ registrations: Registration[] }>('/api/admin/registrations'),
    ])
      .then(([sumRes, regRes]) => {
        if (active) {
          setSummary(sumRes.summary);
          setRecentRegs(regRes.registrations.slice(0, 5));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleToggleRegistration() {
    setRegNotice(null);
    setTogglingReg(true);
    const nextEnabled = !registrationEnabled;
    try {
      await apiMutate<{ settings: SiteSettings; message: string }>(
        'PUT',
        '/api/admin/settings',
        { registrationEnabled: nextEnabled ? 'true' : 'false' },
      );
      await refreshSettings();
      setRegNotice({
        type: 'ok',
        text: nextEnabled
          ? 'Tombol Daftar Murid Baru berhasil diaktifkan. Formulir pendaftaran daring kini dapat diakses orang tua.'
          : 'Tombol Daftar Murid Baru berhasil dinonaktifkan. Tombol pendaftaran di halaman publik kini berstatus ditutup.',
      });
    } catch (err) {
      setRegNotice({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengubah status tombol pendaftaran murid baru.',
      });
    } finally {
      setTogglingReg(false);
    }
  }

  return (
    <AdminLayout title="Dashboard Pengelola">
      <div className="space-y-8">
        <p className="text-sm text-ink-muted">
          Selamat datang di panel pengelola RA Masyitoh Kutasari. Pilih menu di sebelah kiri untuk memperbarui isi website.
        </p>

        {/* Summary Strip */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-2xl bg-surface-soft animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border-hair border border-border-hair rounded-2xl overflow-hidden shadow-[0_6px_24px_-10px_rgba(15,36,25,0.06)]">
            <div className="bg-surface p-5 sm:p-6 space-y-1">
              <p className="text-xs font-medium text-ink-subtle">Pendaftar Baru</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-emerald-primary">
                {summary?.newRegistrations ?? 0}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                Total {summary?.totalRegistrations ?? 0} pendaftar
              </p>
            </div>
            <div className="bg-surface p-5 sm:p-6 space-y-1">
              <p className="text-xs font-medium text-ink-subtle">Berita Terbit</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-ink">
                {summary?.totalPublishedPosts ?? 0}
              </p>
              <p className="text-xs text-ink-muted tabular-nums">
                {summary?.totalDraftPosts ?? 0} draft tersimpan
              </p>
            </div>
            <div className="bg-surface p-5 sm:p-6 space-y-1">
              <p className="text-xs font-medium text-ink-subtle">Foto Galeri</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-ink">
                {summary?.totalPhotos ?? 0}
              </p>
              <p className="text-xs text-ink-muted">Dokumentasi kegiatan</p>
            </div>
            <div className="bg-surface p-5 sm:p-6 space-y-1">
              <p className="text-xs font-medium text-ink-subtle">Guru &amp; Staf</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-ink">
                {summary?.totalTeachers ?? 0}
              </p>
              <p className="text-xs text-ink-muted">Profil aktif di website</p>
            </div>
          </div>
        )}

        {/* Pengaturan Tombol Daftar Murid Baru */}
        <section
          aria-labelledby="ppdb-toggle-heading"
          className="rounded-2xl border border-border-hair bg-surface p-5 sm:p-6 space-y-4 shadow-[0_6px_24px_-10px_rgba(15,36,25,0.06)]"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="ppdb-toggle-heading"
                  className="font-display text-base font-bold text-ink"
                >
                  Pengaturan Tombol Daftar Murid Baru
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                    registrationEnabled
                      ? 'bg-emerald-tint text-emerald-primary border-emerald-200'
                      : 'bg-surface-soft text-ink-muted border-border-hair'
                  }`}
                >
                  {registrationEnabled ? 'Aktif (Dibuka)' : 'Nonaktif (Ditutup)'}
                </span>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed">
                Atur apakah tombol <strong>Daftar Murid Baru</strong> di beranda, menu atas, dan formulir pendaftaran daring dapat diklik oleh orang tua calon murid.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={registrationEnabled}
                aria-label="Aktifkan atau nonaktifkan tombol daftar murid baru"
                disabled={togglingReg}
                onClick={handleToggleRegistration}
                className={`inline-flex items-center justify-center gap-3 w-full md:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-60 ${
                  registrationEnabled
                    ? 'bg-surface-soft border-border-hair text-ink hover:bg-red-50 hover:text-red-800 hover:border-red-200'
                    : 'bg-emerald-primary border-emerald-primary text-white hover:bg-emerald-hover'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    registrationEnabled ? 'bg-emerald-primary' : 'bg-ink-subtle/40'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      registrationEnabled ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className="whitespace-nowrap">
                  {togglingReg
                    ? 'Menyimpan...'
                    : registrationEnabled
                      ? 'Nonaktifkan Tombol Daftar'
                      : 'Aktifkan Tombol Daftar'}
                </span>
              </button>
            </div>
          </div>

          {regNotice && (
            <div
              role="status"
              className={`p-3 rounded-xl border text-xs sm:text-sm ${
                regNotice.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-tint text-emerald-primary'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {regNotice.text}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-ink">Tugas Cepat</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/admin/berita"
              className="group p-5 rounded-2xl border border-border-hair bg-surface hover:border-emerald-primary/50 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold text-sm text-ink">Tulis Berita Baru</p>
                <p className="text-xs text-ink-muted mt-0.5">Kabar kegiatan &amp; pengumuman</p>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/admin/galeri"
              className="group p-5 rounded-2xl border border-border-hair bg-surface hover:border-emerald-primary/50 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold text-sm text-ink">Unggah Foto Kegiatan</p>
                <p className="text-xs text-ink-muted mt-0.5">Tambah banyak foto sekaligus</p>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/admin/pengaturan"
              className="group p-5 rounded-2xl border border-border-hair bg-surface hover:border-emerald-primary/50 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold text-sm text-ink">Lengkapi Data Sekolah</p>
                <p className="text-xs text-ink-muted mt-0.5">Alamat, WhatsApp, Visi &amp; Biaya</p>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-primary transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>

        {/* Recent Registrations */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Pendaftar Terbaru</h2>
            <Link
              to="/admin/pendaftar"
              className="text-xs font-semibold text-emerald-primary hover:text-emerald-hover"
            >
              Kelola Semua &rarr;
            </Link>
          </div>

          {recentRegs.length === 0 ? (
            <div className="p-6 rounded-xl border border-border-hair bg-surface text-sm text-ink-muted">
              Belum ada pendaftar baru dari formulir publik.
            </div>
          ) : (
            <>
              {/* Mobile card list */}
              <div className="md:hidden space-y-3">
                {recentRegs.map((reg) => (
                  <div
                    key={reg.id}
                    className="p-4 rounded-xl border border-border-hair bg-surface space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm text-ink">{reg.childName}</p>
                      <span className="text-xs font-semibold text-emerald-primary shrink-0">
                        {reg.status}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">Orang Tua: {reg.parentName}</p>
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle pt-1">
                      <span className="font-mono tabular-nums">{reg.whatsapp}</span>
                      <span className="tabular-nums">{formatIndonesianDate(reg.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block rounded-xl border border-border-hair bg-surface overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border-hair bg-surface-soft text-xs text-ink-muted">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Nama Anak</th>
                      <th className="py-3 px-4 font-semibold">Orang Tua / Wali</th>
                      <th className="py-3 px-4 font-semibold">WhatsApp</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-hair">
                    {recentRegs.map((reg) => (
                      <tr key={reg.id} className="hover:bg-canvas">
                        <td className="py-3 px-4 font-medium text-ink">{reg.childName}</td>
                        <td className="py-3 px-4 text-ink-muted">{reg.parentName}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-ink-muted">
                          {reg.whatsapp}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-ink">{reg.status}</td>
                        <td className="py-3 px-4 text-xs text-ink-subtle tabular-nums">
                          {formatIndonesianDate(reg.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
