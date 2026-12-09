import React from 'react';
import { Bell, Check, CheckCircle2, Info, Megaphone } from 'lucide-react';
import { NotificationItem } from '../types/attendance';
import { SubPageHeader } from './SubPageHeader';

interface NotificationsScreenProps {
  notifications: NotificationItem[];
  onBack: () => void;
  onMarkAllRead: () => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  notifications,
  onBack,
  onMarkAllRead,
}) => {
  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#f7faff] dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col justify-between">
      <div>
        <SubPageHeader
          title="Notifikasi"
          onBack={onBack}
          rightIcon={<Bell className="w-5 h-5" />}
          onRightClick={onMarkAllRead}
          rightLabel="Tandai semua dibaca"
        />

        <div className="p-4 sm:p-5 space-y-2.5">
          {notifications.map((item) => {
            const Icon =
              item.type === 'success'
                ? CheckCircle2
                : item.type === 'info'
                  ? Info
                  : Megaphone;
            const iconStyle =
              item.type === 'success'
                ? 'bg-[#22c55e] text-white'
                : item.type === 'info'
                  ? 'bg-[#1a73e8] text-white'
                  : 'bg-[#f59e0b] text-white';

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3.5 border shadow-[0_3px_12px_rgba(15,64,148,0.04)] flex items-start justify-between gap-3 transition-colors ${
                  item.read
                    ? 'bg-white dark:bg-slate-800/85 border-blue-100/60 dark:border-slate-700'
                    : 'bg-[#eff6ff] dark:bg-slate-800 border-blue-200 dark:border-sky-800'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${iconStyle}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0f2547] dark:text-white leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs font-bold font-mono-tabular text-slate-600 dark:text-slate-300">
                    {item.time}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">
                    {item.dateLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Mark All Read Button matching Screen 7 */}
      <div className="p-4 sm:p-5">
        <button
          type="button"
          onClick={onMarkAllRead}
          className="w-full min-h-[46px] rounded-xl bg-[#dce9fc] dark:bg-slate-800 hover:bg-[#c8dcfa] dark:hover:bg-slate-700 text-[#0f3b85] dark:text-sky-300 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>Tandai Semua Dibaca</span>
        </button>
      </div>
    </div>
  );
};
