import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, MessageCircle } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { HeroEnter, Reveal } from '../../components/Reveal';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { apiGet } from '../../lib/api';
import type { Photo, Post, SiteSettings, Teacher } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import {
  buildWhatsappUrl,
  formatIndonesianDate,
  isRegistrationEnabled,
  parseProgramsJson,
} from '../../lib/validators';

interface BootstrapPayload {
  settings: SiteSettings;
  teachers: Teacher[];
  posts: Post[];
  photos: Photo[];
}

export function HomePage() {
  const { settings: ctxSettings } = useSchool();
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiGet<BootstrapPayload>('/api/public/bootstrap')
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const settings = data?.settings || ctxSettings;
  const schoolName = settings?.schoolName || 'RA Masyitoh Kutasari';
  const registrationEnabled = isRegistrationEnabled(settings);
  const programs = settings ? parseProgramsJson(settings.programsJson) : [];
  const posts = data?.posts || [];
  const teachers = (data?.teachers || []).slice(0, 4);
  const photos = (data?.photos || []).slice(0, 4);
  const waUrl = settings?.whatsapp
    ? buildWhatsappUrl(
        settings.whatsapp,
        `Assalamu'alaikum, saya ingin berkonsultasi mengenai pendaftaran murid baru di ${schoolName}.`,
      )
    : '';

  useDocumentMeta({
    title: `${schoolName} – TK Islam & PAUD Ramah Anak di Cipari, Cilacap`,
    description:
      settings?.tagline && !settings.tagline.includes('Pendidikan Anak Usia Dini Islami yang Hangat')
        ? settings.tagline
        : 'Website resmi RA Masyitoh Kutasari (NPSN 69739617), Raudhatul Athfal / TK Islam ramah anak di Desa Kutasari, Kec. Cipari, Kab. Cilacap. Info profil, program Islami, guru, galeri, dan PPDB online.',
    schoolName,
    keywords: 'TK Islam Cipari, PAUD Kutasari Cilacap, PPDB RA Masyitoh Kutasari',
  });

  return (
    <PublicLayout>
      {/* 1. Editorial Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
            <HeroEnter delay={0.04}>
              <p className="text-sm font-semibold text-emerald-primary tracking-wide">
                Raudhatul Athfal · Cipari, Cilacap
              </p>
            </HeroEnter>
            <HeroEnter delay={0.1}>
              <h1 className="font-display text-[clamp(1.85rem,4.2vw,3.35rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink text-balance">
                {settings?.heroTitle ||
                  'Tumbuh Ceria, Berakhlak Mulia Bersama RA Masyitoh Kutasari'}
              </h1>
            </HeroEnter>
            <HeroEnter delay={0.16}>
              <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
                {settings?.heroSubtitle ||
                  'Lingkungan belajar anak usia dini yang hangat, Islami, dan mendampingi ananda belajar lewat bermain.'}
              </p>
            </HeroEnter>
            <HeroEnter delay={0.22}>
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
              {registrationEnabled ? (
                <Link
                  to="/pendaftaran"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl shadow-[0_6px_20px_-4px_rgba(23,105,63,0.4)] hover:-translate-y-0.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-primary"
                >
                  <span>Daftar Murid Baru</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Pendaftaran murid baru sedang ditutup"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-semibold text-ink-muted bg-surface-soft border border-border-hair rounded-xl opacity-75 cursor-not-allowed whitespace-nowrap"
                >
                  <span>Daftar Murid Baru (Ditutup)</span>
                </button>
              )}
              <Link
                to="/profil"
                className="inline-flex items-center justify-center px-5 py-3.5 text-base font-medium text-ink bg-surface border border-border-hair hover:border-emerald-primary/40 hover:text-emerald-primary rounded-xl transition-all duration-200 whitespace-nowrap"
              >
                Kenali Sekolah
              </Link>
            </div>
            {!registrationEnabled && (
              <p className="text-xs text-ink-muted">
                Pendaftaran murid baru secara daring saat ini sedang dinonaktifkan oleh pengelola sekolah.
              </p>
            )}
            </HeroEnter>
          </div>

          <HeroEnter delay={0.14} y={14} scale={0.98} className="lg:col-span-6">
            <div className="aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[430px] rounded-2xl sm:rounded-3xl overflow-hidden bg-surface-soft shadow-[0_24px_60px_-16px_rgba(15,36,25,0.16)]">
              <SafeImage
                src={settings?.heroImage}
                alt={`Suasana belajar dan halaman ${schoolName}`}
                className="w-full h-full object-cover"
                priority
              />
            </div>
          </HeroEnter>
        </div>
      </section>

      {/* 2. Deep Botanical Contrast Band: Sambutan & Program Unggulan */}
      <section className="bg-forest-deep text-white py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
            <p className="text-sm font-semibold text-amber-warm tracking-wide">
              Sambutan Sekolah
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-[1.15] tracking-tight text-white text-balance">
              Mendampingi Langkah Awal Ananda dengan Kasih Sayang
            </h2>
            <p className="text-base text-white/80 leading-relaxed whitespace-pre-line tracking-[0.01em]">
              {settings?.welcomeMessage}
            </p>
            {settings?.principalName && (
              <div className="pt-3 border-t border-white/12">
                <p className="text-sm font-semibold text-white">{settings.principalName}</p>
                <p className="text-xs text-white/65 mt-0.5">Kepala {schoolName}</p>
              </div>
            )}
            <div className="pt-2">
              <Link
                to="/program"
                className="inline-flex items-center gap-2 text-sm font-semibold text-amber-warm hover:text-white transition-colors whitespace-nowrap"
              >
                <span>Lihat Jadwal &amp; Kurikulum Lengkap</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {programs.slice(0, 4).map((prog, index) => (
              <Reveal key={`${prog.title}-${index}`} delay={index * 0.06} className="h-full">
                <div className="h-full p-6 sm:p-7 rounded-2xl bg-white/[0.04] border border-white/12 hover:bg-white/[0.07] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono tabular-nums font-semibold text-amber-warm">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {prog.schedule && (
                        <span className="text-white/60">{prog.schedule}</span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white leading-snug">
                      {prog.title}
                    </h3>
                  </div>
                  <p className="text-sm text-white/75 leading-relaxed tracking-[0.01em]">
                    {prog.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Kabar Sekolah: Berita & Pengumuman Terbaru */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-emerald-primary">Kabar Sekolah</p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-ink">
              Berita &amp; Pengumuman Terbaru
            </h2>
          </div>
          <Link
            to="/berita"
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-primary hover:text-emerald-hover whitespace-nowrap shrink-0"
          >
            <span>Semua Berita</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-surface-soft animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="p-10 rounded-2xl border border-border-hair bg-surface text-center text-ink-muted">
            Belum ada berita atau pengumuman yang diterbitkan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post, idx) => (
              <Reveal key={post.id} delay={idx * 0.07} className="h-full">
                <article
                  className="h-full group flex flex-col rounded-2xl bg-surface border border-border-hair overflow-hidden hover:border-emerald-primary/40 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-12px_rgba(15,36,25,0.1)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                <Link
                  to={`/berita/${post.slug}`}
                  className="aspect-[16/10] bg-surface-soft block overflow-hidden"
                >
                  <SafeImage
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                </Link>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs text-ink-subtle flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{formatIndonesianDate(post.publishedAt || post.createdAt)}</span>
                    </p>
                    <h3 className="font-display text-lg font-semibold text-ink leading-snug">
                      <Link
                        to={`/berita/${post.slug}`}
                        className="group-hover:text-emerald-primary transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-ink-muted line-clamp-3 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>
                  <Link
                    to={`/berita/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-primary hover:text-emerald-hover pt-1"
                  >
                    <span>Baca selengkapnya</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 4. Asymmetric Bento Gallery & Pendidik Kami */}
      <section className="border-t border-border-hair bg-surface py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
          {/* Bento Galeri Kegiatan */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-emerald-primary">Dokumentasi</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  Suasana Kegiatan Anak
                </h2>
              </div>
              <Link
                to="/galeri"
                className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-primary hover:text-emerald-hover whitespace-nowrap shrink-0"
              >
                <span>Buka Galeri Lengkap</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
              {photos.map((photo, idx) => {
                const spanClass =
                  idx === 0
                    ? 'aspect-[4/3] lg:aspect-auto lg:col-span-6 lg:row-span-2 lg:min-h-[400px]'
                    : idx === 1
                      ? 'aspect-[4/3] lg:aspect-auto lg:col-span-6 lg:min-h-[210px]'
                      : 'aspect-[4/3] lg:aspect-auto lg:col-span-3 lg:min-h-[210px]';
                return (
                  <Reveal key={photo.id} delay={idx * 0.06} className={spanClass}>
                    <Link
                      to="/galeri"
                      className="group relative rounded-2xl overflow-hidden bg-surface-soft block w-full h-full"
                    >
                      <SafeImage
                        src={photo.url}
                        alt={photo.caption || 'Kegiatan anak RA Masyitoh Kutasari'}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                        {photo.albumTitle && (
                          <p className="text-[11px] font-medium text-white/75 mb-0.5">
                            {photo.albumTitle}
                          </p>
                        )}
                        {photo.caption && (
                          <p className="text-sm font-medium text-white line-clamp-2 leading-snug">
                            {photo.caption}
                          </p>
                        )}
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* Guru & Pendidik */}
          {teachers.length > 0 && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-emerald-primary">Pendidik Kami</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                    Guru &amp; Tenaga Pendidik
                  </h2>
                </div>
                <Link
                  to="/guru"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-primary hover:text-emerald-hover whitespace-nowrap shrink-0"
                >
                  <span>Lihat Semua Guru</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                {teachers.map((teacher, idx) => (
                  <Reveal key={teacher.id} delay={idx * 0.06} className="h-full">
                    <div
                      className="h-full group rounded-2xl border border-border-hair bg-canvas overflow-hidden hover:border-emerald-primary/40 hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <div className="aspect-[4/5] bg-surface-soft overflow-hidden">
                        <SafeImage
                          src={teacher.photo}
                          alt={teacher.name}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-5 space-y-1">
                        <h3 className="font-display text-base font-semibold text-ink">
                          {teacher.name}
                        </h3>
                        <p className="text-xs font-medium text-emerald-primary">{teacher.role}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Bottom CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20">
        <Reveal>
          <div className="rounded-3xl border border-border-hair bg-surface-soft p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm font-semibold text-emerald-primary">
              Penerimaan Peserta Didik Baru
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-ink tracking-tight text-balance">
              Siap Bergabung dengan Keluarga Besar {schoolName}?
            </h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              Isi formulir pendaftaran daring dalam beberapa menit atau kunjungi sekolah kami di Desa Kutasari, Kec. Cipari, Kab. Cilacap untuk silaturahmi langsung.
            </p>
            {settings?.address && (
              <p className="text-sm text-ink-subtle flex items-start gap-2 pt-1">
                <MapPin className="w-4 h-4 text-emerald-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">{settings.address}</span>
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0">
            {registrationEnabled ? (
              <Link
                to="/pendaftaran"
                className="inline-flex items-center justify-center px-6 py-3.5 text-base font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl shadow-[0_6px_20px_-4px_rgba(23,105,63,0.35)] hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap"
              >
                Isi Formulir Pendaftaran
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Pendaftaran murid baru sedang ditutup"
                className="inline-flex items-center justify-center px-6 py-3.5 text-base font-semibold text-ink-muted bg-surface border border-border-hair rounded-xl opacity-75 cursor-not-allowed whitespace-nowrap"
              >
                Pendaftaran Ditutup
              </button>
            )}
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-base font-medium text-ink bg-surface border border-border-hair hover:border-emerald-primary/40 rounded-xl transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-emerald-primary" aria-hidden="true" />
                <span>Tanya via WhatsApp</span>
              </a>
            )}
          </div>
        </div>
        </Reveal>
      </section>
    </PublicLayout>
  );
}
