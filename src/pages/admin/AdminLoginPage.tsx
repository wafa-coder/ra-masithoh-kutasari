import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError, apiMutate } from '../../lib/api';
import type { AdminUser } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';

export function AdminLoginPage() {
  const { admin, initialized, loading, setAdminUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useDocumentMeta({
    title: initialized
      ? 'Masuk Pengelola – RA Masithoh Kutasari'
      : 'Aktivasi Admin Pertama – RA Masithoh Kutasari',
    description: 'Halaman masuk pengelola konten website RA Masithoh Kutasari.',
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-ink-muted text-sm">
        Memuat...
      </div>
    );
  }

  if (admin) {
    return <Navigate to="/admin" replace />;
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await apiMutate<{ admin: AdminUser; token: string }>('POST', '/api/auth/login', {
        email,
        password,
        rememberMe,
      });
      setAdminUser(res.admin, res.token, rememberMe);
      navigate('/admin');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setError('Gagal masuk ke halaman admin.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBootstrapSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'Konfirmasi kata sandi tidak cocok.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiMutate<{ admin: AdminUser; token: string }>(
        'POST',
        '/api/auth/bootstrap',
        {
          name,
          email,
          password,
          rememberMe,
        },
      );
      setAdminUser(res.admin, res.token, rememberMe);
      navigate('/admin');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setError('Gagal mengaktifkan akun admin.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-tint text-emerald-primary mb-1">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">
            {initialized ? 'Masuk Pengelola Sekolah' : 'Aktivasi Akun Admin Pertama'}
          </h1>
          <p className="text-sm text-ink-muted">
            {initialized
              ? 'Masuk untuk memperbarui berita, foto kegiatan, guru, dan data pendaftar.'
              : 'Belum ada akun admin terdaftar. Buat akun pengelola utama untuk memulai.'}
          </p>
        </div>

        <div className="rounded-3xl border border-border-hair bg-surface p-6 sm:p-8 space-y-5 shadow-[0_14px_38px_-14px_rgba(15,36,25,0.09)]">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={initialized ? handleLoginSubmit : handleBootstrapSubmit}
            className="space-y-4"
            noValidate
          >
            {!initialized && (
              <div>
                <label htmlFor="admin-name" className="block text-sm font-medium text-ink mb-1.5">
                  Nama Pengelola
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Ibu Siti / Operator Sekolah"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary focus:ring-2 focus:ring-emerald-primary/15"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-ink mb-1.5">
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sekolah.sch.id"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary focus:ring-2 focus:ring-emerald-primary/15"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-ink mb-1.5"
              >
                Kata Sandi
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete={initialized ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={initialized ? 'Masukkan kata sandi' : 'Minimal 8 karakter'}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary focus:ring-2 focus:ring-emerald-primary/15"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.password}</p>
              )}
            </div>

            {!initialized && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Ulangi Kata Sandi
                </label>
                <input
                  id="admin-confirm-password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border-hair bg-canvas text-ink focus:outline-none focus:border-emerald-primary focus:ring-2 focus:ring-emerald-primary/15"
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            )}

            <label
              htmlFor="admin-remember-me"
              className="flex items-start gap-2.5 cursor-pointer select-none py-1 min-h-[44px]"
            >
              <input
                id="admin-remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-emerald-primary rounded shrink-0"
              />
              <span className="text-sm text-ink leading-snug">
                <span className="font-medium block">Ingat sesi saya</span>
                <span className="text-xs text-ink-muted block">
                  Tetap masuk di perangkat ini hingga 30 hari kecuali Anda menekan tombol Keluar.
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-xl shadow-[0_4px_14px_-4px_rgba(23,105,63,0.4)] transition-all"
            >
              {submitting
                ? 'Memproses...'
                : initialized
                  ? 'Masuk ke Admin'
                  : 'Aktifkan Akun & Masuk'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-ink-muted">
          <Link to="/" className="hover:text-emerald-primary">
            &larr; Kembali ke Beranda Sekolah
          </Link>
        </p>
      </div>
    </div>
  );
}
