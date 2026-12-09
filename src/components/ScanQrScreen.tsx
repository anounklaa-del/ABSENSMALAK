import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, QrCode, X } from 'lucide-react';
import { SubPageHeader } from './SubPageHeader';

interface ScanQrScreenProps {
  hasCheckedInToday: boolean;
  onBack: () => void;
  onCompleteScan: (mode: 'masuk' | 'pulang') => void;
}

export const ScanQrScreen: React.FC<ScanQrScreenProps> = ({
  hasCheckedInToday,
  onBack,
  onCompleteScan,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [useCamera, setUseCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!useCamera) return;
    let activeStream: MediaStream | null = null;
    let cancelled = false;

    const start = async () => {
      setCameraError(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Perangkat tidak mendukung akses kamera.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) {
          setCameraError('Kamera tidak tersedia. Gunakan verifikasi QR langsung di bawah.');
        }
      }
    };

    start();
    return () => {
      cancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [useCamera]);

  const targetMode: 'masuk' | 'pulang' = hasCheckedInToday ? 'pulang' : 'masuk';

  const handleVerify = () => {
    setVerified(true);
    window.setTimeout(() => {
      onCompleteScan(targetMode);
      onBack();
    }, 800);
  };

  return (
    <div className="relative min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 sm:rounded-3xl overflow-hidden border border-blue-100/70 dark:border-slate-800 shadow-[0_4px_20px_rgba(15,64,148,0.06)] flex flex-col justify-between">
      <div>
        <SubPageHeader title="Scan QR Code" onBack={onBack} />

        <div className="p-5 sm:p-6 flex flex-col items-center text-center space-y-5">
          {/* QR Viewfinder Visual matching Screen 5 */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-3xl bg-[#f4f8ff] dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex items-center justify-center overflow-hidden shadow-inner">
            {useCamera && !cameraError ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="relative flex items-center justify-center p-6">
                <QrCode className="w-40 h-40 text-[#0f2547] dark:text-slate-100 stroke-[1.6]" />
                {/* Blue Corner Scanner Brackets */}
                <span className="absolute inset-2 border-2 border-transparent">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#1a73e8] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#1a73e8] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#1a73e8] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#1a73e8] rounded-br-xl" />
                </span>
                {/* Blue Horizontal Scan Line */}
                <span className="absolute inset-x-4 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent shadow-[0_0_8px_#38bdf8]" />
              </div>
            )}

            {verified && (
              <div className="absolute inset-0 bg-emerald-600/90 flex flex-col items-center justify-center text-white p-4">
                <CheckCircle2 className="w-14 h-14 mb-2" />
                <p className="text-sm font-bold">QR Pos Sekolah Terverifikasi!</p>
              </div>
            )}
          </div>

          {cameraError && (
            <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-3 py-2 rounded-xl">
              {cameraError}
            </p>
          )}

          {/* Prompt Card */}
          <div className="w-full max-w-sm rounded-2xl bg-[#f8fbff] dark:bg-slate-800/80 border border-blue-100/80 dark:border-slate-700 p-4 space-y-3 shadow-xs">
            <p className="text-sm sm:text-base font-bold text-[#0f2547] dark:text-white leading-snug">
              Arahkan kamera ke QR Code Absensi
            </p>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setUseCamera((v) => !v)}
                className="flex-1 min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs font-bold text-[#0f2547] dark:text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>{useCamera ? 'Matikan Kamera' : 'Buka Kamera'}</span>
              </button>
              <button
                type="button"
                onClick={handleVerify}
                disabled={verified}
                className="flex-1 min-h-[42px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <QrCode className="w-4 h-4" />
                <span>Catat {targetMode === 'masuk' ? 'Masuk' : 'Pulang'}</span>
              </button>
            </div>
          </div>

          {/* Cancel Button matching Screen 5 */}
          <button
            type="button"
            onClick={onBack}
            className="w-full max-w-sm min-h-[46px] rounded-xl bg-[#d6e4fa] dark:bg-slate-800 hover:bg-[#c3d7f7] dark:hover:bg-slate-700 text-[#0f3b85] dark:text-sky-300 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
            <span>Batal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
