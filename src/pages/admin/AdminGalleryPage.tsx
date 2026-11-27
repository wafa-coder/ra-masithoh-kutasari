import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FolderPlus, Trash2, Upload } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SafeImage } from '../../components/SafeImage';
import { apiGet, apiMutate, apiUpload } from '../../lib/api';
import type { Album, Photo } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

export function AdminGalleryPage() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // New Album state
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');
  const [creatingAlbum, setCreatingAlbum] = useState(false);

  // Batch upload state
  const [uploadAlbumId, setUploadAlbumId] = useState<string>('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);

  // Delete confirmation
  const [deletePhoto, setDeletePhoto] = useState<Photo | null>(null);
  const [deleteAlbum, setDeleteAlbum] = useState<Album | null>(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentMeta({
    title: 'Kelola Galeri – Admin RA Masyitoh Kutasari',
    description: 'Unggah banyak foto kegiatan sekaligus dan kelompokkan per album.',
  });

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<{ albums: Album[]; photos: Photo[] }>('/api/admin/gallery');
      setAlbums(res.albums);
      setPhotos(res.photos);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat galeri.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  async function handleCreateAlbum(e: FormEvent) {
    e.preventDefault();
    if (!albumTitle.trim()) return;
    setNotice(null);
    setCreatingAlbum(true);
    try {
      const res = await apiMutate<{ album: Album; message: string }>(
        'POST',
        '/api/admin/albums',
        { title: albumTitle, description: albumDesc },
      );
      setAlbums((prev) => [res.album, ...prev]);
      setAlbumTitle('');
      setAlbumDesc('');
      setNotice({ type: 'ok', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal membuat album.',
      });
    } finally {
      setCreatingAlbum(false);
    }
  }

  async function handleBatchUpload(e: FormEvent) {
    e.preventDefault();
    if (!selectedFiles || selectedFiles.length === 0) {
      setNotice({ type: 'err', text: 'Pilih minimal satu foto untuk diunggah.' });
      return;
    }
    setNotice(null);
    setUploading(true);
    try {
      const fd = new FormData();
      if (uploadAlbumId) fd.append('albumId', uploadAlbumId);
      if (uploadCaption.trim()) fd.append('caption', uploadCaption.trim());
      Array.from(selectedFiles).forEach((file) => {
        fd.append('files', file);
      });
      const res = await apiUpload<{ photos: Photo[]; message: string }>(
        '/api/admin/photos/upload',
        fd,
      );
      setPhotos((prev) => [...res.photos, ...prev]);
      setUploadCaption('');
      setSelectedFiles(null);
      setNotice({ type: 'ok', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah foto.',
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleCaptionBlur(photo: Photo, nextCaption: string) {
    if (nextCaption === photo.caption) return;
    try {
      await apiMutate('PUT', `/api/admin/photos/${photo.id}`, {
        albumId: photo.albumId,
        caption: nextCaption,
      });
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, caption: nextCaption } : p)),
      );
      setNotice({ type: 'ok', text: 'Keterangan foto diperbarui.' });
    } catch {
      setNotice({ type: 'err', text: 'Gagal memperbarui keterangan foto.' });
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      if (deletePhoto) {
        await apiMutate('DELETE', `/api/admin/photos/${deletePhoto.id}`);
        setPhotos((prev) => prev.filter((p) => p.id !== deletePhoto.id));
        setNotice({ type: 'ok', text: 'Foto berhasil dihapus.' });
        setDeletePhoto(null);
      } else if (deleteAlbum) {
        await apiMutate('DELETE', `/api/admin/albums/${deleteAlbum.id}`);
        setAlbums((prev) => prev.filter((a) => a.id !== deleteAlbum.id));
        setPhotos((prev) =>
          prev.map((p) =>
            p.albumId === deleteAlbum.id ? { ...p, albumId: null, albumTitle: null } : p,
          ),
        );
        setNotice({ type: 'ok', text: 'Album berhasil dihapus.' });
        setDeleteAlbum(null);
      }
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus item.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminLayout title="Kelola Galeri Kegiatan">
      <div className="space-y-8">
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Batch Upload Form */}
          <form
            onSubmit={handleBatchUpload}
            className="lg:col-span-7 rounded-2xl border border-border-hair bg-surface p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-ink">
              Unggah Foto Kegiatan (Bisa Banyak Sekaligus)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="upload-album" className="block text-sm font-medium text-ink mb-1.5">
                  Pilih Album (Opsional)
                </label>
                <select
                  id="upload-album"
                  value={uploadAlbumId}
                  onChange={(e) => setUploadAlbumId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
                >
                  <option value="">Tanpa Album</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="upload-caption"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Keterangan Awal (Opsional)
                </label>
                <input
                  id="upload-caption"
                  type="text"
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  placeholder="Contoh: Senam pagi Jumat ceria"
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
                />
              </div>
            </div>

            <div>
              <label htmlFor="upload-files" className="block text-sm font-medium text-ink mb-1.5">
                Pilih File Foto (JPG, PNG, WebP · Maks. 5 MB/foto, hingga 10 foto)
              </label>
              <input
                id="upload-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSelectedFiles(e.target.files)}
                className="block w-full text-sm text-ink-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-tint file:text-emerald-primary hover:file:bg-emerald-tint/80"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-lg"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{uploading ? 'Mengunggah...' : 'Unggah Foto'}</span>
            </button>
          </form>

          {/* Album Creator */}
          <form
            onSubmit={handleCreateAlbum}
            className="lg:col-span-5 rounded-2xl border border-border-hair bg-surface p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-ink">Buat Album Baru</h2>
            <div>
              <label htmlFor="album-title" className="block text-sm font-medium text-ink mb-1.5">
                Nama Album *
              </label>
              <input
                id="album-title"
                type="text"
                required
                value={albumTitle}
                onChange={(e) => setAlbumTitle(e.target.value)}
                placeholder="Contoh: Wisuda Angkatan 2026"
                className="w-full px-3 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <div>
              <label htmlFor="album-desc" className="block text-sm font-medium text-ink mb-1.5">
                Deskripsi Singkat
              </label>
              <input
                id="album-desc"
                type="text"
                value={albumDesc}
                onChange={(e) => setAlbumDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <button
              type="submit"
              disabled={creatingAlbum}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-ink bg-surface-soft hover:bg-border-hair/60 border border-border-hair rounded-lg"
            >
              <FolderPlus className="w-4 h-4 text-emerald-primary" aria-hidden="true" />
              <span>{creatingAlbum ? 'Menyimpan...' : 'Tambah Album'}</span>
            </button>

            {albums.length > 0 && (
              <div className="pt-2 border-t border-border-hair space-y-2">
                <p className="text-xs font-semibold text-ink-muted">Daftar Album</p>
                <ul className="space-y-1.5">
                  {albums.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between text-xs text-ink py-1"
                    >
                      <span className="truncate pr-2">{a.title}</span>
                      <button
                        type="button"
                        onClick={() => setDeleteAlbum(a)}
                        aria-label={`Hapus album ${a.title}`}
                        className="text-red-700 hover:underline shrink-0"
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>

        {/* Photos Grid */}
        <section className="space-y-4">
          <h2 className="font-display text-base font-bold text-ink">
            Semua Foto ({photos.length})
          </h2>
          {loading ? (
            <div className="h-48 rounded-xl bg-surface-soft animate-pulse" />
          ) : photos.length === 0 ? (
            <div className="p-8 rounded-xl border border-border-hair bg-surface text-center text-sm text-ink-muted">
              Belum ada foto di galeri.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl border border-border-hair bg-surface overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-surface-soft">
                    <SafeImage
                      src={photo.url}
                      alt={photo.caption || 'Foto galeri'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-xs text-ink-subtle">
                        {photo.albumTitle || 'Tanpa Album'}
                      </p>
                      <input
                        type="text"
                        defaultValue={photo.caption}
                        aria-label={`Keterangan foto ${photo.id}`}
                        onBlur={(e) => handleCaptionBlur(photo, e.target.value)}
                        placeholder="Tambah keterangan..."
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-border-hair bg-canvas"
                      />
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setDeletePhoto(photo)}
                        aria-label={`Hapus foto ${photo.caption || photo.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus Foto</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deletePhoto || deleteAlbum)}
        title={deletePhoto ? 'Hapus Foto?' : 'Hapus Album?'}
        message={
          deletePhoto
            ? 'Foto ini akan dihapus permanen dari galeri sekolah.'
            : `Album "${deleteAlbum?.title ?? ''}" akan dihapus. Foto di dalamnya tetap aman tanpa album.`
        }
        busy={deleting}
        onCancel={() => {
          setDeletePhoto(null);
          setDeleteAlbum(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
