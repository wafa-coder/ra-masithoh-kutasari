import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useSchool } from '../../context/SchoolContext';
import { apiGet } from '../../lib/api';
import type { Album, Photo } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

export function GalleryPage() {
  const { settings } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masyitoh Kutasari';
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<number | 'all'>('all');
  const [activePhoto, setActivePhoto] = useState<Photo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useDocumentMeta({
    title: `Galeri Kegiatan – ${schoolName}`,
    description: `Dokumentasi foto kegiatan belajar, bermain, dan kreativitas anak di ${schoolName}.`,
    schoolName,
  });

  useEffect(() => {
    let active = true;
    apiGet<{ albums: Album[]; photos: Photo[] }>('/api/public/gallery')
      .then((res) => {
        if (active) {
          setAlbums(res.albums);
          setPhotos(res.photos);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat galeri foto.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activePhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePhoto]);

  const filteredPhotos = useMemo(() => {
    if (selectedAlbumId === 'all') return photos;
    return photos.filter((p) => p.albumId === selectedAlbumId);
  }, [photos, selectedAlbumId]);

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-3">
          <p className="text-sm font-semibold text-emerald-primary">Dokumentasi Sekolah</p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight">
            Galeri Kegiatan Anak
          </h1>
          <p className="text-base sm:text-lg text-ink-muted max-w-2xl">
            Potret keceriaan ananda saat belajar, berkarya, dan bermain bersama di sekolah.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {/* Segmented Filter Tabs */}
        {albums.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter album foto"
            className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 p-1.5 bg-surface-soft rounded-xl max-w-full sm:w-fit overflow-x-auto border border-border-hair"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedAlbumId === 'all'}
              onClick={() => setSelectedAlbumId('all')}
              className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
                selectedAlbumId === 'all'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Semua Foto
            </button>
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                role="tab"
                aria-selected={selectedAlbumId === album.id}
                onClick={() => setSelectedAlbumId(album.id)}
                className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  selectedAlbumId === album.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {album.title}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="aspect-[4/3] rounded-2xl bg-surface-soft animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-sm">
            {error}
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className="p-10 rounded-2xl border border-border-hair bg-surface text-center text-ink-muted">
            Belum ada foto pada album ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActivePhoto(photo)}
                className="group relative text-left rounded-2xl overflow-hidden bg-surface-soft aspect-[4/3] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-12px_rgba(15,36,25,0.16)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-emerald-primary"
              >
                <SafeImage
                  src={photo.url}
                  alt={photo.caption || 'Foto kegiatan sekolah'}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 space-y-0.5">
                  {photo.albumTitle && (
                    <p className="text-[11px] font-medium text-white/75">{photo.albumTitle}</p>
                  )}
                  <p className="text-sm font-medium text-white line-clamp-2 leading-snug">
                    {photo.caption || 'Kegiatan anak RA Masyitoh Kutasari'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Lightbox Dialog */}
        {activePhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.caption || 'Pratinjau foto'}
            className="fixed inset-0 z-50 bg-forest-deep/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
            onClick={() => setActivePhoto(null)}
          >
            <div
              className="relative max-w-4xl w-full bg-surface rounded-2xl sm:rounded-3xl overflow-hidden border border-border-hair shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-border-hair gap-3">
                <p className="text-sm font-medium text-ink truncate min-w-0">
                  {activePhoto.albumTitle ? `${activePhoto.albumTitle} · ` : ''}
                  {activePhoto.caption || 'Kegiatan Sekolah'}
                </p>
                <button
                  type="button"
                  onClick={() => setActivePhoto(null)}
                  aria-label="Tutup pratinjau foto"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-xl hover:bg-surface-soft text-ink shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="bg-ink/5 max-h-[70vh] sm:max-h-[75vh] flex items-center justify-center">
                <SafeImage
                  src={activePhoto.url}
                  alt={activePhoto.caption || 'Foto kegiatan sekolah'}
                  className="max-h-[70vh] sm:max-h-[75vh] w-auto max-w-full object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
