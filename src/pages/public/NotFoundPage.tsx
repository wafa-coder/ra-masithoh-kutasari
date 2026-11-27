import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

export function NotFoundPage() {
  useDocumentMeta({
    title: 'Halaman Tidak Ditemukan – RA Masyitoh Kutasari',
    description: 'Maaf, halaman yang Anda cari tidak tersedia.',
  });

  return (
    <PublicLayout>
      <div className="max-w-xl mx-auto px-4 py-28 text-center space-y-5">
        <p className="font-mono text-sm font-semibold text-emerald-primary">404</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Maaf, alamat halaman yang Bapak/Ibu buka tidak tersedia atau sudah dipindahkan. Silakan kembali ke beranda atau lihat halaman pendaftaran.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-6 py-3 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl transition-colors"
          >
            Kembali ke Beranda
          </Link>
          <Link
            to="/pendaftaran"
            className="px-6 py-3 text-sm font-medium text-ink bg-surface border border-border-hair hover:bg-surface-soft rounded-xl transition-colors"
          >
            Info Pendaftaran
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
