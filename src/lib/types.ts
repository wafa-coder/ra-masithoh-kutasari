export type PostStatus = 'DRAFT' | 'PUBLISHED';
export type RegistrationStatus = 'BARU' | 'DIPROSES' | 'DITERIMA' | 'DITOLAK';
export type Gender = 'L' | 'P';

export interface ProgramItem {
  title: string;
  description: string;
  schedule: string;
}

export interface SiteSettings {
  schoolName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  logoUrl: string;
  welcomeMessage: string;
  principalName: string;
  history: string;
  vision: string;
  mission: string; // newline-separated items
  facilities: string; // newline-separated items
  programsJson: string; // JSON array of ProgramItem
  dailyScheduleJson: string; // JSON array of { time: string; activity: string }
  address: string;
  whatsapp: string;
  phone: string;
  email: string;
  serviceHours: string;
  mapsUrl: string;
  mapsEmbedUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  ppdbStatus: string;
  ppdbSchedule: string;
  ppdbRequirements: string; // newline-separated items
  ppdbFees: string; // newline-separated items
  registrationEnabled: string; // 'true' | 'false'
}

export interface Teacher {
  id: number;
  name: string;
  role: string;
  bio: string;
  photo: string;
  sortOrder: number;
  createdAt: string;
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage: string;
  status: PostStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Album {
  id: number;
  title: string;
  description: string;
  photoCount?: number;
  createdAt: string;
}

export interface Photo {
  id: number;
  albumId: number | null;
  albumTitle?: string | null;
  url: string;
  caption: string;
  createdAt: string;
}

export interface Registration {
  id: number;
  childName: string;
  birthDate: string;
  gender: Gender;
  parentName: string;
  whatsapp: string;
  address: string;
  notes: string;
  status: RegistrationStatus;
  createdAt: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface DashboardSummary {
  totalPublishedPosts: number;
  totalDraftPosts: number;
  totalPhotos: number;
  totalTeachers: number;
  newRegistrations: number;
  totalRegistrations: number;
}
