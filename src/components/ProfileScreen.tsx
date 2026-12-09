import React, { useRef, useState } from 'react';
import { Camera, Check, Home, Info, Mail, Pencil, Phone, X } from 'lucide-react';
import { TeacherProfile } from '../types/attendance';
import { SubPageHeader } from './SubPageHeader';

interface ProfileScreenProps {
  profile: TeacherProfile;
  onBack: () => void;
  onGoHome: () => void;
  onUpdateProfile: (updated: TeacherProfile) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  onBack,
  onGoHome,
  onUpdateProfile,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<TeacherProfile>(profile);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const updated = { ...profile, avatarUrl: reader.result };
        setDraft(updated);
        onUpdateProfile(updated);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draft);
    setIsEditing(false);
  };

  return (
    <div className="relative min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)]">
      <SubPageHeader
        title="Profil Pegawai"
        onBack={onBack}
        rightIcon={<Home className="w-5 h-5" />}
        onRightClick={onGoHome}
        rightLabel="Kembali ke Beranda"
      />

      {/* Subtle corner floral/wave backdrop matching Screen 2 */}
      <div className="pointer-events-none absolute top-16 inset-x-0 h-44 overflow-hidden opacity-60" aria-hidden="true">
        <svg viewBox="0 0 400 140" className="w-full h-full" preserveAspectRatio="none">
          <path d="M0,20 Q60,40 40,120 L0,120 Z" fill="#dbeafe" />
          <path d="M400,15 Q340,45 360,125 L400,125 Z" fill="#fef08a" />
          <path d="M400,50 Q360,75 375,135 L400,135 Z" fill="#bfdbfe" />
        </svg>
      </div>

      <div className="relative z-10 p-4 sm:p-6 space-y-4">
        {/* Centered Avatar with Camera Edit Badge */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="relative">
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-28 h-28 rounded-full object-cover object-top ring-4 ring-white dark:ring-slate-800 shadow-md"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Ubah foto profil"
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#0d62d6] hover:bg-[#0a52b8] text-white ring-2 ring-white dark:ring-slate-900 flex items-center justify-center shadow cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          <h2 className="mt-3 text-lg font-extrabold text-[#0f2547] dark:text-white">
            {profile.name}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {profile.role}
          </p>
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-3 bg-[#f4f8ff] dark:bg-slate-800/70 p-4 rounded-2xl border border-blue-100 dark:border-slate-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-[#0f2547] dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Jabatan / Mapel
                </label>
                <input
                  type="text"
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-[#0f2547] dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  NIP
                </label>
                <input
                  type="text"
                  value={draft.nip}
                  onChange={(e) => setDraft({ ...draft, nip: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  TTL
                </label>
                <input
                  type="text"
                  value={draft.birthInfo}
                  onChange={(e) => setDraft({ ...draft, birthInfo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={draft.gender}
                  onChange={(e) => setDraft({ ...draft, gender: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Pangkat/Gol
                </label>
                <input
                  type="text"
                  value={draft.rank}
                  onChange={(e) => setDraft({ ...draft, rank: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  No. HP
                </label>
                <input
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-[#0f2547] dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-[#0f2547] dark:text-white"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(profile);
                  setIsEditing(false);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Batal</span>
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Simpan</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Biodata Card matching Screen 2 */}
            <div className="rounded-2xl bg-[#f3f7fe] dark:bg-slate-800/80 border border-blue-100/80 dark:border-slate-700 p-4 space-y-2.5 text-xs sm:text-sm">
              {[
                { label: 'NIP', value: profile.nip, mono: true },
                { label: 'TTL', value: profile.birthInfo },
                { label: 'Jenis Kelamin', value: profile.gender },
                { label: 'Pangkat/Gol', value: profile.rank },
                { label: 'Unit Kerja', value: profile.unitKerja },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-12 gap-2 items-baseline">
                  <span className="col-span-4 text-slate-500 dark:text-slate-400 font-medium">
                    {row.label}
                  </span>
                  <span
                    className={`col-span-8 text-[#0f2547] dark:text-slate-100 font-semibold ${
                      row.mono ? 'font-mono-tabular' : ''
                    }`}
                  >
                    : {row.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Informasi Tambahan Card matching Screen 2 */}
            <div className="rounded-2xl bg-[#f3f7fe] dark:bg-slate-800/80 border border-blue-100/80 dark:border-slate-700 p-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center gap-2 text-[#0d62d6] dark:text-sky-400 font-bold pb-1">
                <Info className="w-4 h-4 shrink-0" />
                <span>Informasi Tambahan</span>
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-4 text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#0d62d6] dark:text-sky-400 shrink-0" />
                  <span>No. HP</span>
                </span>
                <span className="col-span-8 font-mono-tabular font-semibold text-[#0f2547] dark:text-slate-100">
                  : {profile.phone}
                </span>
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-4 text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#0d62d6] dark:text-sky-400 shrink-0" />
                  <span>Email</span>
                </span>
                <span className="col-span-8 font-semibold text-[#0f2547] dark:text-slate-100 truncate">
                  : {profile.email}
                </span>
              </div>
            </div>

            {/* Ubah Profil Button */}
            <button
              type="button"
              onClick={() => {
                setDraft(profile);
                setIsEditing(true);
              }}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#1768e0] to-[#0b4eb8] hover:brightness-105 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Ubah Profil</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
