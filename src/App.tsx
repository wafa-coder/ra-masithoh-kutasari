/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RequireAdmin } from './components/AdminLayout';
import { AuthProvider } from './context/AuthContext';
import { SchoolProvider } from './context/SchoolContext';
import { AdminAccountsPage } from './pages/admin/AdminAccountsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminGalleryPage } from './pages/admin/AdminGalleryPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminPostsPage } from './pages/admin/AdminPostsPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminTeachersPage } from './pages/admin/AdminTeachersPage';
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

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SchoolProvider>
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
        </SchoolProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
