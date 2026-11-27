import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Search } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { apiGet } from '../../lib/api';
import type { Post } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { formatIndonesianDate } from '../../lib/validators';

export function NewsListPage() {
  const { settings } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masyitoh Kutasari';
  const [posts, setPosts] = useState<Post[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useDocumentMeta({
    title: `Berita dan Pengumuman – ${schoolName}`,
    description: `Kabar kegiatan anak, agenda, dan pengumuman resmi terbaru dari ${schoolName}.`,
    schoolName,
  });

  useEffect(() => {
    let active = true;
    apiGet<{ posts: Post[] }>('/api/public/posts')
      .then((res) => {
        if (active) setPosts(res.posts);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat berita.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q),
    );
  }, [posts, search]);

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm font-semibold text-emerald-primary">Informasi Sekolah</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight">
              Berita &amp; Pengumuman
            </h1>
            <p className="text-base sm:text-lg text-ink-muted leading-relaxed">
              Dokumentasi kegiatan belajar, pengumuman libur, dan agenda orang tua murid.
            </p>
          </div>

          <div className="w-full md:w-80">
            <label htmlFor="cari-berita" className="sr-only">
              Cari berita atau pengumuman
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="cari-berita"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari berita..."
                className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary focus:ring-2 focus:ring-emerald-primary/15 transition-shadow"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-surface-soft animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-sm">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 rounded-2xl border border-border-hair bg-surface text-center text-ink-muted">
            {search
              ? 'Tidak ditemukan berita yang sesuai dengan kata kunci tersebut.'
              : 'Belum ada berita atau pengumuman yang diterbitkan.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {filtered.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col rounded-2xl border border-border-hair bg-surface overflow-hidden hover:border-emerald-primary/40 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-12px_rgba(15,36,25,0.1)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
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
                    <h2 className="font-display text-lg font-semibold text-ink leading-snug">
                      <Link
                        to={`/berita/${post.slug}`}
                        className="group-hover:text-emerald-primary transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h2>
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
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
