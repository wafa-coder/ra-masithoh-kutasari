import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, MessageCircle, X } from 'lucide-react';
import { m } from 'motion/react';
import { useSchool } from '../context/SchoolContext';
import { buildWhatsappUrl, isRegistrationEnabled, safeUrlOrEmpty } from '../lib/validators';

const NAV_ITEMS = [
  { to: '/profil', label: 'Profil' },
  { to: '/guru', label: 'Guru' },
  { to: '/program', label: 'Program' },
  { to: '/berita', label: 'Berita' },
  { to: '/galeri', label: 'Galeri' },
  { to: '/kontak', label: 'Kontak' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const { settings } = useSchool();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const schoolName = settings?.schoolName || 'RA Masithoh Kutasari';
  const waUrl = settings?.whatsapp
    ? buildWhatsappUrl(
        settings.whatsapp,
        `Assalamu'alaikum, saya ingin bertanya mengenai ${schoolName}.`,
      )
    : '';
  const logoUrl = settings?.logoUrl ? safeUrlOrEmpty(settings.logoUrl) : '';
  const registrationEnabled = isRegistrationEnabled(settings);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Top Bar Contract: Zone 1 (Brand) — Zone 2 (Single-line links) — Zone 3 (1 Primary CTA) */}
      <header className="sticky top-0 z-40 bg-canvas/85 backdrop-blur-md border-b border-border-hair/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 min-w-0 font-display text-base sm:text-[19px] font-bold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-emerald-primary rounded"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`Logo ${schoolName}`}
                className="w-8 h-8 rounded-lg object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : null}
            <span className="truncate">{schoolName}</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-6 xl:gap-7 text-sm font-medium text-ink-muted"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-emerald-primary rounded ${
                    isActive
                      ? 'text-emerald-primary font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-0.5 after:bg-emerald-primary after:rounded-full'
                      : ''
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {registrationEnabled ? (
              <Link
                to="/pendaftaran"
                className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl shadow-[0_2px_10px_-2px_rgba(23,105,63,0.35)] hover:-translate-y-0.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-primary"
              >
                Daftar PPDB
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Pendaftaran murid baru sedang ditutup"
                className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-ink-muted bg-surface-soft border border-border-hair rounded-xl opacity-75 cursor-not-allowed whitespace-nowrap shrink-0"
              >
                Pendaftaran Ditutup
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-border-hair bg-surface text-ink hover:bg-surface-soft transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi seluler"
            className="lg:hidden border-t border-border-hair bg-surface px-4 sm:px-6 py-4 space-y-1 shadow-lg max-h-[calc(100dvh-4rem)] overflow-y-auto"
          >
            <NavLink
              to="/"
              end
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-3 min-h-[44px] rounded-xl text-base font-medium transition-colors ${
                  isActive ? 'bg-emerald-tint text-emerald-primary' : 'text-ink hover:bg-surface-soft'
                }`
              }
            >
              Beranda
            </NavLink>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3.5 py-3 min-h-[44px] rounded-xl text-base font-medium transition-colors ${
                    isActive ? 'bg-emerald-tint text-emerald-primary' : 'text-ink hover:bg-surface-soft'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 sm:hidden">
              {registrationEnabled ? (
                <Link
                  to="/pendaftaran"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center px-4 py-3 min-h-[44px] text-base font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl"
                >
                  Daftar Murid Baru (PPDB)
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="block w-full text-center px-4 py-3 min-h-[44px] text-base font-semibold text-ink-muted bg-surface-soft border border-border-hair rounded-xl opacity-75 cursor-not-allowed"
                >
                  Daftar Murid Baru (Ditutup)
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      <m.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1"
      >
        {children}
      </m.main>

      {/* Modern Deep Botanical Footer */}
      <footer className="mt-16 sm:mt-20 lg:mt-24 bg-forest-deep text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12">
          <div className="sm:col-span-2 lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`Logo ${schoolName}`}
                  className="w-9 h-9 rounded-lg object-cover shrink-0 bg-white"
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <h2 className="font-display text-xl font-bold tracking-tight text-white">
                {schoolName}
              </h2>
            </div>
            <p className="text-sm text-white/75 leading-relaxed max-w-md tracking-[0.01em]">
              {settings?.tagline ||
                'Pendidikan Anak Usia Dini Islami yang Hangat & Ramah Anak'}
            </p>
            {settings?.address && (
              <p className="text-sm text-white/65 leading-relaxed max-w-md break-words">
                {settings.address}
              </p>
            )}
          </div>

          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="font-display text-sm font-semibold text-white tracking-[0.01em]">
              Tautan Sekolah
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/profil" className="hover:text-white transition-colors inline-block py-0.5">
                  Profil &amp; Visi Misi
                </Link>
              </li>
              <li>
                <Link to="/guru" className="hover:text-white transition-colors inline-block py-0.5">
                  Guru &amp; Staf
                </Link>
              </li>
              <li>
                <Link to="/program" className="hover:text-white transition-colors inline-block py-0.5">
                  Program &amp; Jadwal
                </Link>
              </li>
              <li>
                <Link to="/berita" className="hover:text-white transition-colors inline-block py-0.5">
                  Berita &amp; Pengumuman
                </Link>
              </li>
              <li>
                <Link to="/galeri" className="hover:text-white transition-colors inline-block py-0.5">
                  Galeri Kegiatan
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3.5">
            <h3 className="font-display text-sm font-semibold text-white tracking-[0.01em]">
              Layanan &amp; Informasi
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75 break-words">
              <li>
                <Link to="/pendaftaran" className="hover:text-white transition-colors inline-block py-0.5">
                  Pendaftaran Murid Baru
                </Link>
              </li>
              <li>
                <Link to="/kontak" className="hover:text-white transition-colors inline-block py-0.5">
                  Kontak &amp; Peta Lokasi
                </Link>
              </li>
              {settings?.serviceHours && <li>Jam Layanan: {settings.serviceHours}</li>}
              {settings?.email && <li className="break-all">Email: {settings.email}</li>}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 sm:pb-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60 text-center sm:text-left">
            <p>© {new Date().getFullYear()} {schoolName}. Seluruh hak cipta dilindungi.</p>
            <Link to="/admin" className="hover:text-white transition-colors">
              Portal Pengelola Sekolah
            </Link>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp CTA — icon-only circle on small phones, labeled on sm+ */}
      {waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hubungi sekolah lewat WhatsApp"
          className="fixed bottom-4 right-4 z-30 inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:px-4 rounded-full bg-emerald-primary hover:bg-emerald-hover text-white text-sm font-semibold shadow-lg shadow-emerald-950/20 hover:-translate-y-0.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-primary"
        >
          <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline whitespace-nowrap">WhatsApp Sekolah</span>
        </a>
      )}
    </div>
  );
}
