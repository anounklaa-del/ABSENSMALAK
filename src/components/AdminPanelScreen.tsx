import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Crosshair,
  FileSpreadsheet,
  Lock,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_AVATAR_IMAGE,
  ROLE_ACCESS_COMPARISON,
  SCHOOL_COORDS,
} from '../data/initialData';
import {
  AppSettings,
  AttendanceLog,
  AttendanceLogType,
  TeacherProfile,
} from '../types/attendance';
import { SubPageHeader } from './SubPageHeader';

interface AdminPanelScreenProps {
  activeUser: TeacherProfile;
  users: TeacherProfile[];
  logs: AttendanceLog[];
  settings: AppSettings;
  onBack: () => void;
  onGoSettings: () => void;
  onAddUser: (user: TeacherProfile) => void;
  onUpdateUser: (user: TeacherProfile) => void;
  onDeleteUser: (userId: string) => void;
  onSwitchUser: (userId: string) => void;
  onAddLog: (log: AttendanceLog) => void;
  onUpdateLog: (log: AttendanceLog) => void;
  onDeleteLog: (logId: string) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onUpdateSchoolBranding: (schoolName: string, schoolMotto: string) => void;
  onOpenLoginMenu?: () => void;
}

type AdminTab = 'absen' | 'user' | 'setting';

function toIndonesianDateLabel(isoDate: string): string {
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  return `${day} ${months[monthIdx] || parts[1]} ${year}`;
}

