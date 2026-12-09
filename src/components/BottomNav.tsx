import React from 'react';
import { BarChart2, CalendarClock, Home, User } from 'lucide-react';
import { MainTabId, ScreenId } from '../types/attendance';

interface BottomNavProps {
  currentScreen: ScreenId;
  onSelectTab: (tab: MainTabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onSelectTab }) => {
  const items: Array<{ id: MainTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'riwayat', label: 'Riwayat', icon: CalendarClock },
    { id: 'laporan', label: 'Laporan', icon: BarChart2 },
    { id: 'profil', label: 'Profil', icon: User },
  ];

  return (
    <nav
      aria-label="Navigasi utama bawah"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,64,148,0.08)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-4 h-16 px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#0d62d6] dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-[#0f2547] dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
