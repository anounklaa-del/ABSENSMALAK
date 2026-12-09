import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface SubPageHeaderProps {
  title: string;
  onBack: () => void;
  rightIcon?: React.ReactNode;
  onRightClick?: () => void;
  rightLabel?: string;
}

export const SubPageHeader: React.FC<SubPageHeaderProps> = ({
  title,
  onBack,
  rightIcon,
  onRightClick,
  rightLabel,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#0f2547] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base sm:text-lg font-bold text-[#0f2547] dark:text-white truncate">
          {title}
        </h1>
      </div>

      {rightIcon && (
        <button
          type="button"
          onClick={onRightClick}
          aria-label={rightLabel || 'Aksi'}
          className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#0d62d6] dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          {rightIcon}
        </button>
      )}
    </header>
  );
};