export const AdminPanelScreen: React.FC<AdminPanelScreenProps> = ({
  activeUser,
  users,
  logs,
  settings,
  onBack,
  onGoSettings,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onSwitchUser,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
  onUpdateSettings,
  onUpdateSchoolBranding,
  onOpenLoginMenu,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('absen');
  const [unlocked, setUnlocked] = useState(!settings.adminPinEnabled);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Attendance search/filter + modal states
  const [searchAbsen, setSearchAbsen] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Semua' | AttendanceLogType>('Semua');
  const [editingLog, setEditingLog] = useState<AttendanceLog | null>(null);
  const [isCreatingLog, setIsCreatingLog] = useState(false);

  // User search + modal states
  const [searchUser, setSearchUser] = useState('');
  const [editingUser, setEditingUser] = useState<TeacherProfile | null>(null);
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  // System settings local form
  const [sysForm, setSysForm] = useState({
    schoolName: activeUser.schoolName,
    schoolMotto: activeUser.schoolMotto,
    checkInStart: settings.checkInStart,
    checkInEnd: settings.checkInEnd,
    checkOutStart: settings.checkOutStart,
    checkOutEnd: settings.checkOutEnd,
    maxRadiusMeters: settings.maxRadiusMeters,
    adminPinEnabled: settings.adminPinEnabled,
    adminPin: settings.adminPin || '123456',
    locationName: settings.locationName || SCHOOL_COORDS.name,
    schoolLatitude: String(settings.schoolLatitude ?? SCHOOL_COORDS.latitude),
    schoolLongitude: String(settings.schoolLongitude ?? SCHOOL_COORDS.longitude),
  });
  const [sysSaved, setSysSaved] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [capturingGps, setCapturingGps] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = searchAbsen.trim().toLowerCase();
    return logs.filter((log) => {
      const matchType = typeFilter === 'Semua' || log.type === typeFilter;
      const matchQuery =
        !q ||
        (log.userName || activeUser.name).toLowerCase().includes(q) ||
        (log.userNip || activeUser.nip).includes(q) ||
        log.dateLabel.toLowerCase().includes(q) ||
        log.location.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [logs, searchAbsen, typeFilter, activeUser]);

  const filteredUsers = useMemo(() => {
    const q = searchUser.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.nip.includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, searchUser]);

  const handlePinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === (settings.adminPin || '123456')) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('PIN Admin tidak sesuai.');
    }
  };

  const openNewLogForm = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setIsCreatingLog(true);
    setEditingLog({
      id: `log-adm-${Date.now()}`,
      type: 'Masuk',
      date: todayIso,
      dateLabel: toIndonesianDateLabel(todayIso),
      time: '08:00:00',
      location: SCHOOL_COORDS.name,
      photoUrl: activeUser.avatarUrl || DEFAULT_AVATAR_IMAGE,
      userId: activeUser.id,
      userName: activeUser.name,
      userNip: activeUser.nip,
      userRole: activeUser.role,
      notes: '',
    });
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLog) return;
    const selectedUser = users.find((u) => u.id === editingLog.userId) || activeUser;
    const normalized: AttendanceLog = {
      ...editingLog,
      dateLabel: toIndonesianDateLabel(editingLog.date),
      userId: selectedUser.id,
      userName: selectedUser.name,
      userNip: selectedUser.nip,
      userRole: selectedUser.role,
      photoUrl: editingLog.photoUrl || selectedUser.avatarUrl,
    };
    if (isCreatingLog) {
      onAddLog(normalized);
    } else {
      onUpdateLog(normalized);
    }
    setEditingLog(null);
    setIsCreatingLog(false);
  };

  const openNewUserForm = () => {
    setIsCreatingUser(true);
    setEditingUser({
      id: `user-${Date.now()}`,
      name: '',
      role: 'Guru Mapel',
      statusLabel: 'Aktif',
      nip: '',
      birthInfo: 'Banjarmasin, 01-01-1990',
      gender: 'Laki-laki',
      rank: 'Penata Muda / III.a',
      unitKerja: activeUser.schoolName,
      phone: '0812 ',
      email: '',
      schoolName: activeUser.schoolName,
      schoolMotto: activeUser.schoolMotto,
      avatarUrl: DEFAULT_AVATAR_IMAGE,
      isAdmin: false,
    });
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (isCreatingUser) {
      onAddUser(editingUser);
    } else {
      onUpdateUser(editingUser);
    }
    setEditingUser(null);
    setIsCreatingUser(false);
  };

  const handleCaptureCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsStatusMsg({
        type: 'err',
        text: 'Perangkat/browser tidak mendukung GPS otomatis. Silakan ketik koordinat manual.',
      });
      return;
    }
    setCapturingGps(true);
    setGpsStatusMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setSysForm((prev) => ({
          ...prev,
          schoolLatitude: lat,
          schoolLongitude: lng,
        }));
        setGpsStatusMsg({
          type: 'ok',
          text: `Koordinat perangkat berhasil diambil (${lat}, ${lng}). Klik Simpan untuk menerapkan.`,
        });
        setCapturingGps(false);
      },
      () => {
        setGpsStatusMsg({
          type: 'err',
          text: 'Gagal membaca GPS perangkat. Pastikan izin lokasi aktif atau masukkan koordinat secara manual.',
        });
        setCapturingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePasteLatLngPair = (raw: string) => {
    const parts = raw.split(',').map((s) => s.trim());
    if (parts.length === 2) {
      const lat = Number(parts[0]);
      const lng = Number(parts[1]);
      if (!Number.isNaN(lat) && !Number.isNaN(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        setSysForm((prev) => ({
          ...prev,
          schoolLatitude: String(lat),
          schoolLongitude: String(lng),
        }));
        setGpsStatusMsg({
          type: 'ok',
          text: `Koordinat (${lat}, ${lng}) diterapkan ke form.`,
        });
        return;
      }
    }
    setSysForm((prev) => ({ ...prev, schoolLatitude: raw }));
  };

  const handleSaveSystemSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(sysForm.schoolLatitude.replace(',', '.'));
    const parsedLng = Number(sysForm.schoolLongitude.replace(',', '.'));
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setGpsStatusMsg({
        type: 'err',
        text: 'Koordinat Latitude (-90 s.d. 90) atau Longitude (-180 s.d. 180) tidak valid.',
      });
      return;
    }

    setGpsStatusMsg(null);
    onUpdateSettings({
      ...settings,
      checkInStart: sysForm.checkInStart,
      checkInEnd: sysForm.checkInEnd,
      checkOutStart: sysForm.checkOutStart,
      checkOutEnd: sysForm.checkOutEnd,
      maxRadiusMeters: Number(sysForm.maxRadiusMeters) || 250,
      adminPinEnabled: sysForm.adminPinEnabled,
      adminPin: sysForm.adminPin.trim() || '123456',
      locationName: sysForm.locationName.trim() || sysForm.schoolName.trim() || SCHOOL_COORDS.name,
      schoolLatitude: parsedLat,
      schoolLongitude: parsedLng,
    });
    onUpdateSchoolBranding(sysForm.schoolName, sysForm.schoolMotto);
    setSysSaved(true);
    window.setTimeout(() => setSysSaved(false), 2400);
  };

  if (!activeUser.isAdmin) {
    return (
      <div className="min-h-[calc(100vh-5rem)] bg-[#f7faff] dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col">
        <SubPageHeader title="Panel Admin" onBack={onBack} />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl p-6 border border-rose-200 dark:border-rose-900 shadow-lg space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#0f2547] dark:text-white">
                Akses Khusus Admin
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Akun <strong>{activeUser.name}</strong> termasuk kelompok <strong>Pegawai Biasa</strong>. Silakan masuk menggunakan akun <strong>Admin</strong> untuk mengelola user, absensi, dan titik GPS.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onBack}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs cursor-pointer"
              >
                Kembali
              </button>
              {onOpenLoginMenu && (
                <button
                  type="button"
                  onClick={onOpenLoginMenu}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold text-xs cursor-pointer"
                >
                  Login Akun Admin
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-[calc(100vh-5rem)] bg-[#f7faff] dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col">
        <SubPageHeader title="Panel Admin" onBack={onBack} />
        <div className="flex-1 flex items-center justify-center p-6">
          <form
            onSubmit={handlePinUnlock}
            className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl p-6 border border-blue-100 dark:border-slate-700 shadow-lg space-y-4 text-center"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#e8f1ff] dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#0f2547] dark:text-white">
                Verifikasi PIN Admin
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Masukkan PIN Admin untuk mengakses pengelolaan absensi dan pegawai.
              </p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN..."
              className="w-full text-center tracking-[0.35em] font-mono-tabular text-base font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-[#0f2547] dark:text-white"
              required
            />
            {pinError && <p className="text-xs font-semibold text-rose-600">{pinError}</p>}
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold text-sm cursor-pointer"
            >
              Buka Panel Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#f7faff] dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col">
      <SubPageHeader
        title="Panel Admin"
        onBack={onBack}
        rightIcon={<ShieldCheck className="w-5 h-5" />}
        onRightClick={() => setAdminTab('setting')}
        rightLabel="Pengaturan Admin"
      />

      <div className="p-4 sm:p-5 space-y-4 flex-1">
        {/* Quick Admin KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-blue-100/70 dark:border-slate-700">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Pegawai
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#0f2547] dark:text-white tabular-nums mt-0.5">
              {users.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-blue-100/70 dark:border-slate-700">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Log Absen
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#0d62d6] dark:text-sky-400 tabular-nums mt-0.5">
              {logs.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-blue-100/70 dark:border-slate-700">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Pegawai Aktif
            </p>
            <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate mt-1">
              {activeUser.name}
            </p>
          </div>
        </div>

        {/* 3 Admin Sub-Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'absen' as AdminTab, label: 'Kelola Absen', icon: CalendarClock },
            { id: 'user' as AdminTab, label: 'Kelola User', icon: Users },
            { id: 'setting' as AdminTab, label: 'Setting', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            const active = adminTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAdminTab(t.id)}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0d62d6] text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: KELOLA & EDIT ABSEN */}
        {adminTab === 'absen' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchAbsen}
                  onChange={(e) => setSearchAbsen(e.target.value)}
                  placeholder="Cari nama pegawai, NIP, atau tanggal..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-xs text-[#0f2547] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0d62d6]"
                />
              </div>
              <button
                type="button"
                onClick={openNewLogForm}
                className="min-h-[40px] px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Absen</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['Semua', 'Masuk', 'Pulang', 'Izin', 'Sakit'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    typeFilter === type
                      ? 'bg-[#e8f1ff] dark:bg-sky-950 text-[#0d62d6] dark:text-sky-300 border border-blue-200 dark:border-sky-800'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white dark:bg-slate-800/90 rounded-2xl p-3.5 border border-blue-100/70 dark:border-slate-700 shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          log.type === 'Masuk'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : log.type === 'Pulang'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : log.type === 'Izin'
                                ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {log.type}
                      </span>
                      <span className="text-xs font-extrabold text-[#0f2547] dark:text-white truncate">
                        {log.userName || activeUser.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                      {log.dateLabel} · {log.time} · {log.location}
                    </p>
                    {log.notes && (
                      <p className="text-[11px] italic text-slate-500 dark:text-slate-400 truncate">
                        Catatan: {log.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingLog(false);
                        setEditingLog(log);
                      }}
                      aria-label="Edit absensi"
                      className="min-w-[38px] min-h-[38px] rounded-xl bg-blue-50 dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 hover:bg-blue-100 flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      aria-label="Hapus absensi"
                      className="min-w-[38px] min-h-[38px] rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: KELOLA USER / PEGAWAI */}
        {adminTab === 'user' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  placeholder="Cari nama pegawai atau NIP..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-xs text-[#0f2547] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0d62d6]"
                />
              </div>
              <button
                type="button"
                onClick={openNewUserForm}
                className="min-h-[40px] px-4 rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tambah User</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {filteredUsers.map((user) => {
                const isCurrent = user.id === activeUser.id;
                return (
                  <div
                    key={user.id}
                    className={`bg-white dark:bg-slate-800/90 rounded-2xl p-3.5 border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isCurrent
                        ? 'border-[#0d62d6] dark:border-sky-500'
                        : 'border-blue-100/70 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover object-top ring-2 ring-blue-100 dark:ring-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-bold text-[#0f2547] dark:text-white truncate">
                            {user.name}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              user.isAdmin
                                ? 'bg-[#0d62d6] text-white'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {user.isAdmin ? 'Admin' : 'Pegawai Biasa'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              user.statusLabel === 'Aktif'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {user.statusLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {user.role} · NIP. <span className="font-mono-tabular">{user.nip}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {!isCurrent ? (
                        <button
                          type="button"
                          onClick={() => onSwitchUser(user.id)}
                          className="min-h-[36px] px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Pakai</span>
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-sky-950 text-[#0d62d6] dark:text-sky-300 text-[11px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingUser(false);
                          setEditingUser(user);
                        }}
                        aria-label="Edit user"
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-blue-50 dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 hover:bg-blue-100 flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {users.length > 1 && !isCurrent && (
                        <button
                          type="button"
                          onClick={() => onDeleteUser(user.id)}
                          aria-label="Hapus user"
                          className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Perbandingan Hak Akses Kelompok Pegawai Biasa vs Admin */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-blue-100/80 dark:border-slate-700 overflow-hidden mt-3 text-xs">
              <div className="px-4 py-3 bg-[#f4f8ff] dark:bg-slate-800/90 border-b border-blue-100 dark:border-slate-700 flex items-center justify-between">
                <p className="font-extrabold text-[#0f2547] dark:text-white">
                  Perbandingan Akses: Pegawai Biasa vs Admin
                </p>
                <ShieldCheck className="w-4 h-4 text-[#0d62d6] dark:text-sky-400" />
              </div>
              <div className="grid grid-cols-12 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 font-bold text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-700">
                <span className="col-span-6">Fitur / Menu</span>
                <span className="col-span-3 text-center">Pegawai Biasa</span>
                <span className="col-span-3 text-center">Admin</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {ROLE_ACCESS_COMPARISON.map((item) => (
                  <div
                    key={item.feature}
                    className="grid grid-cols-12 items-center px-3 py-2.5 gap-1.5"
                  >
                    <span className="col-span-6 font-medium text-[#0f2547] dark:text-slate-200 leading-snug">
                      {item.feature}
                    </span>
                    <span
                      className={`col-span-3 text-center text-[11px] font-semibold ${
                        item.pegawaiAllowed
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.pegawai}
                    </span>
                    <span
                      className={`col-span-3 text-center text-[11px] font-semibold ${
                        item.adminAllowed
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.admin}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SETTING SISTEM ADMIN */}
        {adminTab === 'setting' && (
          <form onSubmit={handleSaveSystemSettings} className="space-y-3.5">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-blue-100/70 dark:border-slate-700 space-y-3 text-xs">
              <p className="text-sm font-bold text-[#0f2547] dark:text-white">
                Identitas Sekolah & Jam Kerja
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    value={sysForm.schoolName}
                    onChange={(e) => setSysForm({ ...sysForm, schoolName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Motto Sekolah
                  </label>
                  <input
                    type="text"
                    value={sysForm.schoolMotto}
                    onChange={(e) => setSysForm({ ...sysForm, schoolMotto: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Masuk Mulai
                  </label>
                  <input
                    type="time"
                    value={sysForm.checkInStart}
                    onChange={(e) => setSysForm({ ...sysForm, checkInStart: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-mono-tabular text-[#0f2547] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Masuk Batas
                  </label>
                  <input
                    type="time"
                    value={sysForm.checkInEnd}
                    onChange={(e) => setSysForm({ ...sysForm, checkInEnd: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-mono-tabular text-[#0f2547] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Pulang Mulai
                  </label>
                  <input
                    type="time"
                    value={sysForm.checkOutStart}
                    onChange={(e) => setSysForm({ ...sysForm, checkOutStart: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-mono-tabular text-[#0f2547] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Pulang Batas
                  </label>
                  <input
                    type="time"
                    value={sysForm.checkOutEnd}
                    onChange={(e) => setSysForm({ ...sysForm, checkOutEnd: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-mono-tabular text-[#0f2547] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Radius GPS Sekolah (meter)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    value={sysForm.maxRadiusMeters}
                    onChange={(e) =>
                      setSysForm({ ...sysForm, maxRadiusMeters: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    PIN Keamanan Admin
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={sysForm.adminPinEnabled}
                      onChange={(e) =>
                        setSysForm({ ...sysForm, adminPinEnabled: e.target.checked })
                      }
                      aria-label="Aktifkan PIN Admin"
                      className="w-4 h-4 accent-[#0d62d6]"
                    />
                    <input
                      type="text"
                      maxLength={8}
                      value={sysForm.adminPin}
                      onChange={(e) => setSysForm({ ...sysForm, adminPin: e.target.value })}
                      disabled={!sysForm.adminPinEnabled}
                      placeholder="123456"
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-[#0f2547] dark:text-white disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Pengaturan Titik Koordinat GPS Manual */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-blue-100/70 dark:border-slate-700 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#e8f1ff] dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0f2547] dark:text-white">
                      Titik Lokasi GPS Manual
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Atur koordinat agar jarak absen pegawai lebih presisi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSysForm((prev) => ({
                      ...prev,
                      locationName: SCHOOL_COORDS.name,
                      schoolLatitude: String(SCHOOL_COORDS.latitude),
                      schoolLongitude: String(SCHOOL_COORDS.longitude),
                    }));
                    setGpsStatusMsg({
                      type: 'ok',
                      text: 'Koordinat dikembalikan ke titik awal. Klik Simpan untuk menerapkan.',
                    });
                  }}
                  title="Reset ke titik default"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nama Titik Lokasi
                </label>
                <input
                  type="text"
                  value={sysForm.locationName}
                  onChange={(e) => setSysForm({ ...sysForm, locationName: e.target.value })}
                  placeholder="Contoh: Gerbang Utama SMA Negeri 1 Alalak"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Latitude (Lintang)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={sysForm.schoolLatitude}
                    onChange={(e) => handlePasteLatLngPair(e.target.value)}
                    placeholder="-3.26842"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Longitude (Bujur)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={sysForm.schoolLongitude}
                    onChange={(e) =>
                      setSysForm({ ...sysForm, schoolLongitude: e.target.value })
                    }
                    placeholder="114.58524"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Tips: Anda dapat menyalin pasangan koordinat dari Google Maps (misal{' '}
                <span className="font-mono-tabular">-3.26842, 114.58524</span>) lalu tempel langsung ke kolom Latitude.
              </p>

              <button
                type="button"
                disabled={capturingGps}
                onClick={handleCaptureCurrentGps}
                className="w-full min-h-[40px] rounded-xl bg-[#e8f1ff] dark:bg-slate-700 hover:bg-blue-100 text-[#0d62d6] dark:text-sky-300 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Crosshair className="w-4 h-4" />
                <span>
                  {capturingGps
                    ? 'Membaca Koordinat GPS...'
                    : 'Ambil Titik dari GPS Perangkat Saat Ini'}
                </span>
              </button>

              {gpsStatusMsg && (
                <div
                  className={`rounded-xl px-3 py-2 font-medium ${
                    gpsStatusMsg.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                  }`}
                >
                  {gpsStatusMsg.text}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onGoSettings}
              className="w-full min-h-[44px] rounded-xl bg-[#e8f1ff] dark:bg-slate-800 hover:bg-blue-100 text-[#0d62d6] dark:text-sky-400 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Kelola Koneksi Google Sheet (Apps Script)</span>
            </button>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{sysSaved ? 'Pengaturan Admin Disimpan' : 'Simpan Pengaturan Admin'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Modal Tambah / Edit Absensi */}
      {editingLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-[#0f2547] dark:text-white">
                {isCreatingLog ? 'Tambah Absensi Manual' : 'Edit Data Absensi'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingLog(null)}
                aria-label="Tutup modal absen"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLog} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Pegawai
                </label>
                <select
                  value={editingLog.userId || activeUser.id}
                  onChange={(e) => setEditingLog({ ...editingLog, userId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.nip})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Jenis Absen
                  </label>
                  <select
                    value={editingLog.type}
                    onChange={(e) =>
                      setEditingLog({
                        ...editingLog,
                        type: e.target.value as AttendanceLogType,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                  >
                    <option value="Masuk">Masuk</option>
                    <option value="Pulang">Pulang</option>
                    <option value="Izin">Izin</option>
                    <option value="Sakit">Sakit</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={editingLog.date}
                    onChange={(e) => setEditingLog({ ...editingLog, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Waktu
                  </label>
                  <div className="relative">
                    <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={editingLog.time}
                      onChange={(e) => setEditingLog({ ...editingLog, time: e.target.value })}
                      placeholder="08:00:00"
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Lokasi
                  </label>
                  <input
                    type="text"
                    value={editingLog.location}
                    onChange={(e) => setEditingLog({ ...editingLog, location: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={editingLog.notes || ''}
                  onChange={(e) => setEditingLog({ ...editingLog, notes: e.target.value })}
                  placeholder="Keterangan tambahan..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingLog(null)}
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0d62d6] text-white font-bold cursor-pointer"
                >
                  Simpan Absen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit User */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[88vh] flex flex-col border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-[#0f2547] dark:text-white">
                {isCreatingUser ? 'Tambah User / Pegawai' : 'Edit Data Pegawai'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Tutup modal user"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-5 overflow-y-auto space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  placeholder="Contoh: Ahmad Fauzi, S.Pd"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    NIP
                  </label>
                  <input
                    type="text"
                    value={editingUser.nip}
                    onChange={(e) => setEditingUser({ ...editingUser, nip: e.target.value })}
                    placeholder="199001012020121001"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Jabatan / Mapel
                  </label>
                  <input
                    type="text"
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={editingUser.gender}
                    onChange={(e) => setEditingUser({ ...editingUser, gender: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Status Pegawai
                  </label>
                  <select
                    value={editingUser.statusLabel}
                    onChange={(e) =>
                      setEditingUser({ ...editingUser, statusLabel: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    No. HP
                  </label>
                  <input
                    type="tel"
                    value={editingUser.phone}
                    onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editingUser.email}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    placeholder="nama@sman1alalak.sch.id"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0f2547] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-end">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Kata Sandi Login
                  </label>
                  <input
                    type="text"
                    value={editingUser.password ?? '123456'}
                    onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                    placeholder="Minimal 4 karakter"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                    required
                  />
                </div>
                <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer min-h-[42px]">
                  <input
                    type="checkbox"
                    checked={Boolean(editingUser.isAdmin)}
                    onChange={(e) => setEditingUser({ ...editingUser, isAdmin: e.target.checked })}
                    className="w-4 h-4 accent-[#0d62d6]"
                  />
                  <span className="font-semibold text-[#0f2547] dark:text-slate-100">
                    Hak Akses Admin
                  </span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0d62d6] text-white font-bold cursor-pointer"
                >
                  Simpan User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
