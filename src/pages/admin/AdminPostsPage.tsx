import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SafeImage } from '../../components/SafeImage';
import { ApiError, apiGet, apiMutate, apiUpload } from '../../lib/api';
import type { Post, PostStatus } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { formatIndonesianDate } from '../../lib/validators';

export function AdminPostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Post | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('<p></p>');
  const [coverImage, setCoverImage] = useState('');
  const [status, setStatus] = useState<PostStatus>('PUBLISHED');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentMeta({
    title: 'Kelola Berita – Admin RA Masithoh Kutasari',
    description: 'Tambah, ubah, dan terbitkan berita atau pengumuman sekolah.',
  });

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<{ posts: Post[] }>('/api/admin/posts');
      setPosts(res.posts);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat daftar berita.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  function openNewForm() {
    setEditing(null);
    setTitle('');
    setSlug('');
    setSummary('');
    setContent('<p></p>');
    setCoverImage('');
    setStatus('PUBLISHED');
    setFieldErrors({});
    setIsFormOpen(true);
  }

  function openEditForm(post: Post) {
    setEditing(post);
    setTitle(post.title);
    setSlug(post.slug);
    setSummary(post.summary);
    setContent(post.content);
    setCoverImage(post.coverImage);
    setStatus(post.status);
    setFieldErrors({});
    setIsFormOpen(true);
  }

  async function handleCoverUpload(file: File | undefined) {
    if (!file) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiUpload<{ url: string }>('/api/admin/upload', fd);
      setCoverImage(res.url);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah gambar sampul.',
      });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setNotice(null);
    setSaving(true);
    try {
      if (editing) {
        const res = await apiMutate<{ post: Post; message: string }>(
          'PUT',
          `/api/admin/posts/${editing.id}`,
          { title, slug, summary, content, coverImage, status },
        );
        setPosts((prev) => prev.map((p) => (p.id === editing.id ? res.post : p)));
        setNotice({ type: 'ok', text: res.message });
      } else {
        const res = await apiMutate<{ post: Post; message: string }>(
          'POST',
          '/api/admin/posts',
          { title, slug, summary, content, coverImage, status },
        );
        setPosts((prev) => [res.post, ...prev]);
        setNotice({ type: 'ok', text: res.message });
      }
      setIsFormOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setNotice({ type: 'err', text: err.message });
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setNotice({ type: 'err', text: 'Gagal menyimpan berita.' });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiMutate('DELETE', `/api/admin/posts/${deleteTarget.id}`);
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setNotice({ type: 'ok', text: `Berita "${deleteTarget.title}" berhasil dihapus.` });
      setDeleteTarget(null);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus berita.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminLayout title="Kelola Berita & Pengumuman">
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

        {isFormOpen ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-border-hair bg-surface p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-border-hair pb-4">
              <h2 className="font-display text-lg font-bold text-ink">
                {editing ? 'Ubah Berita' : 'Tulis Berita Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="text-sm text-ink-muted hover:text-ink"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="post-title" className="block text-sm font-medium text-ink mb-1.5">
                  Judul Berita *
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
                />
                {fieldErrors.title && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.title}</p>
                )}
              </div>

              <div>
                <label htmlFor="post-slug" className="block text-sm font-medium text-ink mb-1.5">
                  Slug URL (Opsional, otomatis dari judul)
                </label>
                <input
                  id="post-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="kegiatan-manasik-haji"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="post-summary" className="block text-sm font-medium text-ink mb-1.5">
                Ringkasan Singkat *
              </label>
              <textarea
                id="post-summary"
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
              />
              {fieldErrors.summary && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.summary}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-ink">Gambar Sampul</label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-border-hair bg-surface-soft hover:bg-border-hair/50 cursor-pointer">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{uploadingCover ? 'Mengunggah...' : 'Unggah Gambar'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                    />
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage('')}
                      className="text-xs text-red-700 hover:underline"
                    >
                      Hapus Sampul
                    </button>
                  )}
                </div>
                {coverImage && (
                  <div className="w-44 aspect-[4/3] rounded-lg overflow-hidden border border-border-hair">
                    <SafeImage src={coverImage} alt="Sampul berita" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="post-status" className="block text-sm font-medium text-ink mb-1.5">
                  Status Publikasi
                </label>
                <select
                  id="post-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PostStatus)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
                >
                  <option value="PUBLISHED">Terbitkan (Tampil di Website)</option>
                  <option value="DRAFT">Simpan sebagai Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="post-content" className="block text-sm font-medium text-ink mb-1.5">
                Isi Berita *
              </label>
              <RichTextEditor id="post-content" value={content} onChange={setContent} />
              {fieldErrors.content && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.content}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 text-sm font-medium text-ink bg-surface-soft rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-lg"
              >
                {saving ? 'Menyimpan...' : 'Simpan Berita'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                Kelola berita kegiatan, pengumuman libur, dan informasi orang tua murid.
              </p>
              <button
                type="button"
                onClick={openNewForm}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-lg whitespace-nowrap shrink-0 w-full sm:w-auto"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tulis Berita</span>
              </button>
            </div>

            {loading ? (
              <div className="h-48 rounded-xl bg-surface-soft animate-pulse" />
            ) : posts.length === 0 ? (
              <div className="p-10 rounded-xl border border-border-hair bg-surface text-center text-sm text-ink-muted">
                Belum ada berita. Klik "Tulis Berita" untuk membuat pengumuman pertama.
              </div>
            ) : (
              <div className="rounded-xl border border-border-hair bg-surface divide-y divide-border-hair">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-20 h-16 rounded-lg overflow-hidden border border-border-hair shrink-0 bg-surface-soft">
                        <SafeImage
                          src={post.coverImage}
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-display font-semibold text-base text-ink truncate">
                          {post.title}
                        </h3>
                        <p className="text-xs text-ink-subtle">
                          <span>{post.status === 'PUBLISHED' ? 'Terbit' : 'Draft'}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatIndonesianDate(post.updatedAt)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(post)}
                        aria-label={`Ubah berita ${post.title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface-soft hover:bg-border-hair/60 rounded-lg"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        aria-label={`Hapus berita ${post.title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Berita?"
        message={`Berita berjudul "${deleteTarget?.title ?? ''}" akan dihapus dari website.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
