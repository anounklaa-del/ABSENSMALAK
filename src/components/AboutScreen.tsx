import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { SCHOOL_BANNER_IMAGE } from '../data/initialData';
import { TeacherProfile } from '../types/attendance';
import { SchoolCrest } from './SchoolCrest';
import { SubPageHeader } from './SubPageHeader';

interface AboutScreenProps {
  profile: TeacherProfile;
  onBack: () => void;
  onSupportClick: () => void;
}

export const AboutScreen: React.FC<AboutScreenProps> = ({
  profile,
  onBack,
  onSupportClick,
}) => {
  const [liked, setLiked] = useState(false);

  const handleLike = () => {
    setLiked(true);
    onSupportClick();
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col justify-between">
      <div>
        <SubPageHeader title="Tentang Aplikasi" onBack={onBack} />

        <div className="px-6 pt-6 pb-4 flex flex-col items-center text-center space-y-4">
          <SchoolCrest className="w-24 h-24 drop-shadow-md" />

          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0f2547] dark:text-white">
              {profile.schoolName}
            </h2>
            <p className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5">
              {profile.schoolMotto}
            </p>
          </div>

          <div className="w-full max-w-sm rounded-2xl bg-[#eef4fe] dark:bg-slate-800 border border-blue-100 dark:border-slate-700 px-4 py-3.5 space-y-1">
            <p className="text-sm font-bold text-[#0f2547] dark:text-white">
              Sistem Absensi Pegawai
            </p>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Versi 1.0.0
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              © 2025 {profile.schoolName}
            </p>
          </div>

          <p className="max-w-xs text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Aplikasi ini digunakan untuk mendukung kedisiplinan dan pengelolaan kehadiran pegawai secara digital, real-time dan akurat.
          </p>

          <button
            type="button"
            onClick={handleLike}
            className={`min-h-[42px] px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
              liked
                ? 'bg-rose-600 text-white'
                : 'bg-[#1a73e8] hover:bg-[#135ec4] text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-white' : 'fill-white/90'}`} />
            <span>{liked ? 'Terima Kasih!' : 'Dukung Kami'}</span>
          </button>
        </div>
      </div>

      {/* Bottom School Banner Fade matching Screen 8 */}
      <div className="relative h-24 w-full overflow-hidden mt-2" aria-hidden="true">
        <img
          src={SCHOOL_BANNER_IMAGE}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white dark:from-slate-900 via-white/30 dark:via-slate-900/30 to-transparent" />
      </div>
    </div>
  );
};
