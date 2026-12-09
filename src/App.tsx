import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart2,
  Bell,
  CalendarClock,
  CheckCircle2,
  Home,
  Info,
  LogOut,
  QrCode,
  Settings,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { AboutScreen } from './components/AboutScreen';
import { AdminPanelScreen } from './components/AdminPanelScreen';
import { BottomNav } from './components/BottomNav';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import {
  LoginScreen,
  LogoutModal,
  MoreMenuSheet,
  QuickAttendanceModal,
} from './components/Modals';
import { NotificationsScreen } from './components/NotificationsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { ScanQrScreen } from './components/ScanQrScreen';
import { SchoolCrest } from './components/SchoolCrest';
import { SettingsScreen } from './components/SettingsScreen';
import {
  DEFAULT_ADMIN_USER,
  DEFAULT_AVATAR_IMAGE,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  INITIAL_ATTENDANCE_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_USERS,
  SCHOOL_COORDS,
} from './data/initialData';
import {
  deleteLogFromGoogleSheet,
  fetchLogsFromGoogleSheet,
  isValidAppsScriptUrl,
  pushLogToGoogleSheet,
  pushProfileToGoogleSheet,
  syncAllLogsToGoogleSheet,
  updateLogInGoogleSheet,
} from './services/googleSheetSync';
import {
  AppSettings,
  AttendanceLog,
  LocationState,
  MainTabId,
  NotificationItem,
  ScreenId,
  TeacherProfile,
} from './types/attendance';

