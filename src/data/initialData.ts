import {
  AppSettings,
  AttendanceLog,
  NotificationItem,
  TeacherProfile,
} from '../types/attendance';

export const SCHOOL_COORDS = {
  latitude: -3.26842,
  longitude: 114.58524,
  name: 'SMA Negeri 1 Alalak',
  address: 'Jl. Trans Kalimantan, Handil Bakti, Kec. Alalak, Kab. Barito Kuala',
};

export const SCHOOL_BANNER_IMAGE = '/src/assets/images/school_banner_1796787884856.jpg';
export const DEFAULT_AVATAR_IMAGE = '/src/assets/images/teacher_avatar_1796787886334.jpg';

export const DEFAULT_PROFILE: TeacherProfile = {
  id: 'user-budi',
  name: 'Budi Santoso',
  role: 'Guru Mapel',
  statusLabel: 'Aktif',
  nip: '198607152010011001',
  birthInfo: 'Banjarmasin, 15-07-1986',
  gender: 'Laki-laki',
  rank: 'Penata Tk. I / III.d',
  unitKerja: 'SMA Negeri 1 Alalak',
  phone: '0812 3456 7890',
  email: 'budi.santoso@gmail.com',
  schoolName: 'SMA Negeri 1 Alalak',
  schoolMotto: 'Berprestasi, Berkarakter, Berbudaya',
  avatarUrl: DEFAULT_AVATAR_IMAGE,
  isAdmin: true,
  password: '123456',
};

export const DEFAULT_ADMIN_USER: TeacherProfile = {
  id: 'user-admin',
  name: 'Admin Sekolah',
  role: 'Administrator Sistem',
  statusLabel: 'Aktif',
  nip: 'admin',
  birthInfo: 'Alalak, 01-01-1985',
  gender: 'Laki-laki',
  rank: 'Administrator',
  unitKerja: 'SMA Negeri 1 Alalak',
  phone: '0811 5000 1001',
  email: 'admin@sman1alalak.sch.id',
  schoolName: 'SMA Negeri 1 Alalak',
  schoolMotto: 'Berprestasi, Berkarakter, Berbudaya',
  avatarUrl: DEFAULT_AVATAR_IMAGE,
  isAdmin: true,
  password: 'admin123',
};

