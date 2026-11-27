/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { RequireAdmin } from './components/AdminLayout';
import { AuthProvider } from './context/AuthContext';
import { SchoolProvider } from './context/SchoolContext';
import { ContactPage } from './pages/public/ContactPage';
import { GalleryPage } from './pages/public/GalleryPage';
import { HomePage } from './pages/public/HomePage';
import { NewsDetailPage } from './pages/public/NewsDetailPage';
import { NewsListPage } from './pages/public/NewsListPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { ProfilePage } from './pages/public/ProfilePage';
import { ProgramsPage } from './pages/public/ProgramsPage';
import { RegistrationPage } from './pages/public/RegistrationPage';
import { TeachersPage } from './pages/public/TeachersPage';

const AdminAccountsPage = lazy(() =>
  import('./pages/admin/AdminAccountsPage').then((m) => ({ default: m.AdminAccountsPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminGalleryPage = lazy(() =>
  import('./pages/admin/AdminGalleryPage').then((m) => ({ default: m.AdminGalleryPage })),
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminPostsPage = lazy(() =>
  import('./pages/admin/AdminPostsPage').then((m) => ({ default: m.AdminPostsPage })),
);
const AdminRegistrationsPage = lazy(() =>
  import('./pages/admin/AdminRegistrationsPage').then((m) => ({ default: m.AdminRegistrationsPage })),
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
);
const AdminTeachersPage = lazy(() =>
  import('./pages/admin/AdminTeachersPage').then((m) => ({ default: m.AdminTeachersPage })),
);

export default function App() {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuthProvider>
            <SchoolProvider>
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center bg-canvas text-ink-muted text-sm">
                    Memuat halaman...
                  </div>
                }
              >
                <Routes>
                  {/* Halaman Publik */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/profil" element={<ProfilePage />} />
                  <Route path="/guru" element={<TeachersPage />} />
                  <Route path="/program" element={<ProgramsPage />} />
                  <Route path="/berita" element={<NewsListPage />} />
                  <Route path="/berita/:slug" element={<NewsDetailPage />} />
                  <Route path="/galeri" element={<GalleryPage />} />
                  <Route path="/pendaftaran" element={<RegistrationPage />} />
                  <Route path="/kontak" element={<ContactPage />} />

                  {/* Halaman Admin */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route element={<RequireAdmin />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/pendaftar" element={<AdminRegistrationsPage />} />
                    <Route path="/admin/berita" element={<AdminPostsPage />} />
                    <Route path="/admin/galeri" element={<AdminGalleryPage />} />
                    <Route path="/admin/guru" element={<AdminTeachersPage />} />
                    <Route path="/admin/pengaturan" element={<AdminSettingsPage />} />
                    <Route path="/admin/akun" element={<AdminAccountsPage />} />
                  </Route>

                  {/* 404 */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </SchoolProvider>
          </AuthProvider>
        </BrowserRouter>
      </MotionConfig>
    </LazyMotion>
  );
}
