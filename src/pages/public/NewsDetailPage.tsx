import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { apiGet } from '../../lib/api';
import type { Post } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { formatIndonesianDate } from '../../lib/validators';

export function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masyitoh Kutasari';
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    apiGet<{ post: Post }>(`/api/public/posts/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) setPost(res.post);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useDocumentMeta({
    title: post ? `${post.title} – ${schoolName}` : `Berita – ${schoolName}`,
    description: post?.summary || `Berita dan pengumuman dari ${schoolName}.`,
    schoolName,
  });

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Link
          to="/berita"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-emerald-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Daftar Berita</span>
        </Link>

        {loading ? (
          <div className="space-y-4">
            <div className="h-10 w-3/4 rounded-lg bg-surface-soft animate-pulse" />
            <div className="h-72 rounded-2xl bg-surface-soft animate-pulse" />
          </div>
        ) : notFound || !post ? (
          <div className="p-10 rounded-2xl border border-border-hair bg-surface text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-ink">Berita Tidak Ditemukan</h1>
            <p className="text-sm text-ink-muted">
              Berita atau pengumuman yang Bapak/Ibu cari mungkin sudah dihapus atau belum diterbitkan.
            </p>
            <Link
              to="/berita"
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-emerald-primary rounded-xl"
            >
              Lihat Semua Berita
            </Link>
          </div>
        ) : (
          <article className="space-y-8">
            <header className="space-y-4 max-w-3xl">
              <p className="text-xs font-medium text-ink-subtle flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dipublikasikan {formatIndonesianDate(post.publishedAt || post.createdAt)}</span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-ink leading-[1.14] tracking-tight text-balance">
                {post.title}
              </h1>
              <p className="text-base sm:text-lg text-ink-muted leading-relaxed">{post.summary}</p>
            </header>

            {post.coverImage && (
              <div className="aspect-[16/9] rounded-3xl overflow-hidden bg-surface-soft shadow-[0_20px_50px_-15px_rgba(15,36,25,0.14)]">
                <SafeImage
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full h-full object-cover"
                  priority
                />
              </div>
            )}

            <div
              className="prose-article max-w-3xl pt-2 text-base"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
          </article>
        )}
      </div>
    </PublicLayout>
  );
}
