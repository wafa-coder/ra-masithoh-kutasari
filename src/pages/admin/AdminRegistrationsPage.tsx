import { useCallback, useEffect, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { apiDownload, apiGet, apiMutate } from '../../lib/api';
import type { Registration, RegistrationStatus } from '../../lib/types';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { buildWhatsappUrl, formatIndonesianDate } from '../../lib/validators';

const STATUS_OPTIONS: Array<{ value: '' | RegistrationStatus; label: string }> = [
  { value: '', label: 'Semua' },
  { value: 'BARU', label: 'Baru' },
  { value: 'DIPROSES', label: 'Diproses' },
  { value: 'DITERIMA', label: 'Diterima' },
  { value: 'DITOLAK', label: 'Ditolak' },
];

export function AdminRegistrationsPage() {
  const [items, setItems] = useState<Registration[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | RegistrationStatus>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Registration | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useDocumentMeta({
    title: 'Data Pendaftar PPDB – Admin RA Masyitoh Kutasari',
    description: 'Kelola calon murid baru yang mendaftar melalui website.',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiGet<{ registrations: Registration[] }>(
        `/api/admin/registrations?${params.toString()}`,
      );
      setItems(res.registrations);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat data pendaftar.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleStatusChange(id: number, nextStatus: RegistrationStatus) {
    setNotice(null);
    try {
      await apiMutate('PATCH', `/api/admin/registrations/${id}/status`, { status: nextStatus });
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)),
      );
      setNotice({ type: 'ok', text: 'Status pendaftar berhasil diperbarui.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengubah status pendaftar.',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiMutate('DELETE', `/api/admin/registrations/${deleteTarget.id}`);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setNotice({ type: 'ok', text: `Data pendaftar ${deleteTarget.childName} telah dihapus.` });
      setDeleteTarget(null);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus data pendaftar.',
      });
    } finally {
      setDeleting(false);
    }
  }

  const exportUrl = `/api/admin/registrations/export${statusFilter ? `?status=${statusFilter}` : ''}`;

  async function handleExportCsv() {
    setNotice(null);
    setExporting(true);
    try {
      await apiDownload(
        exportUrl,
        `pendaftar-ra-masithoh-${new Date().toISOString().slice(0, 10)}.csv`,
      );
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengekspor data pendaftar.',
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminLayout title="Data Pendaftar">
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

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Segmented status tabs */}
          <div
            role="tablist"
            aria-label="Filter status pendaftar"
            className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-surface-soft rounded-xl border border-border-hair max-w-full sm:w-fit overflow-x-auto"
          >
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value || 'all'}
                type="button"
                role="tab"
                aria-selected={statusFilter === opt.value}
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === opt.value
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari nama anak, orang tua, atau nomor WhatsApp"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau nomor WA..."
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-border-hair bg-surface"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{exporting ? 'Menyiapkan...' : 'Ekspor CSV'}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="h-48 rounded-xl bg-surface-soft animate-pulse" />
        ) : items.length === 0 ? (
          <div className="p-10 rounded-xl border border-border-hair bg-surface text-center text-sm text-ink-muted">
            Tidak ada data pendaftar yang cocok dengan filter saat ini.
          </div>
        ) : (
          <>
            {/* Mobile & small-tablet card view */}
            <div className="md:hidden space-y-3">
              {items.map((reg) => {
                const waHref = buildWhatsappUrl(
                  reg.whatsapp,
                  `Assalamu'alaikum Bapak/Ibu ${reg.parentName}, kami dari panitia PPDB RA Masyitoh Kutasari menindaklanjuti pendaftaran ananda ${reg.childName}.`,
                );
                return (
                  <div
                    key={reg.id}
                    className="p-4 rounded-xl border border-border-hair bg-surface space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono tabular-nums text-[11px] text-ink-subtle">
                          PPDB-{String(reg.id).padStart(4, '0')} · {formatIndonesianDate(reg.createdAt)}
                        </p>
                        <p className="font-semibold text-base text-ink mt-0.5">{reg.childName}</p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · Lahir {reg.birthDate}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reg)}
                        aria-label={`Hapus pendaftar ${reg.childName}`}
                        className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-red-700 hover:bg-red-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs space-y-1 pt-2 border-t border-border-hair">
                      <p className="text-ink">
                        <span className="text-ink-subtle">Orang Tua: </span>
                        <span className="font-medium">{reg.parentName}</span>
                      </p>
                      <p>
                        <span className="text-ink-subtle">WhatsApp: </span>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono tabular-nums text-emerald-primary hover:underline"
                        >
                          {reg.whatsapp}
                        </a>
                      </p>
                      <p className="text-ink-muted leading-relaxed break-words">
                        <span className="text-ink-subtle">Alamat: </span>
                        {reg.address}
                      </p>
                      {reg.notes && (
                        <p className="text-ink-subtle break-words">Catatan: {reg.notes}</p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-border-hair flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-ink-muted">Status:</span>
                      <select
                        aria-label={`Ubah status ${reg.childName}`}
                        value={reg.status}
                        onChange={(e) =>
                          handleStatusChange(reg.id, e.target.value as RegistrationStatus)
                        }
                        className="px-3 py-2 text-xs font-medium rounded-lg border border-border-hair bg-canvas text-ink"
                      >
                        <option value="BARU">BARU</option>
                        <option value="DIPROSES">DIPROSES</option>
                        <option value="DITERIMA">DITERIMA</option>
                        <option value="DITOLAK">DITOLAK</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block rounded-xl border border-border-hair bg-surface overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-hair bg-surface-soft text-xs text-ink-muted">
                  <tr>
                    <th scope="col" className="py-3 px-4 font-semibold">No.</th>
                    <th scope="col" className="py-3 px-4 font-semibold">Data Anak</th>
                    <th scope="col" className="py-3 px-4 font-semibold">Orang Tua &amp; Kontak</th>
                    <th scope="col" className="py-3 px-4 font-semibold">Alamat &amp; Catatan</th>
                    <th scope="col" className="py-3 px-4 font-semibold">Status</th>
                    <th scope="col" className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hair align-top">
                  {items.map((reg) => {
                    const waHref = buildWhatsappUrl(
                      reg.whatsapp,
                      `Assalamu'alaikum Bapak/Ibu ${reg.parentName}, kami dari panitia PPDB RA Masyitoh Kutasari menindaklanjuti pendaftaran ananda ${reg.childName}.`,
                    );
                    return (
                      <tr key={reg.id} className="hover:bg-canvas">
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-ink-subtle whitespace-nowrap">
                          PPDB-{String(reg.id).padStart(4, '0')}
                          <div className="mt-1">{formatIndonesianDate(reg.createdAt)}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-ink">{reg.childName}</p>
                          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                            {reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · Lahir {reg.birthDate}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-ink">{reg.parentName}</p>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono tabular-nums text-xs text-emerald-primary hover:underline mt-0.5 inline-block"
                          >
                            {reg.whatsapp}
                          </a>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-xs text-ink-muted leading-relaxed">{reg.address}</p>
                          {reg.notes && (
                            <p className="text-xs text-ink-subtle mt-1">Catatan: {reg.notes}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Ubah status ${reg.childName}`}
                            value={reg.status}
                            onChange={(e) =>
                              handleStatusChange(reg.id, e.target.value as RegistrationStatus)
                            }
                            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-border-hair bg-canvas text-ink"
                          >
                            <option value="BARU">BARU</option>
                            <option value="DIPROSES">DIPROSES</option>
                            <option value="DITERIMA">DITERIMA</option>
                            <option value="DITOLAK">DITOLAK</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(reg)}
                            aria-label={`Hapus pendaftar ${reg.childName}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Pendaftar?"
        message={`Data pendaftaran atas nama "${deleteTarget?.childName ?? ''}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
