import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useSchool } from '../../context/SchoolContext';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { parseDailyScheduleJson, parseProgramsJson } from '../../lib/validators';

export function ProgramsPage() {
  const { settings, loading } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masyitoh Kutasari';

  useDocumentMeta({
    title: `Program Pembelajaran – ${schoolName}`,
    description: `Kurikulum, program unggulan, dan jadwal kegiatan harian anak di ${schoolName}.`,
    schoolName,
  });

  const programs = settings ? parseProgramsJson(settings.programsJson) : [];
  const dailySchedule = settings ? parseDailyScheduleJson(settings.dailyScheduleJson) : [];

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-3">
          <p className="text-sm font-semibold text-emerald-primary">Kurikulum &amp; Kegiatan</p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight text-balance max-w-3xl">
            Program Pembelajaran &amp; Aktivitas Harian
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl">
            Pendekatan belajar yang memadukan nilai keislaman, pembentukan akhlak, kemandirian, dan eksplorasi bermain yang menyenangkan.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {loading ? (
          <div className="h-64 rounded-2xl bg-surface-soft animate-pulse" />
        ) : (
          <>
            <section className="space-y-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Program Unggulan
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {programs.map((prog, index) => (
                  <div
                    key={`${prog.title}-${index}`}
                    className="p-7 rounded-2xl border border-border-hair bg-surface space-y-3 hover:border-emerald-primary/40 transition-colors"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-mono tabular-nums font-semibold text-emerald-primary">
                        Program {String(index + 1).padStart(2, '0')}
                      </span>
                      {prog.schedule && (
                        <span className="text-ink-subtle">{prog.schedule}</span>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-semibold text-ink">{prog.title}</h3>
                    <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                      {prog.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-6 border-t border-border-hair pt-14">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  Jadwal Rutin Harian
                </h2>
                <p className="text-sm sm:text-base text-ink-muted">
                  Gambaran alur kegiatan ananda sejak datang hingga waktu pulang sekolah.
                </p>
              </div>
              <div className="border border-border-hair rounded-2xl bg-surface divide-y divide-border-hair">
                {dailySchedule.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-5 sm:px-7 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-10"
                  >
                    <span className="font-mono tabular-nums text-sm font-semibold text-emerald-primary sm:w-40 shrink-0">
                      {row.time}
                    </span>
                    <span className="text-base text-ink leading-relaxed">{row.activity}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl bg-forest-deep text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-2xl font-bold text-white text-balance">
                  Ingin mendaftarkan ananda untuk tahun ajaran ini?
                </h2>
                <p className="text-sm sm:text-base text-white/75">
                  Lihat syarat, jadwal penerimaan, dan formulir pendaftaran daring.
                </p>
              </div>
              <Link
                to="/pendaftaran"
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3.5 text-sm font-semibold text-forest-deep bg-amber-warm hover:bg-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <span>Info Pendaftaran</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </section>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
