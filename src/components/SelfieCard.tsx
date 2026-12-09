import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, Trash2, Upload, X } from 'lucide-react';

interface SelfieCardProps {
  selfieUrl: string;
  hasCapturedSessionSelfie: boolean;
  onUpdateSelfie: (dataUrl: string) => void;
  onClearSelfie: () => void;
}

export const SelfieCard: React.FC<SelfieCardProps> = ({
  selfieUrl,
  hasCapturedSessionSelfie,
  onUpdateSelfie,
  onClearSelfie,
}) => {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (!cameraOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setCameraReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Kamera langsung tidak tersedia di browser ini. Gunakan tombol Unggah / Kamera HP di bawah.'
      );
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current
            .play()
            .then(() => setCameraReady(true))
            .catch(() => setCameraReady(true));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            'Izin kamera belum diberikan atau kamera sedang digunakan. Gunakan tombol Unggah / Kamera HP di bawah.'
          );
        }
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [cameraOpen]);

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror horizontally for natural front-camera selfie
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    onUpdateSelfie(dataUrl);
    setCameraOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSelfie(reader.result);
        setCameraOpen(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 shadow-[0_4px_18px_rgba(15,64,148,0.07)] border border-blue-100/70 dark:border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#eef4ff] dark:bg-slate-800 text-[#0d62d6] dark:text-sky-400 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#0f2547] dark:text-white leading-tight truncate">
                Foto Selfi Kehadiran
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Kamera depan / unggah foto
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {selfieUrl && (
              <button
                type="button"
                onClick={onClearSelfie}
                aria-label="Hapus foto selfi"
                title="Hapus foto selfi"
                className="min-h-[32px] px-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="min-h-[32px] px-2.5 rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Ambil</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCameraOpen(true)}
          aria-label="Buka kamera untuk mengambil foto selfi kehadiran"
          className="relative h-44 sm:h-48 w-full rounded-xl overflow-hidden border border-dashed border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 group cursor-pointer text-left"
        >
          {selfieUrl ? (
            <>
              <img
                src={selfieUrl}
                alt="Foto selfi kehadiran"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{hasCapturedSessionSelfie ? 'Foto berhasil diambil' : 'Foto tersimpan'}</span>
                </span>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center px-4 text-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-[#eef4ff] dark:bg-slate-700 text-[#0d62d6] dark:text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#0f2547] dark:text-white">
                  Belum ada foto selfi
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Ketuk untuk ambil foto dari kamera atau unggah
                </p>
              </div>
            </div>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="min-h-[34px] px-2.5 rounded-xl bg-[#eef4ff] dark:bg-slate-800 hover:bg-blue-100 text-[#0d62d6] dark:text-sky-400 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>Kamera Live</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[34px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#0f2547] dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Unggah Foto</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Live Camera Selfie Modal */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="selfie-camera-title"
        >
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="selfie-camera-title" className="text-base font-bold text-[#0f2547] dark:text-white">
                Ambil Foto Selfi Kehadiran
              </h3>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                aria-label="Tutup kamera"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
              {!cameraError ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover -scale-x-100"
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white bg-slate-900/80">
                      <RefreshCw className="w-6 h-6 animate-spin text-sky-400" />
                      <span className="text-xs font-medium">Menyiapkan kamera depan...</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-5 text-center space-y-2">
                  <Camera className="w-8 h-8 text-amber-400 mx-auto" />
                  <p className="text-xs text-slate-200 leading-relaxed">{cameraError}</p>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 min-h-[46px] rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0f2547] dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Kamera HP / Galeri</span>
              </button>
              <button
                type="button"
                disabled={!cameraReady || Boolean(cameraError)}
                onClick={handleCaptureSnapshot}
                className="flex-1 min-h-[46px] rounded-xl bg-[#0d62d6] hover:bg-[#0a52b8] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>Jepret Foto</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
