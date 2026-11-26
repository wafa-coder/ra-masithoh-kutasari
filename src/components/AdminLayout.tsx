import { useState, type ReactNode } from 'react';
import { Outlet, Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  FileText,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/pendaftar', label: 'Data Pendaftar', icon: UserPlus, end: false },
  { to: '/admin/berita', label: 'Kelola Berita', icon: FileText, end: false },
  { to: '/admin/galeri', label: 'Kelola Galeri', icon: Images, end: false },
  { to: '/admin/guru', label: 'Guru & Staf', icon: Users, end: false },
  { to: '/admin/pengaturan', label: 'Pengaturan Sekolah', icon: Settings, end: false },
  { to: '/admin/akun', label: 'Akun Admin', icon: ShieldCheck, end: false },
];

export function RequireAdmin() {
  const { admin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-ink-muted text-sm">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}

export function AdminLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { admin, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-ink-muted text-sm">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login');
  }

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border-hair bg-surface">
        <div className="h-16 px-5 flex items-center border-b border-border-hair">
          <Link to="/admin" className="font-display font-bold text-base text-ink truncate">
            Admin RA Masithoh
          </Link>
        </div>
        <nav aria-label="Menu admin" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-tint text-emerald-primary'
                      : 'text-ink-muted hover:bg-surface-soft hover:text-ink'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4 border-t border-border-hair">
          <div className="text-xs">
            <p className="font-semibold text-ink truncate">{admin.name}</p>
            <p className="text-ink-subtle truncate">{admin.email}</p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-ink/50"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-[min(18rem,85vw)] h-full bg-surface border-r border-border-hair flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-border-hair">
              <span className="font-display font-bold text-base text-ink truncate">Admin RA Masithoh</span>
              <button
                type="button"
                aria-label="Tutup menu admin"
                onClick={() => setSidebarOpen(false)}
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg hover:bg-surface-soft shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Menu admin seluler" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-emerald-tint text-emerald-primary'
                          : 'text-ink-muted hover:bg-surface-soft hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-border-hair flex gap-2">
              <Link
                to="/"
                className="flex-1 text-center px-3 py-2.5 text-xs font-medium bg-surface-soft rounded-lg"
              >
                Lihat Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 px-3 py-2.5 text-xs font-medium text-red-700 bg-red-50 rounded-lg"
              >
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-xs border-b border-border-hair px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu admin"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-border-hair bg-canvas shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-xl font-bold text-ink truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="text-xs sm:text-sm font-medium text-ink-muted hover:text-emerald-primary whitespace-nowrap"
            >
              Lihat Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto min-w-0">{children}</main>
      </div>
    </div>
  );
}
