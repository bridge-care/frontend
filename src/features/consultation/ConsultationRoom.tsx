import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { useConsultationSocket } from './useConsultationSocket';
import { useWebRTC } from './useWebRTC';
import type { ChatMessage, WebRTCSignalData, ConsultationDetail } from './types';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Send,
  Paperclip,
  AlertTriangle,
  Clock,
  User,
  Download,
  FileText,
  CheckCircle2,
  Stethoscope,
} from 'lucide-react';

interface ConsultationRoomProps {
  consultationId: string;
  onLeaveRoom: () => void;
  onOpenPrescriptionForm?: () => void;
}

export function ConsultationRoom({
  consultationId,
  onLeaveRoom,
  onOpenPrescriptionForm,
}: ConsultationRoomProps) {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isSessionEnded, setIsSessionEnded] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(1800);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const { data: consultation } = useQuery<ConsultationDetail>({
    queryKey: ['consultation', consultationId],
    queryFn: async () => {
      const res = await apiClient.get(`/api/v1/consultations/${consultationId}`);
      return res.data.data;
    },
  });

  const { data: initialMessages = [] } = useQuery<ChatMessage[]>({
    queryKey: ['consultationMessages', consultationId],
    queryFn: async () => {
      const res = await apiClient.get(`/api/v1/consultations/${consultationId}/messages`);
      return res.data.data || [];
    },
  });

  useEffect(() => {
    if (initialMessages.length > 0) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  useEffect(() => {
    if (consultation) {
      if (consultation.status === 'ACTIVE') {
        setIsSessionActive(true);
        if (consultation.actualStartedAt) {
          const started = new Date(consultation.actualStartedAt).getTime();
          const now = Date.now();
          const elapsed = Math.floor((now - started) / 1000);
          const remain = Math.max(0, 1800 - elapsed);
          setRemainingSeconds(remain);
          if (remain <= 60 && remain > 0) {
            setShowWarning(true);
            setWarningMessage('Sesi telekonsultasi akan berakhir dalam 60 detik.');
          }
        }
      } else if (
        consultation.status === 'CONSULTATION_ENDED' ||
        consultation.status === 'SUMMARY_FILED'
      ) {
        setIsSessionEnded(true);
      }
    }
  }, [consultation]);

  useEffect(() => {
    if (!isSessionActive || isSessionEnded) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsSessionEnded(true);
          return 0;
        }
        if (prev === 61) {
          setShowWarning(true);
          setWarningMessage('Sesi telekonsultasi akan berakhir dalam 60 detik.');
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isSessionActive, isSessionEnded]);

  const handleMessageReceived = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSessionEngaged = (data: { started_at: string; max_duration_seconds: number }) => {
    setIsSessionActive(true);
    setRemainingSeconds(data.max_duration_seconds || 1800);
    webrtc.initiateOffer();
  };

  const handleSessionWarning = (data: { remaining_seconds: number; message: string }) => {
    setShowWarning(true);
    setWarningMessage(data.message || 'Sesi telekonsultasi akan berakhir dalam 60 detik.');
    if (data.remaining_seconds) {
      setRemainingSeconds(data.remaining_seconds);
    }
  };

  const handleSessionTerminated = () => {
    setIsSessionActive(false);
    setIsSessionEnded(true);
  };

  const socket = useConsultationSocket({
    consultationId,
    onMessageReceived: handleMessageReceived,
    onSignalReceived: (sig: WebRTCSignalData) => webrtc.handleRemoteSignal(sig),
    onSessionEngaged: handleSessionEngaged,
    onSessionWarning: handleSessionWarning,
    onSessionTerminated: handleSessionTerminated,
  });

  const webrtc = useWebRTC({
    consultationId,
    sendSignal: (signal: WebRTCSignalData) => {
      socket.sendEvent('WEBRTC_SIGNAL', signal);
    },
    enabled: isSessionActive,
  });

  useEffect(() => {
    if (localVideoRef.current && webrtc.localStream) {
      localVideoRef.current.srcObject = webrtc.localStream;
    }
  }, [webrtc.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && webrtc.remoteStream) {
      remoteVideoRef.current.srcObject = webrtc.remoteStream;
    }
  }, [webrtc.remoteStream]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    socket.sendEvent('SEND_MESSAGE', {
      content: inputText.trim(),
      message_type: 'TEXT',
    });
    setInputText('');
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiClient.post('/api/v1/storage/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const fileUrl = res.data?.data?.url;
      const isImg = file.type.startsWith('image/');
      socket.sendEvent('SEND_MESSAGE', {
        content: file.name,
        message_type: isImg ? 'IMAGE' : 'DOCUMENT',
        file_url: fileUrl,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isDoctor = user?.role === 'DOCTOR';

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col bg-surface-bg text-text-main rounded-card overflow-hidden border border-surface-border shadow-xs">
      {showWarning && !isSessionEnded && (
        <div className="bg-amber-500 text-white px-4 py-2 flex items-center justify-between text-xs font-semibold animate-pulse">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{warningMessage}</span>
          </div>
          <span className="font-mono">{formatTimer(remainingSeconds)}</span>
        </div>
      )}

      <header className="h-14 bg-surface-card border-b border-surface-border px-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
            <Stethoscope className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Ruang Telekonsultasi Medis
            </h2>
            <p className="text-[11px] text-text-muted font-mono">
              ID: {consultation?.consultationCode || consultationId.substring(0, 8)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isSessionActive && (
            <div className="flex items-center gap-2 px-3 py-1 bg-surface-bg border border-surface-border rounded-full text-xs font-mono font-bold">
              <Clock className="w-3.5 h-3.5 text-primary-700" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
          )}

          <Button
            size="sm"
            variant="destructive"
            onClick={onLeaveRoom}
            leftIcon={<PhoneOff className="w-3.5 h-3.5" />}
          >
            Tinggalkan Ruang
          </Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 bg-slate-950 flex flex-col relative justify-center items-center">
          {!isSessionActive && !isSessionEnded && (
            <div className="text-center p-8 max-w-md space-y-4 text-white">
              <div className="w-16 h-16 rounded-full bg-primary-600/30 text-primary-400 mx-auto flex items-center justify-center animate-pulse">
                <Clock className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold">Ruang Tunggu Telekonsultasi</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isDoctor
                  ? 'Pasien sedang menanti kehadiran Anda di ruangan. Klik bergabung untuk memulai sesi.'
                  : 'Menunggu dokter pengampu bergabung ke ruangan video. Durasi 30 menit Anda baru akan mulai dihitung saat kedua pihak terhubung.'}
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 text-[11px] text-slate-400 border border-slate-700">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                SLA Kehadiran: Maks. 10 Menit
              </div>
            </div>
          )}

          {isSessionActive && (
            <div className="w-full h-full relative flex items-center justify-center">
              {webrtc.remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-slate-400 space-y-2">
                  <User className="w-16 h-16 mx-auto opacity-40 animate-pulse" />
                  <p className="text-xs">
                    Tersambung. Menunggu aliran video dokter/pasien...
                  </p>
                </div>
              )}

              <div className="absolute top-4 right-4 w-44 h-32 bg-slate-900 border border-slate-700 rounded-control overflow-hidden shadow-lg">
                {webrtc.localStream && !webrtc.isVideoDisabled ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform scale-x-[-1]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                    Kamera Mati
                  </div>
                )}
              </div>

              <div className="absolute bottom-5 inset-x-0 flex justify-center items-center gap-3">
                <button
                  onClick={webrtc.toggleAudio}
                  className={`p-3 rounded-full transition-colors ${
                    webrtc.isAudioMuted
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-800/80 text-white hover:bg-slate-700'
                  }`}
                >
                  {webrtc.isAudioMuted ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
                <button
                  onClick={webrtc.toggleVideo}
                  className={`p-3 rounded-full transition-colors ${
                    webrtc.isVideoDisabled
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-800/80 text-white hover:bg-slate-700'
                  }`}
                >
                  {webrtc.isVideoDisabled ? (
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
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-text-main">
                  Sesi Telekonsultasi Berakhir
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Batas durasi 30 menit telah tercapai dan koneksi resmi ditutup (RFC 6455
                  Kode 1000). Terima kasih atas partisipasi Anda.
                </p>

                <div className="pt-3 flex gap-2 justify-center">
                  {isDoctor && onOpenPrescriptionForm ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={onOpenPrescriptionForm}
                      leftIcon={<FileText className="w-4 h-4" />}
                    >
                      Isi Resume & Resep Obat
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={onLeaveRoom}>
                      Kembali ke Beranda
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-80 md:w-96 border-l border-surface-border bg-surface-card flex flex-col">
          <div className="p-3 border-b border-surface-border bg-surface-bg text-xs font-semibold text-text-muted">
            Percakapan Klinis & Dokumen
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="text-center py-12 text-text-muted text-xs">
                Belum ada pesan. Mulai obrolan dengan dokter atau pasien Anda.
              </div>
            ) : (
              messages.map((m) => {
                const isMine = m.senderId === user?.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      isMine ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-control p-3 text-xs shadow-2xs ${
                        isMine
                          ? 'bg-primary-600 text-white rounded-br-none'
                          : 'bg-surface-bg border border-surface-border text-text-main rounded-bl-none'
                      }`}
                    >
                      {m.messageType === 'IMAGE' && m.fileUrl && (
                        <div className="mb-2 rounded overflow-hidden border border-black/10">
                          <img
                            src={m.fileUrl}
                            alt={m.content}
                            className="max-h-48 w-full object-cover"
                          />
                        </div>
                      )}
                      {m.messageType === 'DOCUMENT' && m.fileUrl && (
                        <a
                          href={m.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 p-2 bg-black/10 rounded mb-1 text-[11px] underline"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{m.content}</span>
                        </a>
                      )}
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                    <span className="text-[10px] text-text-muted mt-1 px-1">
                      {new Date(m.sentAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={chatBottomRef} />
          </div>

          <div className="p-3 border-t border-surface-border bg-surface-card space-y-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                isLoading={isUploading}
                leftIcon={<Paperclip className="w-4 h-4 text-text-muted" />}
              />
              <input
                type="text"
                placeholder="Tulis pesan klinis..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 bg-surface-bg border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main focus:outline-hidden focus:border-primary-500"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={handleSendMessage}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
