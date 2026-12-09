import React from 'react';
import {
  BarChart2,
  Bell,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  LogIn,
  LogOut,
  QrCode,
  Settings,
  User,
} from 'lucide-react';
import { SCHOOL_BANNER_IMAGE } from '../data/initialData';
import { AppSettings, LocationState, ScreenId, TeacherProfile } from '../types/attendance';
import { RealtimeMapCard } from './RealtimeMapCard';
import { SchoolCrest } from './SchoolCrest';
import { SelfieCard } from './SelfieCard';

interface HomeScreenProps {
  profile: TeacherProfile;
  settings: AppSettings;
  location: LocationState;
  selfieUrl: string;
  hasCapturedSessionSelfie: boolean;
  unreadCount: number;
  todayCheckIn?: string;
  todayCheckOut?: string;
  onOpenNotifications: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenMoreMenu: () => void;
  onTriggerAttendance: (mode: 'masuk' | 'pulang') => void;
  onRefreshGps: () => void;
  onUpdateSelfie: (url: string) => void;
  onClearSelfie: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  settings,
  location,
  selfieUrl,
  hasCapturedSessionSelfie,
  unreadCount,
  todayCheckIn,
  todayCheckOut,
  onOpenNotifications,
  onNavigate,
  onOpenMoreMenu,
  onTriggerAttendance,
  onRefreshGps,
  onUpdateSelfie,
  onClearSelfie,
}) => {
  const menuTiles = [
    {
      id: 'riwayat',
      label: 'Riwayat Absensi',
      icon: CalendarCheck2,
      onClick: () => onNavigate('riwayat'),
    },
    {
      id: 'laporan',
      label: 'Laporan',
      icon: BarChart2,
      onClick: () => onNavigate('laporan'),
    },
    {
      id: 'scan',
      label: 'Scan QR',
      icon: QrCode,
      onClick: () => onNavigate('scan'),
    },
    {
      id: 'profil',
      label: 'Profil',
      icon: User,
      onClick: () => onNavigate('profil'),
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan',
      icon: Settings,
      onClick: () => onNavigate('pengaturan'),
    },
    {
      id: 'lainnya',
      label: 'Lainnya',
      icon: LayoutGrid,
      onClick: onOpenMoreMenu,
    },
  ];

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Top School Banner matching Screen 1 */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#073a91] via-[#0f58c9] to-[#1a73e8] text-white sm:rounded-3xl">
        {/* Top Blue Row: Logo + Title + Bell */}
        <div className="relative z-10 px-4 pt-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SchoolCrest className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 drop-shadow" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight leading-tight truncate">
                {profile.schoolName}
              </h1>
              <p className="text-[11px] sm:text-xs italic text-blue-100/95 truncate">
                {profile.schoolMotto}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notifikasi${unreadCount > 0 ? `, ${unreadCount} belum dibaca` : ''}`}
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <Bell className="w-5 h-5 text-white fill-white/95" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#0f58c9]" />
            )}
          </button>
        </div>

        {/* School Building Photo Panorama Strip with Smooth Curve */}
        <div className="relative h-24 sm:h-32 w-full overflow-hidden">
          <img
            src={SCHOOL_BANNER_IMAGE}
            alt="Gedung SMA Negeri 1 Alalak"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0f58c9]/70 via-transparent to-transparent" />
          <svg
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 right-0 w-full h-6 block"
            aria-hidden="true"
          >
            <path
              d="M0,14 C380,48 1060,48 1440,14 L1440,48 L0,48 Z"
              className="fill-[#f1f6fd] dark:fill-[#0b1220]"
            />
          </svg>
        </div>
      </header>

      {/* Main Beranda Body */}
      <div className="px-3.5 sm:px-0 space-y-3.5 sm:space-y-4">
        {/* Clickable Profile Summary Card */}
        <button
          type="button"
          onClick={() => onNavigate('profil')}
          className="w-full text-left bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 shadow-[0_4px_18px_rgba(15,64,148,0.07)] border border-blue-100/70 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-blue-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover object-top ring-2 ring-blue-100 dark:ring-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#0f2547] dark:text-white truncate">
                {profile.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                {profile.role} ·{' '}
                <span className="font-semibold text-[#0d62d6] dark:text-sky-400">
                  {profile.isAdmin ? 'Admin' : 'Pegawai'}
                </span>
              </p>
              <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#dcfce7] dark:bg-emerald-950/70 text-[#15803d] dark:text-emerald-400 text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3" />
                <span>{profile.statusLabel}</span>
              </span>
            </div>
          </div>

          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        {/* Absen Masuk & Absen Pulang Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onTriggerAttendance('masuk')}
            className="rounded-2xl bg-gradient-to-br from-[#22c55e] to-[#119c45] text-white p-3.5 sm:p-4 shadow-[0_6px_18px_rgba(22,163,74,0.28)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2.5 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <LogIn className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm sm:text-base font-extrabold leading-tight">
                Absen Masuk
              </span>
              <span className="block text-[11px] font-medium text-emerald-50 tabular-nums mt-1 truncate">
                {todayCheckIn || `${settings.checkInStart} - ${settings.checkInEnd}`}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onTriggerAttendance('pulang')}
            className="rounded-2xl bg-gradient-to-br from-[#ffb020] to-[#f27405] text-white p-3.5 sm:p-4 shadow-[0_6px_18px_rgba(245,124,0,0.28)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2.5 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm sm:text-base font-extrabold leading-tight">
                Absen Pulang
              </span>
              <span className="block text-[11px] font-medium text-amber-50 tabular-nums mt-1 truncate">
                {todayCheckOut || `${settings.checkOutStart} - ${settings.checkOutEnd}`}
              </span>
            </div>
          </button>
        </div>

        {/* Realtime Google Map & Live Selfie Cards */}
        <section
          aria-label="Peta Realtime dan Foto Selfi Kehadiran"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <RealtimeMapCard
            location={location}
            settings={settings}
            onRefreshGps={onRefreshGps}
          />
          <SelfieCard
            selfieUrl={selfieUrl}
            hasCapturedSessionSelfie={hasCapturedSessionSelfie}
            onUpdateSelfie={onUpdateSelfie}
            onClearSelfie={onClearSelfie}
          />
        </section>

        {/* 6-Tile Menu Grid (3x2) matching Screen 1 */}
        <section aria-label="Menu Utama" className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {menuTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="bg-white dark:bg-slate-900 rounded-2xl py-3.5 px-2 shadow-[0_3px_14px_rgba(15,64,148,0.06)] border border-blue-100/70 dark:border-slate-800 hover:border-[#0d62d6]/40 dark:hover:border-sky-500/40 active:scale-[0.97] transition-all flex flex-col items-center justify-center gap-2 min-h-[92px] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-slate-800 flex items-center justify-center text-[#0d62d6] dark:text-sky-400">
                  <Icon className="w-5 h-5 stroke-[2.1]" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#0f2547] dark:text-slate-100 text-center leading-tight">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </section>

        {/* Motivational Banner matching Screen 1 */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#dbeafe] via-[#eff6ff] to-[#e0f2fe] dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-blue-200/70 dark:border-slate-700 p-3.5 flex items-center gap-3">
          {/* Crisp Megaphone Vector Illustration */}
          <div className="w-12 h-12 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
              <path d="M12 26 L44 14 L44 46 L12 34 Z" fill="#f59e0b" />
              <path d="M44 14 L52 10 L52 50 L44 46 Z" fill="#1d4ed8" />
              <rect x="18" y="34" width="7" height="14" rx="2" fill="#1e3a8a" />
              <circle cx="8" cy="30" r="4" fill="#38bdf8" />
              <path d="M56 22 L61 19 M57 30 L62 30 M56 38 L61 41" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-extrabold text-[#0b3e96] dark:text-sky-300 leading-tight">
              Tetap Disiplin
            </p>
            <p className="text-xs font-semibold text-[#1e40af] dark:text-slate-300 mt-0.5">
              Untuk Sekolah Lebih Baik!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
