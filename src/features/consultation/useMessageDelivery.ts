import { useLayoutEffect, useRef, useState } from 'react';
import type { OutgoingChatMessage } from './components/ConsultationChatPanel';
import type { ChatMessage } from './types';
import type { MessageFailure } from './useConsultationSocket';

interface Delivery {
  payload: OutgoingChatMessage;
  id: string;
}

type SendMessage = (
  event: 'SEND_MESSAGE',
  data: OutgoingChatMessage & { message_id: string }
) => boolean;

const CONFIRMATION_TIMEOUT_MS = 15_000;

function retrySlot(payload: OutgoingChatMessage) {
  return payload.message_type === 'TEXT' ? 'text' : 'attachment';
}

function matches(first: OutgoingChatMessage, second: OutgoingChatMessage) {
  return (
    first.content === second.content &&
    first.message_type === second.message_type &&
    first.file_url === second.file_url
  );
}

export function useMessageDelivery(isSessionEnded: boolean, currentUserId?: string) {
  const [inputText, setInputText] = useState('');
  const [isMessagePending, setIsMessagePending] = useState(false);
  const [retryMessage, setRetryMessage] = useState<OutgoingChatMessage | null>(null);
  const [error, setError] = useState<{
    id?: string;
    message: string;
    sessionEnded?: boolean;
  } | null>(null);
  const [wasSessionEnded, setWasSessionEnded] = useState(isSessionEnded);
  const pending = useRef<Delivery | null>(null);
  const retries = useRef<{ text: Delivery | null; attachment: Delivery | null }>({
    text: null,
    attachment: null,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closed = useRef(isSessionEnded);

  if (wasSessionEnded !== isSessionEnded) {
    setWasSessionEnded(isSessionEnded);
    if (isSessionEnded) {
      setInputText('');
      setIsMessagePending(false);
      setRetryMessage(null);
      if (!error?.sessionEnded) setError(null);
    }
  }

  useLayoutEffect(() => {
    closed.current = isSessionEnded;
    return () => {
      closed.current = true;
      clearTimeout(timer.current);
      pending.current = null;
      retries.current = { text: null, attachment: null };
    };
  }, [isSessionEnded]);

  function finishPending() {
    clearTimeout(timer.current);
    pending.current = null;
    setIsMessagePending(false);
  }

  function remember(retry: Delivery) {
    const slot = retrySlot(retry.payload);
    retries.current[slot] = retry;
    if (slot === 'attachment') setRetryMessage(retry.payload);
  }

  function send(payload: OutgoingChatMessage, transmit: SendMessage) {
    if (closed.current || pending.current) return;
    const slot = retrySlot(payload);
    const previous = retries.current[slot];
    const isRetry = previous !== null && matches(previous.payload, payload);
    if (previous && !isRetry && slot === 'attachment') return;
    const id = isRetry ? previous.id : crypto.randomUUID();
    const delivery = { id, payload };
    if (!isRetry) retries.current[slot] = null;

    if (!transmit('SEND_MESSAGE', { ...payload, message_id: id })) {
      remember(delivery);
      setError({
        id,
        message: 'Pesan tidak dapat dikirim. Periksa koneksi dan coba lagi.',
      });
      return;
    }
    pending.current = delivery;
    setIsMessagePending(true);
    setError(null);
    timer.current = setTimeout(() => {
      finishPending();
      remember(delivery);
      setError({
        id,
        message:
          'Belum ada konfirmasi dari server. Kirim ulang untuk memastikan pesan tersampaikan.',
      });
    }, CONFIRMATION_TIMEOUT_MS);
  }

  function receive(message: ChatMessage) {
    if (!currentUserId || message.sender_id !== currentUserId) return;
    const active = pending.current;
    const confirmed = active?.id === message.id ? active : null;
    const delivery =
      confirmed ??
      Object.values(retries.current).find((retry) => retry?.id === message.id);
    if (!delivery) return;
    if (confirmed) finishPending();

    const slot = retrySlot(delivery.payload);
    retries.current[slot] = null;
    if (slot === 'attachment') setRetryMessage(null);
    if (
      slot === 'text' &&
      (!active || confirmed || active.payload.message_type !== 'TEXT')
    ) {
      setInputText((draft) => (draft.trim() === delivery.payload.content ? '' : draft));
    }
    setError((current) => (current?.id === message.id ? null : current));
  }

  function fail({ message_id, code, message }: MessageFailure): boolean {
    if (code === 'SESSION_ENDED') {
      closed.current = true;
      finishPending();
      setError({ message, sessionEnded: true });
      return true;
    }
    const active = pending.current;
    let delivery = active && (!message_id || active.id === message_id) ? active : null;
    if (!delivery) {
      if (code !== 'MESSAGE_REJECTED' || !message_id) return false;
      delivery =
        Object.values(retries.current).find((retry) => retry?.id === message_id) ?? null;
      if (!delivery) return false;
    }
    if (delivery === active) finishPending();
    if (code === 'RETRY_LATER') {
      remember(delivery);
    } else {
      const slot = retrySlot(delivery.payload);
      retries.current[slot] = null;
      if (slot === 'attachment') setRetryMessage(null);
    }
    setError({ id: delivery.id, message });
    return false;
  }

  return {
    inputText,
    setInputText,
    isMessagePending,
    retryMessage,
    messageError: error?.message ?? '',
    send,
    receive,
    fail,
  };
}
