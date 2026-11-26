import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { parseMultilineList } from '../../lib/validators';

export function ProfilePage() {
  const { settings, loading } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masithoh Kutasari';

  useDocumentMeta({
    title: `Profil Sekolah – ${schoolName}`,
    description: `Mengenal sejarah, visi, misi, dan fasilitas pembelajaran di ${schoolName}.`,
    schoolName,
  });

  const missionList = settings ? parseMultilineList(settings.mission) : [];
  const facilityList = settings ? parseMultilineList(settings.facilities) : [];

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-3">
          <p className="text-sm font-semibold text-emerald-primary">Profil Sekolah</p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight text-balance max-w-3xl">
            Mengenal {schoolName}
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl">
            {settings?.tagline ||
              'Lembaga pendidikan anak usia dini berbasis nilai Islam yang hangat dan ramah anak.'}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {loading ? (
          <div className="space-y-4">
            <div className="h-44 rounded-2xl bg-surface-soft animate-pulse" />
            <div className="h-44 rounded-2xl bg-surface-soft animate-pulse" />
          </div>
        ) : (
          <>
            {/* Sejarah & Foto */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                    Sejarah Singkat
                  </h2>
                  <p className="text-base text-ink-muted leading-relaxed whitespace-pre-line">
                    {settings?.history}
                  </p>
                </div>
                <div className="p-6 rounded-2xl bg-surface border border-border-hair space-y-2.5">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Sambutan Kepala Sekolah
                  </h3>
                  <p className="text-sm sm:text-base text-ink-muted leading-relaxed whitespace-pre-line">
                    {settings?.welcomeMessage}
                  </p>
                  {settings?.principalName && (
                    <p className="pt-1 text-sm font-semibold text-emerald-primary">
                      — {settings.principalName}
                    </p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-surface-soft shadow-[0_20px_50px_-15px_rgba(15,36,25,0.14)]">
                  <SafeImage
                    src={settings?.heroImage}
                    alt={`Lingkungan belajar ${schoolName}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </section>

            {/* Visi & Misi */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 rounded-3xl bg-forest-deep text-white p-8 sm:p-9 space-y-4">
                <p className="text-xs font-semibold text-amber-warm tracking-wide">Visi Sekolah</p>
                <h2 className="font-display text-2xl font-bold text-white">Arah Pendidikan Kami</h2>
                <p className="text-base font-medium text-white/90 leading-relaxed whitespace-pre-line tracking-[0.01em]">
                  {settings?.vision}
                </p>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h2 className="font-display text-2xl font-bold text-ink">Misi Sekolah</h2>
                <ol className="divide-y divide-border-hair border border-border-hair rounded-2xl bg-surface">
                  {missionList.map((item, idx) => (
                    <li key={idx} className="p-5 sm:p-6 flex gap-5 items-start">
                      <span className="font-mono tabular-nums text-sm font-semibold text-emerald-primary pt-0.5 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-base text-ink-muted leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* Fasilitas */}
            <section className="border-t border-border-hair pt-14 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                    Fasilitas Belajar
                  </h2>
                  <p className="text-sm sm:text-base text-ink-muted">
                    Sarana yang mendukung kenyamanan dan keamanan anak selama di sekolah.
                  </p>
                </div>
                <Link
                  to="/guru"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-primary hover:text-emerald-hover whitespace-nowrap shrink-0"
                >
                  <span>Kenali Guru &amp; Staf Kami</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {facilityList.map((facility, idx) => (
                  <li
                    key={idx}
                    className="p-6 rounded-2xl border border-border-hair bg-surface space-y-2"
                  >
                    <span className="font-mono tabular-nums text-xs font-semibold text-emerald-primary block">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-base font-medium text-ink leading-relaxed block">
                      {facility}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
