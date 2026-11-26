import { useEffect, useState } from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { apiGet } from '../../lib/api';
import type { Teacher } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

export function TeachersPage() {
  const { settings } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masithoh Kutasari';
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useDocumentMeta({
    title: `Guru dan Staf – ${schoolName}`,
    description: `Daftar kepala sekolah, wali kelas, dan tenaga pendidik di ${schoolName}.`,
    schoolName,
  });

  useEffect(() => {
    let active = true;
    apiGet<{ teachers: Teacher[] }>('/api/public/teachers')
      .then((res) => {
        if (active) setTeachers(res.teachers);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat daftar guru.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-3">
          <p className="text-sm font-semibold text-emerald-primary">Tenaga Pendidik</p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight text-balance">
            Guru dan Staf {schoolName}
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl">
            Para pendidik yang mendampingi tumbuh kembang, pembiasaan ibadah, dan keceriaan ananda setiap hari di sekolah.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-2xl bg-surface-soft animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-sm">
            {error}
          </div>
        ) : teachers.length === 0 ? (
          <div className="p-10 rounded-2xl border border-border-hair bg-surface text-center text-ink-muted">
            Data guru dan staf belum ditambahkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {teachers.map((teacher) => (
              <article
                key={teacher.id}
                className="group rounded-2xl border border-border-hair bg-surface overflow-hidden flex flex-col hover:border-emerald-primary/40 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-12px_rgba(15,36,25,0.1)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
              >
                <div className="aspect-[4/5] bg-surface-soft overflow-hidden">
                  <SafeImage
                    src={teacher.photo}
                    alt={`${teacher.name} – ${teacher.role}`}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 space-y-2 flex-1">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink">{teacher.name}</h2>
                    <p className="text-sm font-medium text-emerald-primary mt-0.5">{teacher.role}</p>
                  </div>
                  {teacher.bio && (
                    <p className="text-sm text-ink-muted leading-relaxed pt-1">{teacher.bio}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