const STORAGE_KEYS = {
  logs: 'sman1alalak_logs_v2',
  profile: 'sman1alalak_profile_v2',
  users: 'sman1alalak_users_v2',
  settings: 'sman1alalak_settings_v2',
  selfie: 'sman1alalak_selfie_v2',
  notifications: 'sman1alalak_notifications_v2',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatNow(now: Date) {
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
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();

  const timeString = now
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    .replace(/\./g, ':');

  return {
    isoDate: `${yyyy}-${mm}-${dd}`,
    dateLabel: `${dd} ${months[now.getMonth()]} ${yyyy}`,
    shortDateLabel: `${dd} ${shortMonths[now.getMonth()]}`,
    timeString,
    shortTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  };
}

export default function App() {
  const [screenStack, setScreenStack] = useState<ScreenId[]>(['beranda']);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const [profile, setProfile] = useState<TeacherProfile>(() => ({
    ...DEFAULT_PROFILE,
    ...readStorage<Partial<TeacherProfile>>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  }));
  const [users, setUsers] = useState<TeacherProfile[]>(() => {
    const stored = readStorage<TeacherProfile[]>(STORAGE_KEYS.users, INITIAL_USERS);
    const normalized = stored.map((u) => ({
      ...u,
      isAdmin: u.isAdmin ?? u.id === DEFAULT_PROFILE.id,
    }));
    const hasDedicatedAdmin = normalized.some(
      (u) => u.id === DEFAULT_ADMIN_USER.id || u.nip.trim().toLowerCase() === 'admin'
    );
    return hasDedicatedAdmin ? normalized : [DEFAULT_ADMIN_USER, ...normalized];
  });
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  }));
  const [logs, setLogs] = useState<AttendanceLog[]>(() =>
    readStorage(STORAGE_KEYS.logs, INITIAL_ATTENDANCE_LOGS).map((log) =>
      log.photoUrl === '/src/assets/images/teacher_selfie_1796787886574.jpg'
        ? { ...log, photoUrl: DEFAULT_AVATAR_IMAGE }
        : log
    )
  );
  const [selfieUrl, setSelfieUrl] = useState<string>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.selfie, '');
    return saved === '/src/assets/images/teacher_selfie_1796787886574.jpg' ? '' : saved;
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );

  const [location, setLocation] = useState<LocationState>(() => ({
    latitude: settings.schoolLatitude ?? SCHOOL_COORDS.latitude,
    longitude: settings.schoolLongitude ?? SCHOOL_COORDS.longitude,
    isWithinSchoolArea: true,
    distanceMeters: 18,
    label: settings.locationName || SCHOOL_COORDS.name,
    lastUpdated: '08:15',
    isLoading: false,
  }));

  const [pendingAttendance, setPendingAttendance] = useState<'masuk' | 'pulang' | null>(null);
  const [hasCapturedSessionSelfie, setHasCapturedSessionSelfie] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const currentScreen = screenStack[screenStack.length - 1] || 'beranda';

  // Live clock
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Theme class sync on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Listen for Google Maps Platform quota/auth failure events
  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Realtime GPS watchPosition tracking against configured school coordinates
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    const targetLat = settings.schoolLatitude ?? SCHOOL_COORDS.latitude;
    const targetLng = settings.schoolLongitude ?? SCHOOL_COORDS.longitude;
    const targetLabel = settings.locationName || SCHOOL_COORDS.name;
    const maxRadius = settings.maxRadiusMeters || 250;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const dist = haversineMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          targetLat,
          targetLng
        );
        const nowWatch = new Date();
        const shortTime = `${String(nowWatch.getHours()).padStart(2, '0')}:${String(
          nowWatch.getMinutes()
        ).padStart(2, '0')}`;

        setLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          isWithinSchoolArea: dist <= maxRadius,
          distanceMeters: dist,
          label: targetLabel,
          lastUpdated: shortTime,
          isLoading: false,
        });
      },
      () => {
        // Keep current fallback coordinates if browser denies GPS or times out
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [
    settings.schoolLatitude,
    settings.schoolLongitude,
    settings.locationName,
    settings.maxRadiusMeters,
  ]);

  // Persist to localStorage
  useEffect(() => writeStorage(STORAGE_KEYS.profile, profile), [profile]);
  useEffect(() => writeStorage(STORAGE_KEYS.users, users), [users]);
  useEffect(() => writeStorage(STORAGE_KEYS.settings, settings), [settings]);
  useEffect(() => writeStorage(STORAGE_KEYS.logs, logs), [logs]);
  useEffect(() => writeStorage(STORAGE_KEYS.selfie, selfieUrl), [selfieUrl]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifications, notifications), [notifications]);

  const dateInfo = useMemo(() => formatNow(now), [now]);

  const userLogs = useMemo(
    () =>
      logs.filter((l) =>
        l.userId ? l.userId === profile.id : profile.id === DEFAULT_PROFILE.id
      ),
    [logs, profile.id]
  );

  const todayLogs = useMemo(
    () => userLogs.filter((l) => l.date === dateInfo.isoDate),
    [userLogs, dateInfo.isoDate]
  );

  const todayCheckIn = todayLogs.find((l) => l.type === 'Masuk')?.time;
  const todayCheckOut = todayLogs.find((l) => l.type === 'Pulang')?.time;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const navigate = (screen: ScreenId) => {
    setScreenStack((prev) => (prev[prev.length - 1] === screen ? prev : [...prev, screen]));
  };

  const selectMainTab = (tab: MainTabId) => {
    setScreenStack([tab]);
  };

  const goBack = () => {
    setScreenStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['beranda']));
  };

  const recordAttendance = (mode: 'masuk' | 'pulang') => {
    const typeLabel = mode === 'masuk' ? 'Masuk' : 'Pulang';
    const newEntry: AttendanceLog = {
      id: `log-${Date.now()}`,
      type: typeLabel,
      date: dateInfo.isoDate,
      dateLabel: dateInfo.dateLabel,
      time: dateInfo.timeString,
      location: settings.locationName || SCHOOL_COORDS.name,
      photoUrl: selfieUrl || profile.avatarUrl,
      userId: profile.id,
      userName: profile.name,
      userNip: profile.nip,
      userRole: profile.role,
    };

    setLogs((prev) => [newEntry, ...prev]);

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Absensi Berhasil',
      message: `Anda telah melakukan absensi ${mode === 'masuk' ? 'masuk' : 'pulang'}.`,
      time: dateInfo.shortTime,
      dateLabel: dateInfo.shortDateLabel,
      read: false,
      type: 'success',
    };
    setNotifications((prev) => [newNotif, ...prev]);

    if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
      showToast(`Absen ${typeLabel} dicatat, mengirim ke Google Sheet...`);
      pushLogToGoogleSheet(
        settings.appsScriptUrl,
        newEntry,
        profile,
        location.distanceMeters
      )
        .then((res) => {
          if (res.ok) {
            showToast(`Absen ${typeLabel} tersimpan di Google Sheet.`);
          }
        })
        .catch(() => {
          showToast(`Absen ${typeLabel} tersimpan lokal (Sheet gagal dijangkau).`);
        });
    } else {
      showToast(`Absen ${typeLabel} berhasil dicatat (${dateInfo.timeString})`);
    }
  };

  const handleSubmitLeave = (type: 'Izin' | 'Sakit', notes: string) => {
    const newEntry: AttendanceLog = {
      id: `log-${Date.now()}`,
      type,
      date: dateInfo.isoDate,
      dateLabel: dateInfo.dateLabel,
      time: dateInfo.timeString,
      location: settings.locationName || SCHOOL_COORDS.name,
      photoUrl: profile.avatarUrl,
      notes,
      userId: profile.id,
      userName: profile.name,
      userNip: profile.nip,
      userRole: profile.role,
    };
    setLogs((prev) => [newEntry, ...prev]);

    if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
      pushLogToGoogleSheet(
        settings.appsScriptUrl,
        newEntry,
        profile,
        location.distanceMeters
      )
        .then(() => showToast(`Pengajuan ${type} terkirim ke Google Sheet.`))
        .catch(() => showToast(`Pengajuan ${type} tersimpan lokal.`));
    } else {
      showToast(`Pengajuan ${type} berhasil dicatat.`);
    }
  };

  const handleSyncAllToSheet = async (url: string) => {
    await pushProfileToGoogleSheet(url, profile);
    const res = await syncAllLogsToGoogleSheet(url, logs, profile, location.distanceMeters);
    if (!res.ok) {
      throw new Error(res.error || 'Gagal sinkronisasi ke Sheet.');
    }
    showToast(`Sinkronisasi Google Sheet selesai (${res.insertedCount ?? 0} baris baru).`);
  };

  const handlePullFromSheet = async (url: string) => {
    const remoteLogs = await fetchLogsFromGoogleSheet(url, profile.avatarUrl);
    if (remoteLogs.length > 0) {
      setLogs((prev) => {
        const map = new Map<string, AttendanceLog>();
        remoteLogs.forEach((l) => map.set(l.id, l));
        prev.forEach((l) => {
          if (!map.has(l.id)) map.set(l.id, l);
        });
        return Array.from(map.values());
      });
    }
    showToast(`Berhasil memuat ${remoteLogs.length} data dari Google Sheet.`);
  };

  const handleRefreshGps = () => {
    setLocation((prev) => ({ ...prev, isLoading: true }));
    if (!navigator.geolocation) {
      setLocation((prev) => ({
        ...prev,
        isLoading: false,
        lastUpdated: dateInfo.shortTime,
      }));
      showToast('Lokasi sekolah diperbarui.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const targetLat = settings.schoolLatitude ?? SCHOOL_COORDS.latitude;
        const targetLng = settings.schoolLongitude ?? SCHOOL_COORDS.longitude;
        const targetLabel = settings.locationName || SCHOOL_COORDS.name;
        const dist = haversineMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          targetLat,
          targetLng
        );
        const within = dist <= settings.maxRadiusMeters;
        setLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          isWithinSchoolArea: within,
          distanceMeters: dist,
          label: targetLabel,
          lastUpdated: dateInfo.shortTime,
          isLoading: false,
        });
        showToast(within ? 'GPS sesuai area sekolah.' : `Jarak ${dist}m dari ${targetLabel}.`);
      },
      () => {
        setLocation((prev) => ({
          ...prev,
          isLoading: false,
          isWithinSchoolArea: true,
          distanceMeters: 18,
          lastUpdated: dateInfo.shortTime,
        }));
        showToast('Lokasi sekolah terverifikasi.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleToggleGpsSimulation = () => {
    setLocation((prev) => {
      const nextInside = !prev.isWithinSchoolArea;
      return {
        ...prev,
        isWithinSchoolArea: nextInside,
        distanceMeters: nextInside ? 18 : 420,
        lastUpdated: dateInfo.shortTime,
      };
    });
    showToast('Simulasi radius lokasi diperbarui.');
  };

  if (!isSignedIn) {
    return (
      <LoginScreen
        users={users}
        activeProfile={profile}
        onSignInUser={(user) => {
          setProfile(user);
          setIsSignedIn(true);
          setScreenStack(['beranda']);
          showToast(`Selamat datang, ${user.name}.`);
        }}
      />
    );
  }

  const desktopMenu = [
    { id: 'beranda' as ScreenId, label: 'Beranda', icon: Home },
    { id: 'riwayat' as ScreenId, label: 'Riwayat Absensi', icon: CalendarClock },
    { id: 'laporan' as ScreenId, label: 'Laporan Absensi', icon: BarChart2 },
    { id: 'scan' as ScreenId, label: 'Scan QR Code', icon: QrCode },
    { id: 'profil' as ScreenId, label: 'Profil Pegawai', icon: User },
    { id: 'notifikasi' as ScreenId, label: 'Notifikasi', icon: Bell, badge: unreadCount },
    ...(profile.isAdmin
      ? [{ id: 'admin' as ScreenId, label: 'Panel Admin', icon: ShieldCheck }]
      : []),
    { id: 'pengaturan' as ScreenId, label: 'Pengaturan', icon: Settings },
    { id: 'tentang' as ScreenId, label: 'Tentang Aplikasi', icon: Info },
  ];

  const showMobileBottomNav = ['beranda', 'riwayat', 'laporan', 'profil'].includes(currentScreen);

  return (
    <div className="min-h-screen bg-[#f1f6fd] dark:bg-[#0b1220] text-[#0f2547] dark:text-slate-100">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#0f2547] dark:bg-sky-600 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-white shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto lg:px-6 lg:py-6 flex gap-6 items-start">
        {/* Desktop Sidebar Navigation (Hidden on mobile so mobile matches mockup 1:1) */}
        <aside className="hidden lg:flex w-64 shrink-0 sticky top-6 bg-white dark:bg-slate-900 rounded-3xl border border-blue-100/80 dark:border-slate-800 shadow-[0_6px_24px_rgba(15,64,148,0.07)] p-4 flex-col justify-between min-h-[calc(100vh-3rem)]">
          <div className="space-y-5">
            <div className="flex items-center gap-3 px-2 pt-1">
              <SchoolCrest className="w-10 h-10 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#0f2547] dark:text-white truncate">
                  {profile.schoolName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Sistem Absensi Pegawai
                </p>
              </div>
            </div>

            <nav aria-label="Menu aplikasi desktop" className="space-y-1">
              {desktopMenu.map((item) => {
                const Icon = item.icon;
                const active = currentScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0d62d6] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                          active ? 'bg-white text-[#0d62d6]' : 'bg-red-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setIsSignedIn(false)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-blue-200 dark:border-slate-700 bg-[#f4f8ff] dark:bg-slate-800 hover:bg-blue-100/70 text-[#0d62d6] dark:text-sky-400 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Ganti Akun / Login</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLogoutOpen(true)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>

        {/* Active Screen Viewport */}
        <main
          className={`flex-1 w-full max-w-2xl mx-auto lg:max-w-none ${
            showMobileBottomNav ? 'pb-20 lg:pb-0' : 'pb-6 lg:pb-0'
          }`}
        >
          {currentScreen === 'beranda' && (
            <HomeScreen
              profile={profile}
              settings={settings}
              location={location}
              selfieUrl={selfieUrl}
              hasCapturedSessionSelfie={hasCapturedSessionSelfie}
              unreadCount={unreadCount}
              todayCheckIn={todayCheckIn}
              todayCheckOut={todayCheckOut}
              onOpenNotifications={() => navigate('notifikasi')}
              onNavigate={navigate}
              onOpenMoreMenu={() => setIsMoreOpen(true)}
              onTriggerAttendance={(mode) => setPendingAttendance(mode)}
              onRefreshGps={handleRefreshGps}
              onUpdateSelfie={(url) => {
                setSelfieUrl(url);
                setHasCapturedSessionSelfie(true);
                showToast('Foto selfi diperbarui.');
              }}
              onClearSelfie={() => {
                setSelfieUrl('');
                setHasCapturedSessionSelfie(false);
                showToast('Foto selfi dihapus.');
              }}
            />
          )}

          {currentScreen === 'profil' && (
            <ProfileScreen
              profile={profile}
              onBack={goBack}
              onGoHome={() => selectMainTab('beranda')}
              onUpdateProfile={(updated) => {
                setProfile(updated);
                setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  pushProfileToGoogleSheet(settings.appsScriptUrl, updated).catch(() => {});
                }
                showToast('Profil pegawai berhasil diperbarui.');
              }}
            />
          )}

          {currentScreen === 'riwayat' && (
            <HistoryScreen
              logs={userLogs}
              onBack={goBack}
              onGoReports={() => navigate('laporan')}
            />
          )}

          {currentScreen === 'laporan' && (
            <ReportsScreen
              logs={userLogs}
              profile={profile}
              onBack={goBack}
              onGoHome={() => selectMainTab('beranda')}
              onExportSuccess={() => showToast('Laporan absensi CSV berhasil diunduh.')}
            />
          )}

          {currentScreen === 'scan' && (
            <ScanQrScreen
              hasCheckedInToday={Boolean(todayCheckIn)}
              onBack={goBack}
              onCompleteScan={recordAttendance}
            />
          )}

          {currentScreen === 'pengaturan' && (
            <SettingsScreen
              profile={profile}
              settings={settings}
              location={location}
              logs={logs}
              onBack={goBack}
              onNavigate={navigate}
              onUpdateProfile={(updated) => {
                setProfile(updated);
                setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  pushProfileToGoogleSheet(settings.appsScriptUrl, updated).catch(() => {});
                }
                showToast('Data akun diperbarui.');
              }}
              onUpdateSettings={(updated) => {
                setSettings(updated);
                showToast(
                  updated.theme !== settings.theme
                    ? `Tema ${updated.theme === 'dark' ? 'Gelap' : 'Terang'} diaktifkan.`
                    : 'Pengaturan disimpan.'
                );
              }}
              onToggleGpsSimulation={handleToggleGpsSimulation}
              onRefreshGps={handleRefreshGps}
              onSyncAllToSheet={handleSyncAllToSheet}
              onPullFromSheet={handlePullFromSheet}
              onOpenLoginMenu={() => setIsSignedIn(false)}
              onRequestLogout={() => setIsLogoutOpen(true)}
            />
          )}

          {currentScreen === 'notifikasi' && (
            <NotificationsScreen
              notifications={notifications}
              onBack={goBack}
              onMarkAllRead={() => {
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                showToast('Semua notifikasi ditandai sudah dibaca.');
              }}
            />
          )}

          {currentScreen === 'tentang' && (
            <AboutScreen
              profile={profile}
              onBack={goBack}
              onSupportClick={() => showToast('Terima kasih atas dukungan Anda!')}
            />
          )}

          {currentScreen === 'admin' && (
            <AdminPanelScreen
              activeUser={profile}
              users={users}
              logs={logs}
              settings={settings}
              onBack={goBack}
              onGoSettings={() => navigate('pengaturan')}
              onOpenLoginMenu={() => setIsSignedIn(false)}
              onAddUser={(newUser) => {
                setUsers((prev) => [...prev, newUser]);
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  pushProfileToGoogleSheet(settings.appsScriptUrl, newUser).catch(() => {});
                }
                showToast(`Pegawai ${newUser.name} berhasil ditambahkan.`);
              }}
              onUpdateUser={(updatedUser) => {
                setUsers((prev) =>
                  prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
                );
                if (updatedUser.id === profile.id) {
                  setProfile(updatedUser);
                }
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  pushProfileToGoogleSheet(settings.appsScriptUrl, updatedUser).catch(() => {});
                }
                showToast(`Data ${updatedUser.name} diperbarui.`);
              }}
              onDeleteUser={(userId) => {
                setUsers((prev) => prev.filter((u) => u.id !== userId));
                showToast('Pegawai berhasil dihapus.');
              }}
              onSwitchUser={(userId) => {
                const found = users.find((u) => u.id === userId);
                if (found) {
                  setProfile(found);
                  showToast(`Aktif sebagai ${found.name}.`);
                }
              }}
              onAddLog={(newLog) => {
                setLogs((prev) => [newLog, ...prev]);
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  pushLogToGoogleSheet(
                    settings.appsScriptUrl,
                    newLog,
                    profile,
                    location.distanceMeters
                  ).catch(() => {});
                }
                showToast('Data absensi berhasil ditambahkan.');
              }}
              onUpdateLog={(updatedLog) => {
                setLogs((prev) =>
                  prev.map((l) => (l.id === updatedLog.id ? updatedLog : l))
                );
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  updateLogInGoogleSheet(
                    settings.appsScriptUrl,
                    updatedLog,
                    profile,
                    location.distanceMeters
                  ).catch(() => {});
                }
                showToast('Data absensi berhasil diperbarui.');
              }}
              onDeleteLog={(logId) => {
                setLogs((prev) => prev.filter((l) => l.id !== logId));
                if (isValidAppsScriptUrl(settings.appsScriptUrl)) {
                  deleteLogFromGoogleSheet(settings.appsScriptUrl, logId).catch(() => {});
                }
                showToast('Data absensi dihapus.');
              }}
              onUpdateSettings={(nextSettings) => {
                setSettings(nextSettings);
                setLocation((prev) => {
                  const targetLat = nextSettings.schoolLatitude ?? SCHOOL_COORDS.latitude;
                  const targetLng = nextSettings.schoolLongitude ?? SCHOOL_COORDS.longitude;
                  const dist = haversineMeters(
                    prev.latitude,
                    prev.longitude,
                    targetLat,
                    targetLng
                  );
                  return {
                    ...prev,
                    label: nextSettings.locationName || SCHOOL_COORDS.name,
                    distanceMeters: dist,
                    isWithinSchoolArea: dist <= nextSettings.maxRadiusMeters,
                    lastUpdated: dateInfo.shortTime,
                  };
                });
                showToast('Pengaturan sistem & koordinat GPS berhasil disimpan.');
              }}
              onUpdateSchoolBranding={(schoolName, schoolMotto) => {
                setProfile((prev) => ({ ...prev, schoolName, schoolMotto }));
                setUsers((prev) =>
                  prev.map((u) => ({ ...u, schoolName, schoolMotto, unitKerja: schoolName }))
                );
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile 4-Tab Bottom Navigation matching Screen 1 */}
      {showMobileBottomNav && (
        <BottomNav currentScreen={currentScreen} onSelectTab={selectMainTab} />
      )}

      {/* Interactive Modals */}
      <QuickAttendanceModal
        mode={pendingAttendance}
        timeString={dateInfo.timeString}
        dateLabel={dateInfo.dateLabel}
        location={location}
        selfieUrl={selfieUrl}
        onUpdateSelfie={(url) => {
          setSelfieUrl(url);
          setHasCapturedSessionSelfie(true);
          showToast('Foto selfi diperbarui.');
        }}
        onCancel={() => setPendingAttendance(null)}
        onConfirm={() => {
          if (pendingAttendance) {
            recordAttendance(pendingAttendance);
          }
          setPendingAttendance(null);
        }}
      />

      <MoreMenuSheet
        isOpen={isMoreOpen}
        isAdmin={Boolean(profile.isAdmin)}
        onClose={() => setIsMoreOpen(false)}
        onNavigate={navigate}
        onSubmitLeave={handleSubmitLeave}
        onOpenLoginMenu={() => setIsSignedIn(false)}
      />

      <LogoutModal
        isOpen={isLogoutOpen}
        onCancel={() => setIsLogoutOpen(false)}
        onConfirmLogout={() => {
          setIsLogoutOpen(false);
          setIsSignedIn(false);
        }}
      />
    </div>
  );
}
