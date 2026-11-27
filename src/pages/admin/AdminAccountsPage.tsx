import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { ApiError, apiGet, apiMutate } from '../../lib/api';
import type { AdminUser } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { formatIndonesianDate } from '../../lib/validators';

export function AdminAccountsPage() {
  const { admin: currentAdmin } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  // New admin state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  useDocumentMeta({
    title: 'Akun Admin – Admin RA Masyitoh Kutasari',
    description: 'Ganti kata sandi dan kelola akun pengelola website.',
  });

  const loadAdmins = useCallback(async () => {
    try {
      const res = await apiGet<{ admins: AdminUser[] }>('/api/admin/accounts');
      setAdmins(res.admins);
    } catch {}
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (newPassword !== confirmPassword) {
      setNotice({ type: 'err', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    setChangingPw(true);
    try {
      const res = await apiMutate<{ message: string }>('POST', '/api/admin/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice({ type: 'ok', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Gagal mengganti kata sandi.',
      });
    } finally {
      setChangingPw(false);
    }
  }

  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    setCreatingAdmin(true);
    try {
      const res = await apiMutate<{ admin: AdminUser; message: string }>(
        'POST',
        '/api/admin/accounts',
        { name: newName, email: newEmail, password: newAdminPassword },
      );
      setAdmins((prev) => [...prev, res.admin]);
      setNewName('');
      setNewEmail('');
      setNewAdminPassword('');
      setNotice({ type: 'ok', text: res.message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Gagal menambah akun admin.',
      });
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiMutate<{ message: string }>(
        'DELETE',
        `/api/admin/accounts/${deleteTarget.id}`,
      );
      setAdmins((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setNotice({ type: 'ok', text: res.message });
      setDeleteTarget(null);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Gagal menghapus akun admin.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminLayout title="Akun Pengelola">
      <div className="space-y-8 max-w-4xl">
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Ganti Kata Sandi */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-border-hair bg-surface p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-ink">Ganti Kata Sandi Saya</h2>
            <div>
              <label htmlFor="pw-current" className="block text-sm font-medium text-ink mb-1.5">
                Kata Sandi Saat Ini
              </label>
              <input
                id="pw-current"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <div>
              <label htmlFor="pw-new" className="block text-sm font-medium text-ink mb-1.5">
                Kata Sandi Baru (Minimal 8 karakter)
              </label>
              <input
                id="pw-new"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <div>
              <label htmlFor="pw-confirm" className="block text-sm font-medium text-ink mb-1.5">
                Ulangi Kata Sandi Baru
              </label>
              <input
                id="pw-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <button
              type="submit"
              disabled={changingPw}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-lg"
            >
              {changingPw ? 'Menyimpan...' : 'Perbarui Kata Sandi'}
            </button>
          </form>

          {/* Tambah Admin Lain */}
          <form
            onSubmit={handleCreateAdmin}
            className="rounded-2xl border border-border-hair bg-surface p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-ink">Tambah Admin Sekolah</h2>
            <div>
              <label htmlFor="new-a-name" className="block text-sm font-medium text-ink mb-1.5">
                Nama Guru / Staf
              </label>
              <input
                id="new-a-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <div>
              <label htmlFor="new-a-email" className="block text-sm font-medium text-ink mb-1.5">
                Email
              </label>
              <input
                id="new-a-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <div>
              <label htmlFor="new-a-pw" className="block text-sm font-medium text-ink mb-1.5">
                Kata Sandi Awal (Minimal 8 karakter)
              </label>
              <input
                id="new-a-pw"
                type="password"
                required
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-border-hair bg-canvas"
              />
            </div>
            <button
              type="submit"
              disabled={creatingAdmin}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-surface-soft hover:bg-border-hair/60 border border-border-hair rounded-lg"
            >
              <UserPlus className="w-4 h-4 text-emerald-primary" aria-hidden="true" />
              <span>{creatingAdmin ? 'Menyimpan...' : 'Tambah Akun Admin'}</span>
            </button>
          </form>
        </div>

        {/* List Admin */}
        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-ink">Daftar Akun Pengelola</h2>
          <div className="rounded-xl border border-border-hair bg-surface divide-y divide-border-hair">
            {admins.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink break-words">
                    {item.name}
                    {currentAdmin?.id === item.id ? ' (Anda)' : ''}
                  </p>
                  <p className="text-xs text-ink-muted break-all">
                    {item.email} · Dibuat {formatIndonesianDate(item.createdAt)}
                  </p>
                </div>
                {currentAdmin?.id !== item.id && admins.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Hapus akun ${item.email}`}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg shrink-0 self-start sm:self-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Akun Admin?"
        message={`Akun pengelola "${deleteTarget?.name ?? ''}" (${deleteTarget?.email ?? ''}) tidak akan bisa masuk lagi.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
