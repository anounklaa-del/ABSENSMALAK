import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  DownloadCloud,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Info,
  Lock,
  LogOut,
  MapPin,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  UploadCloud,
  User,
  Users,
  X,
} from 'lucide-react';
import { ROLE_ACCESS_COMPARISON } from '../data/initialData';
import {
  APPS_SCRIPT_CODE_TEMPLATE,
  isValidAppsScriptUrl,
  rebuildGoogleSheetRecaps,
  testAppsScriptConnection,
} from '../services/googleSheetSync';
import {
  AppSettings,
  AttendanceLog,
  LocationState,
  ScreenId,
  TeacherProfile,
} from '../types/attendance';
import { SubPageHeader } from './SubPageHeader';

interface SettingsScreenProps {
  profile: TeacherProfile;
  settings: AppSettings;
  location: LocationState;
  logs: AttendanceLog[];
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
  onUpdateProfile: (profile: TeacherProfile) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onToggleGpsSimulation: () => void;
  onRefreshGps: () => void;
  onSyncAllToSheet: (url: string) => Promise<void>;
  onPullFromSheet: (url: string) => Promise<void>;
  onOpenLoginMenu?: () => void;
  onRequestLogout: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  profile,
  settings,
  location,
  logs,
  onBack,
  onNavigate,
  onUpdateProfile,
  onUpdateSettings,
  onToggleGpsSimulation,
  onRefreshGps,
  onSyncAllToSheet,
  onPullFromSheet,
  onOpenLoginMenu,
  onRequestLogout,
}) => {
  const [activeSubModal, setActiveSubModal] = useState<
    'account' | 'notif' | 'gps' | 'sheets' | 'roles' | null
  >(null);
  const [emailInput, setEmailInput] = useState(profile.email);
  const [phoneInput, setPhoneInput] = useState(profile.phone);
  const [passwordInput, setPasswordInput] = useState(profile.password || '123456');
  const [showPasswordInput, setShowPasswordInput] = useState(false);

  // Apps Script modal states
  const [scriptUrlInput, setScriptUrlInput] = useState(settings.appsScriptUrl ?? '');
  const [copiedCode, setCopiedCode] = useState(false);
  const [sheetBusy, setSheetBusy] = useState(false);
  const [sheetFeedback, setSheetFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleToggleTheme = () => {
    const nextTheme = settings.theme === 'light' ? 'dark' : 'light';
    onUpdateSettings({ ...settings, theme: nextTheme });
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      email: emailInput.trim(),
      phone: phoneInput.trim(),
      password: passwordInput.trim() || profile.password || '123456',
    });
    setActiveSubModal(null);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE_TEMPLATE);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setSheetFeedback({
        type: 'err',
        text: 'Gagal menyalin otomatis. Silakan salin manual dari kotak kode di bawah.',
      });
    }
  };

  const handleTestAndSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = (scriptUrlInput ?? '').trim();
    if (!cleaned) {
      onUpdateSettings({ ...settings, appsScriptUrl: '' });
      setSheetFeedback({ type: 'ok', text: 'Sinkronisasi Google Sheet dinonaktifkan.' });
      return;
    }

    if (!isValidAppsScriptUrl(cleaned)) {
      setSheetFeedback({
        type: 'err',
        text: 'Format URL tidak valid. Gunakan URL Web App berakhiran /exec dari Google Apps Script.',
      });
      return;
    }

    setSheetBusy(true);
    setSheetFeedback(null);
    try {
      const res = await testAppsScriptConnection(cleaned);
      if (!res.ok) {
        throw new Error(res.error || 'Respons Apps Script gagal.');
      }
      onUpdateSettings({ ...settings, appsScriptUrl: cleaned });
      setSheetFeedback({
        type: 'ok',
        text: `Terhubung ke Spreadsheet: ${res.spreadsheetName || 'Google Sheet'}.`,
      });
    } catch (err) {
      onUpdateSettings({ ...settings, appsScriptUrl: cleaned });
      setSheetFeedback({
        type: 'err',
        text: `URL disimpan, namun tes koneksi gagal (${err instanceof Error ? err.message : 'CORS/Jaringan'}). Pastikan akses Web App diatur ke "Siapa saja".`,
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const handleBatchPush = async () => {
    const cleaned = (scriptUrlInput ?? '').trim();
    if (!isValidAppsScriptUrl(cleaned)) {
      setSheetFeedback({
        type: 'err',
        text: 'Masukkan URL Web App Apps Script (/exec) yang valid terlebih dahulu.',
      });
      return;
    }
    setSheetBusy(true);
    setSheetFeedback(null);
    try {
      await onSyncAllToSheet(cleaned);
      setSheetFeedback({
        type: 'ok',
        text: `${logs.length} riwayat absensi & profil berhasil disinkronkan ke Google Sheet.`,
      });
    } catch (err) {
      setSheetFeedback({
        type: 'err',
        text: `Gagal mengirim data: ${err instanceof Error ? err.message : 'Kesalahan jaringan'}`,
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const handlePull = async () => {
    const cleaned = (scriptUrlInput ?? '').trim();
    if (!isValidAppsScriptUrl(cleaned)) {
      setSheetFeedback({
        type: 'err',
        text: 'Masukkan URL Web App Apps Script (/exec) yang valid terlebih dahulu.',
      });
      return;
    }
    setSheetBusy(true);
    setSheetFeedback(null);
    try {
      await onPullFromSheet(cleaned);
      setSheetFeedback({
        type: 'ok',
        text: 'Data riwayat terbaru berhasil ditarik dari Google Sheet.',
      });
    } catch (err) {
      setSheetFeedback({
        type: 'err',
        text: `Gagal menarik data: ${err instanceof Error ? err.message : 'Kesalahan jaringan'}`,
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const handleRebuildRecaps = async () => {
    const cleaned = (scriptUrlInput ?? '').trim();
    if (!isValidAppsScriptUrl(cleaned)) {
      setSheetFeedback({
        type: 'err',
        text: 'Masukkan URL Web App Apps Script (/exec) yang valid terlebih dahulu.',
      });
      return;
    }
    setSheetBusy(true);
    setSheetFeedback(null);
    try {
      const res = await rebuildGoogleSheetRecaps(cleaned);
      if (!res.ok) {
        throw new Error(res.error || 'Gagal memperbarui rekap.');
      }
      setSheetFeedback({
        type: 'ok',
        text: `Rekap Google Sheet diperbarui: ${res.monthlyRows ?? 0} baris Rekap Bulanan & ${res.annualRows ?? 0} baris Rekap Tahunan.`,
      });
    } catch (err) {
      setSheetFeedback({
        type: 'err',
        text: `Gagal membuat rekap: ${err instanceof Error ? err.message : 'Kesalahan jaringan'}`,
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const isAdmin = Boolean(profile.isAdmin);

  const rows = [
    ...(isAdmin
      ? [
          {
            id: 'admin',
            title: 'Panel Admin',
            subtitle: 'Kelola absen, tambah user & setting sistem',
            icon: ShieldCheck,
            onClick: () => onNavigate('admin'),
          },
        ]
      : []),
    {
      id: 'account',
      title: 'Pengaturan Akun',
      subtitle: 'Ubah kata sandi, email, dll',
      icon: User,
      onClick: () => {
        setEmailInput(profile.email);
        setPhoneInput(profile.phone);
        setPasswordInput(profile.password || '123456');
        setShowPasswordInput(false);
        setActiveSubModal('account');
      },
    },
    {
      id: 'roles',
      title: 'Perbandingan Hak Akses',
      subtitle: `Kelompok Anda: ${isAdmin ? 'Admin (Akses Penuh)' : 'Pegawai Biasa'}`,
      icon: Lock,
      onClick: () => setActiveSubModal('roles'),
    },
    ...(onOpenLoginMenu
      ? [
          {
            id: 'switch-account',
            title: 'Ganti Akun / Login User',
            subtitle: `Masuk sebagai ${profile.name}`,
            icon: Users,
            onClick: onOpenLoginMenu,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: 'sheets',
            title: 'Google Sheet (Apps Script)',
            subtitle: settings.appsScriptUrl
              ? 'Terhubung ke Google Apps Script'
              : 'Atur URL Web App & kode Code.gs',
            icon: FileSpreadsheet,
            onClick: () => {
              setScriptUrlInput(settings.appsScriptUrl ?? '');
              setSheetFeedback(null);
              setActiveSubModal('sheets');
            },
          },
        ]
      : []),
    {
      id: 'notif',
      title: 'Notifikasi',
      subtitle: 'Kelola notifikasi absensi',
      icon: Bell,
      onClick: () => setActiveSubModal('notif'),
    },
    {
      id: 'gps',
      title: 'Lokasi',
      subtitle: 'Pengaturan lokasi (GPS)',
      icon: MapPin,
      onClick: () => setActiveSubModal('gps'),
    },
    {
      id: 'theme',
      title: 'Tema Aplikasi',
      subtitle: settings.theme === 'dark' ? 'Mode Gelap Aktif' : 'Terang / Gelap',
      icon: Moon,
      onClick: handleToggleTheme,
    },
    {
      id: 'about',
      title: 'Tentang Aplikasi',
      subtitle: 'Versi 1.0.0',
      icon: Info,
      onClick: () => onNavigate('tentang'),
    },
  ];

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#f7faff] dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col justify-between">
      <div>
        <SubPageHeader
          title="Pengaturan"
          onBack={onBack}
          rightIcon={isAdmin ? <Settings className="w-5 h-5" /> : undefined}
          onRightClick={isAdmin ? () => setActiveSubModal('sheets') : undefined}
          rightLabel={isAdmin ? 'Pengaturan Google Sheet' : undefined}
        />

        <div className="p-4 sm:p-5 space-y-3">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                onClick={row.onClick}
                className="w-full text-left bg-white dark:bg-slate-800/90 rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,64,148,0.05)] border border-blue-100/70 dark:border-slate-700 hover:border-blue-300 dark:hover:border-slate-600 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#e8f1ff] dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0f2547] dark:text-white truncate">
                      {row.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {row.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}

          {/* Outlined Red Keluar Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={onRequestLogout}
              className="w-full min-h-[48px] rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Modals */}
      {activeSubModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[88vh] flex flex-col border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="font-bold text-[#0f2547] dark:text-white">
                {activeSubModal === 'account'
                  ? 'Pengaturan Akun'
                  : activeSubModal === 'notif'
                    ? 'Kelola Notifikasi'
                    : activeSubModal === 'gps'
                      ? 'Pengaturan Lokasi (GPS)'
                      : activeSubModal === 'roles'
                        ? 'Perbandingan Akses Pegawai vs Admin'
                        : 'Backend Google Sheet (Apps Script)'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveSubModal(null)}
                aria-label="Tutup pengaturan"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {activeSubModal === 'roles' && (
                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#f4f8ff] dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Kelompok Akses Saat Ini
                      </p>
                      <p className="text-sm font-extrabold text-[#0f2547] dark:text-white">
                        {profile.name} — {isAdmin ? 'Admin' : 'Pegawai Biasa'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isAdmin
                          ? 'bg-[#0d62d6] text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAdmin ? 'Admin' : 'Pegawai'}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="grid grid-cols-12 bg-slate-100 dark:bg-slate-800 px-3 py-2 font-bold text-[#0f2547] dark:text-slate-200">
                      <span className="col-span-6">Fitur / Menu</span>
                      <span className="col-span-3 text-center">Pegawai</span>
                      <span className="col-span-3 text-center">Admin</span>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {ROLE_ACCESS_COMPARISON.map((row) => (
                        <div
                          key={row.feature}
                          className="grid grid-cols-12 items-center px-3 py-2.5 gap-1.5 bg-white dark:bg-slate-900"
                        >
                          <span className="col-span-6 font-medium text-[#0f2547] dark:text-slate-200 leading-snug">
                            {row.feature}
                          </span>
                          <span
                            className={`col-span-3 text-center text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
                              row.pegawaiAllowed
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {row.pegawaiAllowed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            <span className="leading-tight">{row.pegawai}</span>
                          </span>
                          <span
                            className={`col-span-3 text-center text-[11px] font-semibold flex flex-col items-center gap-0.5 ${
                              row.adminAllowed
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {row.adminAllowed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            <span className="leading-tight">{row.admin}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSubModal === 'account' && (
                <form onSubmit={handleSaveAccount} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Email Pegawai
                    </label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Nomor HP
                    </label>
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Kata Sandi Login
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswordInput ? 'text' : 'password'}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3 pr-10 py-2.5 text-sm text-[#0f2547] dark:text-white"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordInput((v) => !v)}
                        aria-label={showPasswordInput ? 'Sembunyikan sandi' : 'Lihat sandi'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPasswordInput ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full min-h-[44px] rounded-xl bg-[#0d62d6] text-white font-bold text-sm cursor-pointer"
                  >
                    Simpan Akun
                  </button>
                </form>
              )}

              {activeSubModal === 'notif' && (
                <div className="space-y-3 text-sm">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 cursor-pointer">
                    <span className="font-medium text-[#0f2547] dark:text-slate-100">
                      Pengingat Jam Masuk & Pulang
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.notifyCheckIn}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, notifyCheckIn: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#0d62d6]"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 cursor-pointer">
                    <span className="font-medium text-[#0f2547] dark:text-slate-100">
                      Pengumuman Sekolah
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.notifyAnnouncements}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, notifyAnnouncements: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#0d62d6]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubModal(null);
                      onNavigate('notifikasi');
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-[#e8f1ff] dark:bg-slate-800 text-[#0d62d6] dark:text-sky-400 font-bold text-sm cursor-pointer"
                  >
                    Buka Daftar Notifikasi
                  </button>
                </div>
              )}

              {activeSubModal === 'gps' && (
                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1.5">
                    <p className="font-bold text-[#0f2547] dark:text-white">
                      Status Radius {settings.locationName || location.label}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Jarak terdeteksi:{' '}
                      <span className="font-mono-tabular font-bold">{location.distanceMeters}m</span>{' '}
                      / Maks{' '}
                      <span className="font-mono-tabular font-bold">{settings.maxRadiusMeters}m</span>{' '}
                      ({location.isWithinSchoolArea ? 'Sesuai Area Sekolah' : 'Di Luar Radius'})
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                      Titik Target: {settings.schoolLatitude}, {settings.schoolLongitude}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onRefreshGps}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#0d62d6] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Deteksi GPS</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleGpsSimulation}
                      className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0f2547] dark:text-white font-bold cursor-pointer"
                    >
                      Ubah Simulasi
                    </button>
                  </div>
                </div>
              )}

              {activeSubModal === 'sheets' && (
                <div className="space-y-4 text-xs">
                  <form onSubmit={handleTestAndSaveUrl} className="space-y-2.5">
                    <label
                      htmlFor="apps-script-url"
                      className="block font-bold text-[#0f2547] dark:text-white"
                    >
                      URL Web App Google Apps Script (/exec)
                    </label>
                    <input
                      id="apps-script-url"
                      type="url"
                      value={scriptUrlInput}
                      onChange={(e) => setScriptUrlInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-mono-tabular text-[#0f2547] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0d62d6]"
                    />
                    <button
                      type="submit"
                      disabled={sheetBusy}
                      className="w-full min-h-[42px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold cursor-pointer disabled:opacity-60"
                    >
                      {sheetBusy ? 'Menghubungkan...' : 'Simpan & Tes Koneksi'}
                    </button>
                  </form>

                  {sheetFeedback && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 font-medium leading-relaxed ${
                        sheetFeedback.type === 'ok'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      }`}
                    >
                      {sheetFeedback.text}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={sheetBusy}
                      onClick={handleBatchPush}
                      className="min-h-[42px] px-3 rounded-xl bg-[#e8f1ff] dark:bg-slate-800 text-[#0d62d6] dark:text-sky-400 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <UploadCloud className="w-4 h-4 shrink-0" />
                      <span>Kirim ke Sheet</span>
                    </button>
                    <button
                      type="button"
                      disabled={sheetBusy}
                      onClick={handlePull}
                      className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0f2547] dark:text-slate-100 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <DownloadCloud className="w-4 h-4 shrink-0" />
                      <span>Tarik dari Sheet</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sheetBusy}
                    onClick={handleRebuildRecaps}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>Buat / Perbarui Rekap Bulanan & Tahunan</span>
                  </button>

                  {/* Step-by-step Apps Script Setup + Copy Code */}
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-[#0f2547] dark:text-white">
                        Panduan & Kode Backend (Code.gs)
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0d62d6] text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Kode</span>
                          </>
                        )}
                      </button>
                    </div>

                    <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      <li>Buka Google Sheet Anda, klik menu <strong>Ekstensi &rarr; Apps Script</strong>.</li>
                      <li>Hapus kode lama lalu tempel kode dari tombol <strong>Salin Kode</strong> &amp; simpan.</li>
                      <li>Klik tombol <strong>Jalankan (Run)</strong> pada fungsi <code>buatSheetRekap</code> agar tab <strong>Rekap Bulanan</strong> &amp; <strong>Rekap Tahunan</strong> langsung muncul.</li>
                      <li>Klik <strong>Terapkan &rarr; Kelola deployment &rarr; Versi baru</strong> (atau <strong>Deployment baru</strong>) dengan akses <strong>Siapa saja</strong>.</li>
                      <li>Salin URL <code>/exec</code> ke kolom di atas lalu tekan <strong>Buat / Perbarui Rekap Bulanan &amp; Tahunan</strong>.</li>
                    </ol>

                    <pre className="max-h-40 overflow-auto rounded-xl bg-slate-900 text-slate-100 p-3 text-[10px] font-mono-tabular leading-relaxed">
                      {APPS_SCRIPT_CODE_TEMPLATE}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