export const INITIAL_USERS: TeacherProfile[] = [
  DEFAULT_ADMIN_USER,
  DEFAULT_PROFILE,
  {
    id: 'user-siti',
    name: 'Siti Rahmawati',
    role: 'Guru Bahasa Indonesia',
    statusLabel: 'Aktif',
    nip: '198904122014022003',
    birthInfo: 'Barito Kuala, 12-04-1989',
    gender: 'Perempuan',
    rank: 'Penata / III.c',
    unitKerja: 'SMA Negeri 1 Alalak',
    phone: '0813 5520 8812',
    email: 'siti.rahmawati@sman1alalak.sch.id',
    schoolName: 'SMA Negeri 1 Alalak',
    schoolMotto: 'Berprestasi, Berkarakter, Berbudaya',
    avatarUrl: DEFAULT_AVATAR_IMAGE,
    isAdmin: false,
    password: '123456',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  checkInStart: '08:00',
  checkInEnd: '09:00',
  checkOutStart: '15:00',
  checkOutEnd: '17:00',
  maxRadiusMeters: 250,
  theme: 'light',
  notifyCheckIn: true,
  notifyAnnouncements: true,
  appsScriptUrl: (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined) || '',
  adminPinEnabled: false,
  adminPin: '123456',
  schoolLatitude: SCHOOL_COORDS.latitude,
  schoolLongitude: SCHOOL_COORDS.longitude,
  locationName: SCHOOL_COORDS.name,
};

export const INITIAL_ATTENDANCE_LOGS: AttendanceLog[] = [
  {
    id: 'log-2025-12-01-in',
    type: 'Masuk',
    date: '2025-12-01',
    dateLabel: '01 Desember 2025',
    time: '07:58:12',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
  {
    id: 'log-2025-12-01-out',
    type: 'Pulang',
    date: '2025-12-01',
    dateLabel: '01 Desember 2025',
    time: '15:16:30',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
  {
    id: 'log-2025-11-30-in',
    type: 'Masuk',
    date: '2025-11-30',
    dateLabel: '30 November 2025',
    time: '07:52:20',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
  {
    id: 'log-2025-11-30-out',
    type: 'Pulang',
    date: '2025-11-30',
    dateLabel: '30 November 2025',
    time: '15:20:11',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
  {
    id: 'log-2025-11-29-in',
    type: 'Masuk',
    date: '2025-11-29',
    dateLabel: '29 November 2025',
    time: '07:55:04',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
  {
    id: 'log-2025-11-29-out',
    type: 'Pulang',
    date: '2025-11-29',
    dateLabel: '29 November 2025',
    time: '15:11:45',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
  {
    id: 'log-2025-11-28-izin',
    type: 'Izin',
    date: '2025-11-28',
    dateLabel: '28 November 2025',
    time: '08:05:00',
    location: 'SMA Negeri 1 Alalak',
    photoUrl: DEFAULT_AVATAR_IMAGE,
    notes: 'Rapat MGMP Kabupaten Barito Kuala',
    userId: 'user-budi',
    userName: 'Budi Santoso',
    userNip: '198607152010011001',
    userRole: 'Guru Mapel',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Absensi Berhasil',
    message: 'Anda telah melakukan absensi masuk.',
    time: '07:58',
    dateLabel: '01 Des',
    read: false,
    type: 'success',
  },
  {
    id: 'notif-2',
    title: 'Pengumuman',
    message: 'Rapat koordinasi guru besok pagi.',
    time: '10:30',
    dateLabel: '30 Nov',
    read: false,
    type: 'info',
  },
  {
    id: 'notif-3',
    title: 'Pengingat',
    message: 'Jangan lupa presensi tepat waktu.',
    time: '07:00',
    dateLabel: '30 Nov',
    read: false,
    type: 'reminder',
  },
  {
    id: 'notif-4',
    title: 'Absensi Berhasil',
    message: 'Anda telah melakukan absensi pulang.',
    time: '15:16',
    dateLabel: '01 Des',
    read: true,
    type: 'success',
  },
];

// Baseline monthly stats matching Screen 4 (plus any new check-ins added by user)
export const MONTHLY_BASELINE_STATS = {
  hadir: 23,
  izin: 0,
  sakit: 0,
};

export interface RoleAccessComparisonItem {
  feature: string;
  pegawai: string;
  admin: string;
  pegawaiAllowed: boolean;
  adminAllowed: boolean;
}

export const ROLE_ACCESS_COMPARISON: RoleAccessComparisonItem[] = [
  {
    feature: 'Absen Masuk, Pulang, Scan QR & Izin/Sakit',
    pegawai: 'Ya (diri sendiri)',
    admin: 'Ya (diri sendiri & semua)',
    pegawaiAllowed: true,
    adminAllowed: true,
  },
  {
    feature: 'Riwayat & Laporan Absensi + Unduh CSV',
    pegawai: 'Hanya data pribadi',
    admin: 'Data pribadi & seluruh pegawai',
    pegawaiAllowed: true,
    adminAllowed: true,
  },
  {
    feature: 'Ubah Profil, Email, No. HP & Sandi Sendiri',
    pegawai: 'Ya',
    admin: 'Ya',
    pegawaiAllowed: true,
    adminAllowed: true,
  },
  {
    feature: 'Ganti Akun / Login User, Tema & Notifikasi',
    pegawai: 'Ya',
    admin: 'Ya',
    pegawaiAllowed: true,
    adminAllowed: true,
  },
  {
    feature: 'Panel Admin: Tambah, Edit & Hapus Absen Semua User',
    pegawai: 'Tidak diizinkan',
    admin: 'Akses penuh',
    pegawaiAllowed: false,
    adminAllowed: true,
  },
  {
    feature: 'Panel Admin: Tambah, Edit, Hapus & Atur Role User',
    pegawai: 'Tidak diizinkan',
    admin: 'Akses penuh',
    pegawaiAllowed: false,
    adminAllowed: true,
  },
  {
    feature: 'Setting Jam Kerja, Radius & Titik GPS Manual',
    pegawai: 'Hanya lihat status',
    admin: 'Ubah & kunci titik koordinat',
    pegawaiAllowed: false,
    adminAllowed: true,
  },
  {
    feature: 'Backend Google Sheet (Apps Script & Rekap Sheet)',
    pegawai: 'Otomatis saat absen',
    admin: 'Atur URL, tarik/kirim & rekap',
    pegawaiAllowed: false,
    adminAllowed: true,
  },
];

