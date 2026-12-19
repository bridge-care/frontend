import { useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Mic,
  MicOff,
  User,
  Video,
  VideoOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ConsultationVideoStageProps {
  isDoctor: boolean;
  isSessionActive: boolean;
  isSessionEnded: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isAudioMuted: boolean;
  isVideoDisabled: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onOpenPrescriptionForm?: () => void;
  onOpenSummary?: () => void;
  onLeaveRoom: () => void;
}

export function ConsultationVideoStage({
  isDoctor,
  isSessionActive,
  isSessionEnded,
  localStream,
  remoteStream,
  isAudioMuted,
  isVideoDisabled,
  onToggleAudio,
  onToggleVideo,
  onOpenPrescriptionForm,
  onOpenSummary,
  onLeaveRoom,
}: ConsultationVideoStageProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  return (
    <div className="flex-1 bg-slate-950 flex flex-col relative justify-center items-center min-h-[320px]">
      {!isSessionActive && !isSessionEnded && (
        <div className="text-center p-8 max-w-md space-y-4 text-white">
          <div className="w-16 h-16 rounded-full bg-primary-600/30 text-primary-400 mx-auto flex items-center justify-center animate-pulse">
            <Clock className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold">Ruang Tunggu Telekonsultasi</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isDoctor
              ? 'Menunggu kehadiran pasien di ruang konsultasi. Sesi aktif saat kedua peserta terhubung.'
              : 'Menunggu dokter pengampu bergabung ke ruangan video. Hitung mundur 30 menit dimulai saat kedua peserta tersambung.'}
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 text-[11px] text-slate-300 border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-warning-400 animate-ping" />
            SLA Kehadiran: Maks. 10 Menit
          </div>
        </div>
      )}

      {isSessionActive && (
        <div className="w-full h-full relative flex items-center justify-center">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center text-slate-400 space-y-2">
              <User className="w-16 h-16 mx-auto opacity-40 animate-pulse" />
              <p className="text-xs">Tersambung. Menunggu aliran video lawan bicara...</p>
            </div>
          )}

          <div className="absolute top-4 right-4 w-44 h-32 bg-slate-900 border border-slate-700 rounded-control overflow-hidden shadow-lg">
            {localStream && !isVideoDisabled ? (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover transform scale-x-[-1]"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                Kamera Mati
              </div>
            )}
          </div>

          <div className="absolute bottom-5 inset-x-0 flex justify-center items-center gap-3">
            <button
              type="button"
              aria-label={isAudioMuted ? 'Nyalakan mikrofon' : 'Bisukan mikrofon'}
              onClick={onToggleAudio}
              className={`p-3 rounded-full transition-colors ${
                isAudioMuted
                  ? 'bg-danger-600 text-white'
                  : 'bg-slate-800/80 text-white hover:bg-slate-700'
              }`}
            >
              {isAudioMuted ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              aria-label={isVideoDisabled ? 'Nyalakan kamera' : 'Matikan kamera'}
              onClick={onToggleVideo}
              className={`p-3 rounded-full transition-colors ${
                isVideoDisabled
                  ? 'bg-danger-600 text-white'
                  : 'bg-slate-800/80 text-white hover:bg-slate-700'
              }`}
            >
              {isVideoDisabled ? (
                <VideoOff className="w-5 h-5" />
              ) : (
                <Video className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      )}

      {isSessionEnded && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-6 z-30">
          <div className="bg-surface-card border border-surface-border rounded-card p-6 max-w-md w-full text-center space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-full bg-success-100 text-success-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-text-main">
              Sesi Telekonsultasi Berakhir
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Sesi telah ditutup resmi (kode penutupan 1000). Lanjutkan ke ringkasan medis
              atau pengisian resep elektronik.
            </p>

            <div className="pt-3 flex flex-wrap gap-2 justify-center">
              {isDoctor && onOpenPrescriptionForm && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={onOpenPrescriptionForm}
                  leftIcon={<FileText className="w-4 h-4" />}
                >
                  Isi Resume & Resep Obat
                </Button>
              )}
              {onOpenSummary && (
                <Button variant="outline" size="sm" onClick={onOpenSummary}>
                  Lihat Ringkasan Konsultasi
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={onLeaveRoom}>
                Kembali ke Jadwal
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
