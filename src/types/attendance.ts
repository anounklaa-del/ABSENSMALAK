export type ScreenId =
  | 'beranda'
  | 'riwayat'
  | 'laporan'
  | 'profil'
  | 'scan'
  | 'pengaturan'
  | 'notifikasi'
  | 'tentang'
  | 'admin';

export type MainTabId = 'beranda' | 'riwayat' | 'laporan' | 'profil';

export type AttendanceLogType = 'Masuk' | 'Pulang' | 'Izin' | 'Sakit';

export interface AttendanceLog {
  id: string;
  type: AttendanceLogType;
  date: string; // YYYY-MM-DD
  dateLabel: string; // e.g. 01 Desember 2025
  time: string; // HH:mm:ss
  location: string;
  photoUrl: string;
  notes?: string;
  userId?: string;
  userName?: string;
  userNip?: string;
  userRole?: string;
}

export interface TeacherProfile {
  id: string;
  name: string;
  role: string;
  statusLabel: string;
  nip: string;
  birthInfo: string;
  gender: string;
  rank: string;
  unitKerja: string;
  phone: string;
  email: string;
  schoolName: string;
  schoolMotto: string;
  avatarUrl: string;
  isAdmin?: boolean;
  password?: string;
}

export interface LocationState {
  latitude: number;
  longitude: number;
  isWithinSchoolArea: boolean;
  distanceMeters: number;
  label: string;
  lastUpdated: string;
  isLoading: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  dateLabel: string;
  read: boolean;
  type: 'success' | 'info' | 'reminder';
}

export interface AppSettings {
  checkInStart: string;
  checkInEnd: string;
  checkOutStart: string;
  checkOutEnd: string;
  maxRadiusMeters: number;
  theme: 'light' | 'dark';
  notifyCheckIn: boolean;
  notifyAnnouncements: boolean;
  appsScriptUrl: string;
  adminPinEnabled: boolean;
  adminPin: string;
  schoolLatitude: number;
  schoolLongitude: number;
  locationName: string;
}
