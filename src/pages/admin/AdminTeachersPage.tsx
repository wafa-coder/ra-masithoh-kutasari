import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SafeImage } from '../../components/SafeImage';
import { ApiError, apiGet, apiMutate, apiUpload } from '../../lib/api';
import type { Teacher } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

export function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [photo, setPhoto] = useState('');
  const [sortOrder, setSortOrder] = useState(1);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentMeta({
    title: 'Guru & Staf – Admin RA Masithoh Kutasari',
    description: 'Tambah, ubah, hapus, dan atur urutan tampil guru dan staf sekolah.',
  });

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<{ teachers: Teacher[] }>('/api/admin/teachers');
      setTeachers(res.teachers);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat data guru.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  function openNew() {
    setEditing(null);
    setName('');
    setRole('');
    setBio('');
    setPhoto('');
    setSortOrder(teachers.length + 1);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEdit(t: Teacher) {
    setEditing(t);
    setName(t.name);
    setRole(t.role);
    setBio(t.bio);
    setPhoto(t.photo);
    setSortOrder(t.sortOrder);
    setFieldErrors({});
    setFormOpen(true);
  }

  async function handlePhotoUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiUpload<{ url: string }>('/api/admin/upload', fd);
      setPhoto(res.url);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah foto guru.',
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setNotice(null);
    setSaving(true);
    try {
      if (editing) {
        const res = await apiMutate<{ teacher: Teacher; message: string }>(
          'PUT',
          `/api/admin/teachers/${editing.id}`,
          { name, role, bio, photo, sortOrder },
        );
        setTeachers((prev) =>
          prev
            .map((t) => (t.id === editing.id ? res.teacher : t))
            .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
        );
        setNotice({ type: 'ok', text: res.message });
      } else {
        const res = await apiMutate<{ teacher: Teacher; message: string }>(
          'POST',
          '/api/admin/teachers',
          { name, role, bio, photo, sortOrder },
        );
        setTeachers((prev) =>
          [...prev, res.teacher].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
        );
        setNotice({ type: 'ok', text: res.message });
      }
      setFormOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setNotice({ type: 'err', text: err.message });
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setNotice({ type: 'err', text: 'Gagal menyimpan data guru.' });
      }
    } finally {
      setSaving(false);
    }
  }

  async function moveTeacher(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= teachers.length) return;
    const reordered = [...teachers];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const updated = reordered.map((t, idx) => ({ ...t, sortOrder: idx + 1 }));
    setTeachers(updated);

    try {
      await apiMutate('PATCH', '/api/admin/teachers/reorder', {
        orderedIds: updated.map((t) => t.id),
      });
      setNotice({ type: 'ok', text: 'Urutan tampilan guru diperbarui.' });
    } catch {
      setNotice({ type: 'err', text: 'Gagal memperbarui urutan guru.' });
      void loadTeachers();
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiMutate('DELETE', `/api/admin/teachers/${deleteTarget.id}`);
      setTeachers((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setNotice({ type: 'ok', text: `Data ${deleteTarget.name} berhasil dihapus.` });
      setDeleteTarget(null);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus data guru.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminLayout title="Kelola Guru & Staf">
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

        {formOpen ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-border-hair bg-surface p-6 space-y-5 max-w-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-hair pb-4">
              <h2 className="font-display text-lg font-bold text-ink">
                {editing ? 'Ubah Data Guru / Staf' : 'Tambah Guru / Staf Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-sm text-ink-muted hover:text-ink"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="teacher-name" className="block text-sm font-medium text-ink mb-1.5">
                  Nama Lengkap &amp; Gelar *
                </label>
                <input
                  id="teacher-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="teacher-role" className="block text-sm font-medium text-ink mb-1.5">
                  Jabatan *
                </label>
                <input
                  id="teacher-role"
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Contoh: Wali Kelas Kelompok A"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
                />
                {fieldErrors.role && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.role}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="teacher-bio" className="block text-sm font-medium text-ink mb-1.5">
                Deskripsi Singkat (Opsional)
              </label>
              <textarea
                id="teacher-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-ink">Foto Profil</label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-border-hair bg-surface-soft hover:bg-border-hair/50 cursor-pointer">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{uploading ? 'Mengunggah...' : 'Unggah Foto'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                    />
                  </label>
                  {photo && (
                    <button
                      type="button"
                      onClick={() => setPhoto('')}
                      className="text-xs text-red-700 hover:underline"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
                {photo && (
                  <div className="w-24 aspect-square rounded-lg overflow-hidden border border-border-hair">
                    <SafeImage src={photo} alt="Pratinjau foto guru" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="teacher-order" className="block text-sm font-medium text-ink mb-1.5">
                  Urutan Tampil
                </label>
                <input
                  id="teacher-order"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-28 px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 text-sm font-medium text-ink bg-surface-soft rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-lg"
              >
                {saving ? 'Menyimpan...' : 'Simpan Data'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                Atur daftar guru dan urutan tampilnya di halaman Guru &amp; Staf.
              </p>
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-lg whitespace-nowrap shrink-0 w-full sm:w-auto"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Guru</span>
              </button>
            </div>

            {loading ? (
              <div className="h-48 rounded-xl bg-surface-soft animate-pulse" />
            ) : teachers.length === 0 ? (
              <div className="p-10 rounded-xl border border-border-hair bg-surface text-center text-sm text-ink-muted">
                Belum ada data guru atau staf.
              </div>
            ) : (
              <div className="rounded-xl border border-border-hair bg-surface divide-y divide-border-hair">
                {teachers.map((teacher, idx) => (
                  <div
                    key={teacher.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-lg overflow-hidden border border-border-hair shrink-0 bg-surface-soft">
                        <SafeImage
                          src={teacher.photo}
                          alt={teacher.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-semibold text-base text-ink truncate">
                          {teacher.name}
                        </h3>
                        <p className="text-xs font-medium text-emerald-primary">{teacher.role}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveTeacher(idx, -1)}
                        aria-label={`Naikkan urutan ${teacher.name}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border-hair bg-canvas disabled:opacity-40 hover:bg-surface-soft"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === teachers.length - 1}
                        onClick={() => moveTeacher(idx, 1)}
                        aria-label={`Turunkan urutan ${teacher.name}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border-hair bg-canvas disabled:opacity-40 hover:bg-surface-soft"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(teacher)}
                        aria-label={`Ubah data ${teacher.name}`}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-ink bg-surface-soft hover:bg-border-hair/60 rounded-lg ml-1"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(teacher)}
                        aria-label={`Hapus data ${teacher.name}`}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg"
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
        title="Hapus Data Guru?"
        message={`Data atas nama "${deleteTarget?.name ?? ''}" akan dihapus dari halaman Guru & Staf.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
