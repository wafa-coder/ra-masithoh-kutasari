import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { apiGet, apiMutate, apiUpload } from '../../lib/api';
import type { ProgramItem, SiteSettings } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import {
  isRegistrationEnabled,
  parseDailyScheduleJson,
  parseProgramsJson,
} from '../../lib/validators';

type SettingsTab = 'identitas' | 'profil' | 'program' | 'ppdb' | 'kontak';

export function AdminSettingsPage() {
  const { refreshSettings } = useSchool();
  const [tab, setTab] = useState<SettingsTab>('identitas');
  const [form, setForm] = useState<SiteSettings | null>(null);
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [schedule, setSchedule] = useState<Array<{ time: string; activity: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useDocumentMeta({
    title: 'Pengaturan Sekolah – Admin RA Masithoh Kutasari',
    description: 'Kelola identitas sekolah, sambutan, visi misi, program, kontak, dan biaya PPDB.',
  });

  useEffect(() => {
    let active = true;
    apiGet<{ settings: SiteSettings }>('/api/admin/settings')
      .then((res) => {
        if (!active) return;
        setForm(res.settings);
        setPrograms(parseProgramsJson(res.settings.programsJson));
        setSchedule(parseDailyScheduleJson(res.settings.dailyScheduleJson));
      })
      .catch(() => {
        if (active) setNotice({ type: 'err', text: 'Gagal memuat pengaturan sekolah.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateField<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function handleImageUpload(field: 'heroImage' | 'logoUrl', file: File | undefined) {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiUpload<{ url: string }>('/api/admin/upload', fd);
      updateField(field, res.url);
      setNotice({ type: 'ok', text: 'Gambar berhasil diunggah. Klik Simpan Pengaturan untuk menerapkan.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah gambar.',
      });
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setNotice(null);
    setSaving(true);
    try {
      const payload: SiteSettings = {
        ...form,
        programsJson: JSON.stringify(programs),
        dailyScheduleJson: JSON.stringify(schedule),
      };
      const res = await apiMutate<{ settings: SiteSettings; message: string }>(
        'PUT',
        '/api/admin/settings',
        payload,
      );
      setForm(res.settings);
      await refreshSettings();
      setNotice({ type: 'ok', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout title="Pengaturan Sekolah">
      <div className="space-y-6">
        {notice && (
          <div
            role="status"
            className={`p-3.5 rounded-lg border text-sm ${
              notice.type === 'ok'
                ? 'border-emerald-200 bg-emerald-tint text-emerald-primary'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Bagian pengaturan sekolah"
          className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-surface-soft rounded-xl border border-border-hair max-w-full sm:w-fit overflow-x-auto"
        >
          {(
            [
              { id: 'identitas', label: 'Identitas & Beranda' },
              { id: 'profil', label: 'Profil, Visi & Misi' },
              { id: 'program', label: 'Program & Jadwal' },
              { id: 'ppdb', label: 'Pendaftaran & Biaya' },
              { id: 'kontak', label: 'Kontak & Peta' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading || !form ? (
          <div className="h-64 rounded-xl bg-surface-soft animate-pulse" />
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-border-hair bg-surface p-6 space-y-5"
          >
            {tab === 'identitas' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="s-name" className="block text-sm font-medium text-ink mb-1.5">
                      Nama Sekolah
                    </label>
                    <input
                      id="s-name"
                      type="text"
                      value={form.schoolName}
                      onChange={(e) => updateField('schoolName', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-tagline" className="block text-sm font-medium text-ink mb-1.5">
                      Slogan / Tagline Singkat
                    </label>
                    <input
                      id="s-tagline"
                      type="text"
                      value={form.tagline}
                      onChange={(e) => updateField('tagline', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="s-hero-title" className="block text-sm font-medium text-ink mb-1.5">
                    Judul Besar Beranda
                  </label>
                  <input
                    id="s-hero-title"
                    type="text"
                    value={form.heroTitle}
                    onChange={(e) => updateField('heroTitle', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>

                <div>
                  <label htmlFor="s-hero-sub" className="block text-sm font-medium text-ink mb-1.5">
                    Deskripsi Singkat Beranda
                  </label>
                  <textarea
                    id="s-hero-sub"
                    rows={2}
                    value={form.heroSubtitle}
                    onChange={(e) => updateField('heroSubtitle', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-ink">Logo Sekolah</label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border-hair bg-surface-soft cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Unggah Logo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => handleImageUpload('logoUrl', e.target.files?.[0])}
                        />
                      </label>
                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => updateField('logoUrl', '')}
                          className="text-xs text-red-700 hover:underline"
                        >
                          Hapus Logo
                        </button>
                      )}
                    </div>
                    {form.logoUrl && (
                      <div className="w-20 h-20 rounded-lg overflow-hidden border border-border-hair">
                        <SafeImage src={form.logoUrl} alt="Logo sekolah" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-ink">Foto Utama Beranda</label>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border-hair bg-surface-soft cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>Ganti Foto Beranda</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => handleImageUpload('heroImage', e.target.files?.[0])}
                      />
                    </label>
                    {form.heroImage && (
                      <div className="w-48 aspect-[16/9] rounded-lg overflow-hidden border border-border-hair">
                        <SafeImage src={form.heroImage} alt="Foto utama beranda" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'profil' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="s-principal" className="block text-sm font-medium text-ink mb-1.5">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    id="s-principal"
                    type="text"
                    value={form.principalName}
                    onChange={(e) => updateField('principalName', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-welcome" className="block text-sm font-medium text-ink mb-1.5">
                    Sambutan Kepala Sekolah
                  </label>
                  <textarea
                    id="s-welcome"
                    rows={4}
                    value={form.welcomeMessage}
                    onChange={(e) => updateField('welcomeMessage', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-history" className="block text-sm font-medium text-ink mb-1.5">
                    Sejarah Singkat Sekolah
                  </label>
                  <textarea
                    id="s-history"
                    rows={4}
                    value={form.history}
                    onChange={(e) => updateField('history', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-vision" className="block text-sm font-medium text-ink mb-1.5">
                    Visi Sekolah
                  </label>
                  <textarea
                    id="s-vision"
                    rows={2}
                    value={form.vision}
                    onChange={(e) => updateField('vision', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-mission" className="block text-sm font-medium text-ink mb-1.5">
                    Misi Sekolah (Satu poin per baris)
                  </label>
                  <textarea
                    id="s-mission"
                    rows={4}
                    value={form.mission}
                    onChange={(e) => updateField('mission', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-facilities" className="block text-sm font-medium text-ink mb-1.5">
                    Fasilitas Sekolah (Satu fasilitas per baris)
                  </label>
                  <textarea
                    id="s-facilities"
                    rows={4}
                    value={form.facilities}
                    onChange={(e) => updateField('facilities', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
              </div>
            )}

            {tab === 'program' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-ink">Program Unggulan</h2>
                    <button
                      type="button"
                      onClick={() =>
                        setPrograms((prev) => [
                          ...prev,
                          { title: '', description: '', schedule: '' },
                        ])
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-primary bg-emerald-tint rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Program</span>
                    </button>
                  </div>

                  {programs.map((prog, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-border-hair bg-canvas space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink-subtle">
                          Program {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPrograms((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Hapus program ${idx + 1}`}
                          className="text-xs text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={prog.title}
                          onChange={(e) =>
                            setPrograms((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p)),
                            )
                          }
                          placeholder="Nama program"
                          className="px-3 py-2 text-sm rounded-lg border border-border-hair bg-surface"
                        />
                        <input
                          type="text"
                          value={prog.schedule}
                          onChange={(e) =>
                            setPrograms((prev) =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, schedule: e.target.value } : p,
                              ),
                            )
                          }
                          placeholder="Waktu pelaksanaan (mis. Setiap pagi)"
                          className="px-3 py-2 text-sm rounded-lg border border-border-hair bg-surface"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={prog.description}
                        onChange={(e) =>
                          setPrograms((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, description: e.target.value } : p,
                            ),
                          )
                        }
                        placeholder="Penjelasan singkat program"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-border-hair bg-surface"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-3 border-t border-border-hair pt-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-ink">
                      Jadwal Rutin Harian
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSchedule((prev) => [...prev, { time: '', activity: '' }])
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-primary bg-emerald-tint rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Baris</span>
                    </button>
                  </div>

                  {schedule.map((row, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-2 items-start">
                      <input
                        type="text"
                        value={row.time}
                        onChange={(e) =>
                          setSchedule((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, time: e.target.value } : r)),
                          )
                        }
                        placeholder="07.30 – 08.00"
                        className="w-full sm:w-40 px-3 py-2 text-sm rounded-lg border border-border-hair bg-canvas font-mono"
                      />
                      <input
                        type="text"
                        value={row.activity}
                        onChange={(e) =>
                          setSchedule((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, activity: e.target.value } : r,
                            ),
                          )
                        }
                        placeholder="Nama kegiatan"
                        className="flex-1 w-full px-3 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                      />
                      <button
                        type="button"
                        onClick={() => setSchedule((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Hapus jadwal baris ${idx + 1}`}
                        className="px-2.5 py-2 text-xs text-red-700 hover:bg-red-50 rounded-lg"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'ppdb' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-border-hair bg-canvas flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-ink">
                      Tombol &amp; Formulir Daftar Murid Baru
                    </p>
                    <p className="text-xs text-ink-muted">
                      Jika dinonaktifkan, tombol pendaftaran di halaman publik tidak dapat diklik dan formulir daring ditutup.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 select-none">
                    <input
                      type="checkbox"
                      checked={isRegistrationEnabled(form)}
                      onChange={(e) =>
                        updateField('registrationEnabled', e.target.checked ? 'true' : 'false')
                      }
                      className="w-4 h-4 accent-emerald-primary rounded"
                    />
                    <span className="text-sm font-medium text-ink">
                      {isRegistrationEnabled(form) ? 'Aktif (Dibuka)' : 'Nonaktif (Ditutup)'}
                    </span>
                  </label>
                </div>
                <div>
                  <label htmlFor="s-ppdb-status" className="block text-sm font-medium text-ink mb-1.5">
                    Label Status Pendaftaran
                  </label>
                  <input
                    id="s-ppdb-status"
                    type="text"
                    value={form.ppdbStatus}
                    onChange={(e) => updateField('ppdbStatus', e.target.value)}
                    placeholder="Contoh: Pendaftaran Tahun Ajaran 2026/2027 Dibuka"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-ppdb-schedule" className="block text-sm font-medium text-ink mb-1.5">
                    Jadwal &amp; Alur Pendaftaran
                  </label>
                  <textarea
                    id="s-ppdb-schedule"
                    rows={3}
                    value={form.ppdbSchedule}
                    onChange={(e) => updateField('ppdbSchedule', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-ppdb-req" className="block text-sm font-medium text-ink mb-1.5">
                    Persyaratan Pendaftaran (Satu syarat per baris)
                  </label>
                  <textarea
                    id="s-ppdb-req"
                    rows={4}
                    value={form.ppdbRequirements}
                    onChange={(e) => updateField('ppdbRequirements', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
                <div>
                  <label htmlFor="s-ppdb-fees" className="block text-sm font-medium text-ink mb-1.5">
                    Rincian Biaya (Satu poin per baris)
                  </label>
                  <textarea
                    id="s-ppdb-fees"
                    rows={4}
                    value={form.ppdbFees}
                    onChange={(e) => updateField('ppdbFees', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>
              </div>
            )}

            {tab === 'kontak' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="s-address" className="block text-sm font-medium text-ink mb-1.5">
                    Alamat Lengkap Sekolah
                  </label>
                  <textarea
                    id="s-address"
                    rows={2}
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="s-wa" className="block text-sm font-medium text-ink mb-1.5">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="s-wa"
                      type="text"
                      value={form.whatsapp}
                      onChange={(e) => updateField('whatsapp', e.target.value)}
                      placeholder="081234567890"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-phone" className="block text-sm font-medium text-ink mb-1.5">
                      Nomor Telepon
                    </label>
                    <input
                      id="s-phone"
                      type="text"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-email" className="block text-sm font-medium text-ink mb-1.5">
                      Email Sekolah
                    </label>
                    <input
                      id="s-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="s-hours" className="block text-sm font-medium text-ink mb-1.5">
                    Jam Layanan Sekolah
                  </label>
                  <input
                    id="s-hours"
                    type="text"
                    value={form.serviceHours}
                    onChange={(e) => updateField('serviceHours', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="s-maps" className="block text-sm font-medium text-ink mb-1.5">
                      Link Google Maps (Tombol Buka Peta)
                    </label>
                    <input
                      id="s-maps"
                      type="url"
                      value={form.mapsUrl}
                      onChange={(e) => updateField('mapsUrl', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-maps-embed" className="block text-sm font-medium text-ink mb-1.5">
                      URL Embed Google Maps (Opsional)
                    </label>
                    <input
                      id="s-maps-embed"
                      type="url"
                      value={form.mapsEmbedUrl}
                      onChange={(e) => updateField('mapsEmbedUrl', e.target.value)}
                      placeholder="https://www.google.com/maps/embed?pb=..."
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="s-ig" className="block text-sm font-medium text-ink mb-1.5">
                      Link Instagram (Opsional)
                    </label>
                    <input
                      id="s-ig"
                      type="url"
                      value={form.instagramUrl}
                      onChange={(e) => updateField('instagramUrl', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-fb" className="block text-sm font-medium text-ink mb-1.5">
                      Link Facebook (Opsional)
                    </label>
                    <input
                      id="s-fb"
                      type="url"
                      value={form.facebookUrl}
                      onChange={(e) => updateField('facebookUrl', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                  <div>
                    <label htmlFor="s-yt" className="block text-sm font-medium text-ink mb-1.5">
                      Link YouTube (Opsional)
                    </label>
                    <input
                      id="s-yt"
                      type="url"
                      value={form.youtubeUrl}
                      onChange={(e) => updateField('youtubeUrl', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-border-hair flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-lg"
              >
                {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
