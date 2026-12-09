import React, { useRef, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FilePlus2,
  Info,
  Lock,
  LogIn,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { SCHOOL_BANNER_IMAGE } from '../data/initialData';
import { LocationState, ScreenId, TeacherProfile } from '../types/attendance';
import { SchoolCrest } from './SchoolCrest';

/* 1. Attendance Check-In / Check-Out Modal with Selfie Option */
interface QuickAttendanceModalProps {
  mode: 'masuk' | 'pulang' | null;
  timeString: string;
  dateLabel: string;
  location: LocationState;
  selfieUrl: string;
  onUpdateSelfie: (url: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export const QuickAttendanceModal: React.FC<QuickAttendanceModalProps> = ({
  mode,
  timeString,
  dateLabel,
  location,
  selfieUrl,
  onUpdateSelfie,
  onCancel,
  onConfirm,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  if (!mode) return null;

  const isCheckIn = mode === 'masuk';

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSelfie(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-absen-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 id="quick-absen-title" className="text-base font-bold text-[#0f2547] dark:text-white">
            Konfirmasi {isCheckIn ? 'Absen Masuk' : 'Absen Pulang'}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#f4f8ff] dark:bg-slate-800 border border-blue-100 dark:border-slate-700">
          <div className="relative shrink-0">
            {selfieUrl ? (
              <img
                src={selfieUrl}
                alt="Foto selfi kehadiran"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover object-top border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-blue-100/70 dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 border border-dashed border-blue-200 dark:border-slate-600 flex items-center justify-center">
                <Camera className="w-6 h-6" />
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Ganti foto selfi"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#0d62d6] text-white flex items-center justify-center shadow cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFile}
              className="hidden"
            />
          </div>

          <div className="min-w-0 space-y-0.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">{dateLabel}</p>
            <p className="text-xl font-extrabold font-mono-tabular text-[#0f2547] dark:text-white">
              {timeString}
            </p>
            <p
              className={`text-xs font-semibold flex items-center gap-1 ${
                location.isWithinSchoolArea
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {location.isWithinSchoolArea
                  ? 'Lokasi sesuai area sekolah'
                  : `Di luar radius (${location.distanceMeters}m)`}
              </span>
            </p>
          </div>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[46px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 min-h-[46px] rounded-xl text-white font-bold text-sm shadow-sm cursor-pointer ${
              isCheckIn
                ? 'bg-[#16a34a] hover:bg-[#15803d]'
                : 'bg-[#f59e0b] hover:bg-[#d97706]'
            }`}
          >
            Catat {isCheckIn ? 'Masuk' : 'Pulang'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. Menu Lainnya Bottom Sheet + Pengajuan Izin/Sakit */
interface MoreMenuSheetProps {
  isOpen: boolean;
  isAdmin?: boolean;
  onClose: () => void;
  onNavigate: (screen: ScreenId) => void;
  onSubmitLeave: (type: 'Izin' | 'Sakit', notes: string) => void;
  onOpenLoginMenu: () => void;
}

export const MoreMenuSheet: React.FC<MoreMenuSheetProps> = ({
  isOpen,
  isAdmin = false,
  onClose,
  onNavigate,
  onSubmitLeave,
  onOpenLoginMenu,
}) => {
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveType, setLeaveType] = useState<'Izin' | 'Sakit'>('Izin');
  const [leaveNotes, setLeaveNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveNotes.trim()) return;
    onSubmitLeave(leaveType, leaveNotes.trim());
    setLeaveNotes('');
    setShowLeaveForm(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="more-menu-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 id="more-menu-title" className="font-bold text-[#0f2547] dark:text-white">
            Menu Lainnya
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu lainnya"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showLeaveForm ? (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {(['Izin', 'Sakit'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLeaveType(t)}
                  className={`min-h-[40px] rounded-xl font-bold cursor-pointer ${
                    leaveType === t
                      ? 'bg-[#0d62d6] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={leaveNotes}
              onChange={(e) => setLeaveNotes(e.target.value)}
              placeholder="Tuliskan keterangan izin atau sakit..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
              required
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowLeaveForm(false)}
                className="flex-1 min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[42px] rounded-xl bg-[#0d62d6] text-white font-bold cursor-pointer"
              >
                Kirim Pengajuan
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('notifikasi');
              }}
              className="p-3.5 rounded-2xl bg-[#f4f8ff] dark:bg-slate-800 hover:bg-blue-100/70 dark:hover:bg-slate-700 flex flex-col items-center gap-2 text-center cursor-pointer"
            >
              <Bell className="w-6 h-6 text-[#0d62d6] dark:text-sky-400" />
              <span className="text-xs font-bold text-[#0f2547] dark:text-white">Notifikasi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('tentang');
              }}
              className="p-3.5 rounded-2xl bg-[#f4f8ff] dark:bg-slate-800 hover:bg-blue-100/70 dark:hover:bg-slate-700 flex flex-col items-center gap-2 text-center cursor-pointer"
            >
              <Info className="w-6 h-6 text-[#0d62d6] dark:text-sky-400" />
              <span className="text-xs font-bold text-[#0f2547] dark:text-white">Tentang Aplikasi</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('admin');
                }}
                className="col-span-2 p-3.5 rounded-2xl bg-[#e8f1ff] dark:bg-sky-950/60 hover:bg-blue-100/80 border border-blue-200/80 dark:border-sky-800 flex items-center justify-center gap-2 text-[#0d62d6] dark:text-sky-300 cursor-pointer"
              >
                <ShieldCheck className="w-5 h-5" />
                <span className="text-xs font-bold">Panel Admin (Kelola User & Edit Absen)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLoginMenu();
              }}
              className="col-span-2 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 flex items-center justify-center gap-2 text-[#0f2547] dark:text-slate-100 cursor-pointer"
            >
              <Users className="w-5 h-5 text-[#0d62d6] dark:text-sky-400" />
              <span className="text-xs font-bold">Ganti Akun / Login User Lain</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLeaveForm(true)}
              className="col-span-2 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/80 border border-amber-200/70 dark:border-amber-900 flex items-center justify-center gap-2 text-amber-800 dark:text-amber-300 cursor-pointer"
            >
              <FilePlus2 className="w-5 h-5" />
              <span className="text-xs font-bold">Ajukan Izin / Sakit Hari Ini</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 3. Logout Confirmation Modal */
interface LogoutModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirmLogout: () => void;
}

export const LogoutModal: React.FC<LogoutModalProps> = ({
  isOpen,
  onCancel,
  onConfirmLogout,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm p-5 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
        <div className="space-y-1.5">
          <h3 id="logout-title" className="text-base font-bold text-[#0f2547] dark:text-white">
            Keluar dari Aplikasi?
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Riwayat absensi dan pengaturan profil Anda tetap tersimpan di perangkat ini.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirmLogout}
            className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  );
};

/* 4. Per-User Login Screen */
interface LoginScreenProps {
  users: TeacherProfile[];
  activeProfile: TeacherProfile;
  onSignInUser: (user: TeacherProfile) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  activeProfile,
  onSignInUser,
}) => {
  const [identifier, setIdentifier] = useState(activeProfile.nip);
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idTrimmed = identifier.trim().toLowerCase();
    const matched = users.find(
      (u) =>
        u.nip.trim().toLowerCase() === idTrimmed ||
        u.email.trim().toLowerCase() === idTrimmed
    );

    if (!matched) {
      setErrorMsg('NIP atau Email tidak terdaftar. Hubungi Admin untuk pendaftaran.');
      return;
    }

    if (matched.statusLabel !== 'Aktif') {
      setErrorMsg('Akun pegawai berstatus Nonaktif. Silakan hubungi Admin.');
      return;
    }

    const expectedPassword = matched.password || '123456';
    if (password !== expectedPassword) {
      setErrorMsg('Kata sandi salah. Silakan periksa kembali.');
      return;
    }

    setErrorMsg(null);
    onSignInUser(matched);
  };

  return (
    <div className="min-h-screen bg-[#eaf2fd] dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-[0_12px_40px_rgba(15,64,148,0.14)] border border-blue-100 dark:border-slate-800">
        {/* School Header */}
        <div className="relative bg-gradient-to-br from-[#08388a] to-[#1a73e8] p-5 text-white text-center overflow-hidden">
          <img
            src={SCHOOL_BANNER_IMAGE}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="relative z-10 flex flex-col items-center">
            <SchoolCrest className="w-14 h-14 mb-2 drop-shadow" />
            <h1 className="text-lg font-extrabold">{activeProfile.schoolName}</h1>
            <p className="text-[11px] italic text-blue-100 mt-0.5">
              {activeProfile.schoolMotto}
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="text-center">
            <h2 className="text-base font-extrabold text-[#0f2547] dark:text-white">
              Login Pegawai & Admin
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Masuk menggunakan NIP atau Email masing-masing user
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label
                htmlFor="login-identifier"
                className="block font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                NIP atau Email
              </label>
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Masukkan NIP atau Email..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono-tabular text-[#0f2547] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0d62d6]"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-[#0f2547] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0d62d6]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk Sekarang</span>
            </button>
          </form>

          {/* Registered Users Quick Selection */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Pilih Akun Terdaftar (Sandi default: <span className="font-mono-tabular">123456</span>)
            </p>
            <div className="max-h-44 overflow-y-auto space-y-2 pr-0.5">
              {users.map((u) => (
                <div
                  key={u.id}
                  onClick={() => {
                    setIdentifier(u.nip);
                    setPassword(u.password || '123456');
                    setErrorMsg(null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIdentifier(u.nip);
                      setPassword(u.password || '123456');
                      setErrorMsg(null);
                    }
                  }}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-colors cursor-pointer ${
                    identifier.trim() === u.nip
                      ? 'bg-[#eef4ff] dark:bg-sky-950/50 border-[#0d62d6] dark:border-sky-500'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/70 dark:border-slate-700 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={u.avatarUrl}
                      alt={u.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#0f2547] dark:text-white truncate">
                          {u.name}
                        </p>
                        {u.isAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-[#0d62d6] text-white text-[9px] font-bold">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                        {u.nip}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (u.statusLabel !== 'Aktif') {
                        setErrorMsg('Akun berstatus Nonaktif.');
                        return;
                      }
                      onSignInUser(u);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-blue-200 dark:border-slate-600 text-[#0d62d6] dark:text-sky-300 text-[11px] font-bold flex items-center gap-1 shrink-0 hover:bg-blue-50 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Masuk</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
