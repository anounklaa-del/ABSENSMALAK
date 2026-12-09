import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Download, Home, XCircle } from 'lucide-react';
import { MONTHLY_BASELINE_STATS } from '../data/initialData';
import { AttendanceLog, TeacherProfile } from '../types/attendance';
import { SubPageHeader } from './SubPageHeader';

interface ReportsScreenProps {
  logs: AttendanceLog[];
  profile: TeacherProfile;
  onBack: () => void;
  onGoHome: () => void;
  onExportSuccess: () => void;
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({
  logs,
  profile,
  onBack,
  onGoHome,
  onExportSuccess,
}) => {
  const [rangeTab, setRangeTab] = useState<'Mingguan' | 'Bulanan' | 'Tahunan'>('Bulanan');
  const [selectedMonth, setSelectedMonth] = useState('Desember 2025');

  const counts = useMemo(() => {
    const base =
      rangeTab === 'Mingguan'
        ? { hadir: 5, izin: 0, sakit: 0 }
        : rangeTab === 'Tahunan'
          ? { hadir: 248, izin: 6, sakit: 2 }
          : {
              hadir:
                MONTHLY_BASELINE_STATS.hadir +
                1 +
                logs.filter(
                  (l) =>
                    l.type === 'Masuk' &&
                    !l.id.startsWith('log-2025-11') &&
                    l.id !== 'log-2025-12-01-in'
                ).length,
              izin:
                1 +
                logs.filter((l) => l.type === 'Izin' && l.id !== 'log-2025-11-28-izin')
                  .length,
              sakit: logs.filter((l) => l.type === 'Sakit').length,
            };

    const total = base.hadir + base.izin + base.sakit;
    const pct = total > 0 ? Math.round((base.hadir / total) * 100) : 100;
    return { ...base, total, pct };
  }, [logs, rangeTab]);

  // SVG Donut math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const hadirDash = counts.total > 0 ? (counts.hadir / counts.total) * circumference : circumference;
  const izinDash = counts.total > 0 ? (counts.izin / counts.total) * circumference : 0;
  const sakitDash = counts.total > 0 ? (counts.sakit / counts.total) * circumference : 0;

  const handleDownloadCsv = () => {
    const headers = ['Tanggal', 'Jenis', 'Waktu', 'Lokasi', 'Catatan'];
    const rows = logs.map((l) => [
      l.dateLabel,
      l.type,
      l.time,
      l.location,
      l.notes ? `"${l.notes.replace(/"/g, '""')}"` : '',
    ]);
    const summaryRow = [
      '',
      `Ringkasan ${rangeTab} (${selectedMonth})`,
      `Hadir: ${counts.hadir}`,
      `Izin: ${counts.izin}`,
      `Sakit: ${counts.sakit}`,
    ];
    const csv = [headers.join(','), ...rows.map((r) => r.join(',')), summaryRow.join(',')].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan-Absensi-${profile.name.replace(/\s+/g, '-')}-${selectedMonth.replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onExportSuccess();
  };

  return (
    <div className="relative min-h-[calc(100vh-5rem)] bg-[#f7faff] dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col justify-between">
      <div>
        <SubPageHeader
          title="Laporan Absensi"
          onBack={onBack}
          rightIcon={<Home className="w-5 h-5" />}
          onRightClick={onGoHome}
          rightLabel="Kembali ke Beranda"
        />

        <div className="p-4 sm:p-5 space-y-4">
          {/* Segmented Tabs: Mingguan | Bulanan | Tahunan */}
          <div className="grid grid-cols-3 gap-2">
            {(['Mingguan', 'Bulanan', 'Tahunan'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRangeTab(tab)}
                className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  rangeTab === tab
                    ? 'bg-[#1a73e8] text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Month Dropdown */}
          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 rounded-xl border border-blue-100 dark:border-slate-700 px-3.5 py-2.5 shadow-2xs">
            <Calendar className="w-4 h-4 text-[#0d62d6] dark:text-sky-400 shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Pilih periode bulan"
              className="w-full bg-transparent text-xs sm:text-sm font-semibold text-[#0f2547] dark:text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="Desember 2025">Desember 2025</option>
              <option value="November 2025">November 2025</option>
              <option value="Oktober 2025">Oktober 2025</option>
            </select>
          </div>

          {/* 3 Stat Cards: Hadir | Izin | Sakit */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl bg-[#e7f8ed] dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-900 p-3 flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full bg-[#16a34a] text-white flex items-center justify-center mb-1.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Hadir
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#0f2547] dark:text-white tabular-nums mt-0.5">
                {counts.hadir}
              </span>
            </div>

            <div className="rounded-2xl bg-[#fef6e4] dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-900 p-3 flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full bg-[#f59e0b] text-white flex items-center justify-center mb-1.5">
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Izin
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#0f2547] dark:text-white tabular-nums mt-0.5">
                {counts.izin}
              </span>
            </div>

            <div className="rounded-2xl bg-[#feeceb] dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-900 p-3 flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full bg-[#ef4444] text-white flex items-center justify-center mb-1.5">
                <XCircle className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Sakit
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#0f2547] dark:text-white tabular-nums mt-0.5">
                {counts.sakit}
              </span>
            </div>
          </div>

          {/* Donut Chart Card matching Screen 4 */}
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl p-4 sm:p-5 shadow-[0_4px_16px_rgba(15,64,148,0.06)] border border-blue-100/70 dark:border-slate-700 flex items-center justify-between gap-4">
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="16"
                  className="dark:stroke-slate-700"
                />
                {/* Hadir Segment */}
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="16"
                  strokeDasharray={`${hadirDash} ${circumference}`}
                  strokeDashoffset="0"
                />
                {/* Izin Segment */}
                {counts.izin > 0 && (
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="16"
                    strokeDasharray={`${izinDash} ${circumference}`}
                    strokeDashoffset={-hadirDash}
                  />
                )}
                {/* Sakit Segment */}
                {counts.sakit > 0 && (
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="16"
                    strokeDasharray={`${sakitDash} ${circumference}`}
                    strokeDashoffset={-(hadirDash + izinDash)}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl sm:text-2xl font-extrabold text-[#0f2547] dark:text-white tabular-nums leading-none">
                  {counts.pct}%
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                  Kehadiran
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex-1 space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
                  <span>Hadir</span>
                </span>
                <span className="font-bold tabular-nums text-[#0f2547] dark:text-white">
                  {counts.hadir}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                  <span>Izin</span>
                </span>
                <span className="font-bold tabular-nums text-[#0f2547] dark:text-white">
                  {counts.izin}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                  <span>Sakit</span>
                </span>
                <span className="font-bold tabular-nums text-[#0f2547] dark:text-white">
                  {counts.sakit}
                </span>
              </div>
            </div>
          </div>

          {/* Unduh Laporan Button */}
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#1768e0] to-[#0b4eb8] hover:brightness-105 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Laporan</span>
          </button>
        </div>
      </div>

      {/* Bottom decorative wave accent matching Screen 4 */}
      <div className="h-10 w-full overflow-hidden pointer-events-none" aria-hidden="true">
        <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="w-full h-full">
          <path d="M0,25 Q120,0 240,28 T400,15 L400,50 L0,50 Z" fill="#1768e0" opacity="0.9" />
          <path d="M180,35 Q290,10 400,32 L400,50 L180,50 Z" fill="#f59e0b" opacity="0.85" />
          <path d="M0,38 Q160,18 320,42 L400,38 L400,50 L0,50 Z" fill="#0d4bb5" />
        </svg>
      </div>
    </div>
  );
};
