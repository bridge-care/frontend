import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, PhoneOff, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import {
  endConsultationEarly,
  getConsultationById,
  listConsultationMessages,
} from './api';
import { ConsultationChatPanel } from './components/ConsultationChatPanel';
import { ConsultationVideoStage } from './components/ConsultationVideoStage';
import {
  SessionCountdownBadge,
  SessionWarningBanner,
} from './components/SessionCountdownBadge';
import type { ChatMessage, WebRTCSignalData } from './types';
import { useConsultationSocket } from './useConsultationSocket';
import { useMessageDelivery } from './useMessageDelivery';
import { useWebRTC } from './useWebRTC';

interface ConsultationRoomProps {
  consultationId: string;
  onLeaveRoom: () => void;
  onOpenPrescriptionForm?: () => void;
  onOpenSummary?: () => void;
}

export function ConsultationRoom(props: ConsultationRoomProps) {
  return <ConsultationRoomSession key={props.consultationId} {...props} />;
}

function ConsultationRoomSession({
  consultationId,
  onLeaveRoom,
  onOpenPrescriptionForm,
  onOpenSummary,
}: ConsultationRoomProps) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isDoctor = user?.role === 'DOCTOR';

  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [wsSessionActive, setWsSessionActive] = useState(false);
  const [wsSessionEnded, setWsSessionEnded] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(1800);

  const { data: consultation, error: detailError } = useQuery({
    queryKey: ['consultation', user?.id ?? null, consultationId],
    queryFn: () => getConsultationById(consultationId),
  });

  const { data: initialMessages = [] } = useQuery({
    queryKey: ['consultationMessages', user?.id ?? null, consultationId],
    queryFn: () => listConsultationMessages(consultationId),
  });

  const messages = useMemo(() => {
    const known = new Set(initialMessages.map((m) => m.id));
    return [...initialMessages, ...liveMessages.filter((m) => !known.has(m.id))];
  }, [initialMessages, liveMessages]);

  const isSessionEnded =
    wsSessionEnded ||
    consultation?.status === 'CONSULTATION_ENDED' ||
    consultation?.status === 'SUMMARY_FILED' ||
    consultation?.status === 'EXPIRED' ||
    remainingSeconds === 0;

  const isSessionActive =
    !isSessionEnded && (wsSessionActive || consultation?.status === 'ACTIVE');

  useEffect(() => {
    if (!isSessionActive || isSessionEnded) return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setWsSessionEnded(true);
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

  const delivery = useMessageDelivery(isSessionEnded, user?.id);

  function closeSession() {
    setWsSessionActive(false);
    setWsSessionEnded(true);
    void queryClient.invalidateQueries({
      queryKey: ['consultation', user?.id ?? null, consultationId],
    });
  }

  const socket = useConsultationSocket({
    consultationId,
    enabled: Boolean(consultation) && !isSessionEnded,
    onMessageReceived: (msg) => {
      setLiveMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      delivery.receive(msg);
    },
    onMessageFailed: (failure) => {
      if (delivery.fail(failure)) closeSession();
    },
    onSignalReceived: (sig) => {
      if (!isSessionActive) return;
      void webrtc.handleRemoteSignal(sig);
    },
    onSessionEngaged: (data) => {
      setWsSessionActive(true);
      setRemainingSeconds(data.max_duration_seconds || 1800);
      if (isDoctor) {
        void webrtc.initiateOffer();
      }
    },
    onSessionWarning: (data) => {
      setShowWarning(true);
      setWarningMessage(
        data.message || 'Sesi telekonsultasi akan berakhir dalam 60 detik.'
      );
      if (data.remaining_seconds) {
        setRemainingSeconds(data.remaining_seconds);
      }
    },
    onSessionTerminated: closeSession,
  });

  const webrtc = useWebRTC({
    consultationId,
    isOfferInitiator: isDoctor,
    sendSignal: (signal: WebRTCSignalData) => {
      if (!isSessionActive) return;
      socket.sendEvent('WEBRTC_SIGNAL', signal);
    },
    enabled: isSessionActive,
  });

  const endSessionMutation = useMutation({
    mutationFn: () => endConsultationEarly(consultationId),
    onSuccess: closeSession,
  });

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col bg-surface-bg text-text-main rounded-card overflow-hidden border border-surface-border shadow-xs">
      {showWarning && !isSessionEnded && (
        <SessionWarningBanner
          message={warningMessage}
          remainingSeconds={remainingSeconds}
        />
      )}

      {(detailError || socket.error || endSessionMutation.error) && (
        <div className="p-3 bg-surface-card border-b border-surface-border">
          <ErrorState
            title="Gangguan Koneksi Konsultasi"
            description={
              socket.error ||
              (endSessionMutation.error instanceof ApiError
                ? endSessionMutation.error.message
                : detailError instanceof ApiError
                  ? detailError.message
                  : 'Terjadi gangguan koneksi ruang telekonsultasi.')
            }
            requestId={
              endSessionMutation.error instanceof ApiError
                ? endSessionMutation.error.requestId
                : detailError instanceof ApiError
                  ? detailError.requestId
                  : undefined
            }
          />
        </div>
      )}

      <header className="h-14 bg-surface-card border-b border-surface-border px-4 sm:px-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center">
            <Stethoscope className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Ruang Telekonsultasi Medis
            </h2>
            <p className="text-[11px] text-text-muted font-mono">
              ID: {consultation?.consultation_code || consultationId.slice(0, 8)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {socket.isReconnecting && (
            <span className="text-xs text-warning-700 font-medium">
              Menyambung ulang ({socket.reconnectAttempt})...
            </span>
          )}
          {isSessionActive && (
            <SessionCountdownBadge remainingSeconds={remainingSeconds} />
          )}
          {isDoctor && isSessionActive && (
            <Button
              size="sm"
              variant="outline"
              isLoading={endSessionMutation.isPending}
              onClick={() => endSessionMutation.mutate()}
              leftIcon={<CheckSquare className="w-3.5 h-3.5" />}
            >
              Akhiri Konsultasi
            </Button>
          )}
          <Button
            size="sm"
            variant="danger"
            onClick={onLeaveRoom}
            leftIcon={<PhoneOff className="w-3.5 h-3.5" />}
          >
            Tinggalkan Ruang
          </Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <ConsultationVideoStage
          isDoctor={isDoctor}
          isSessionActive={isSessionActive}
          isSessionEnded={isSessionEnded}
          localStream={webrtc.localStream}
          remoteStream={webrtc.remoteStream}
          isAudioMuted={webrtc.isAudioMuted}
          isVideoDisabled={webrtc.isVideoDisabled}
          onToggleAudio={webrtc.toggleAudio}
          onToggleVideo={webrtc.toggleVideo}
          onOpenPrescriptionForm={onOpenPrescriptionForm}
          onOpenSummary={onOpenSummary}
          onLeaveRoom={onLeaveRoom}
        />

        <ConsultationChatPanel
          messages={messages}
          currentUserId={user?.id}
          isSessionEnded={isSessionEnded}
          isMessagePending={delivery.isMessagePending}
          inputText={delivery.inputText}
          onInputTextChange={delivery.setInputText}
          messageError={delivery.messageError}
          retryMessage={delivery.retryMessage}
          onSendMessage={(payload) => delivery.send(payload, socket.sendEvent)}
        />
      </div>
    </div>
  );
}
