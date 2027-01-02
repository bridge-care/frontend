import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, Paperclip, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { uploadMedicalDocument } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import { openAuthorizedDocument, useAuthorizedFileUrl } from '@/lib/authorizedFile';
import { isSafeUploadPath } from '@/lib/safeUrl';
import type { ChatMessage } from '../types';

const ALLOWED_CHAT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/jpg',
];
const ALLOWED_CHAT_EXTENSIONS = /\.(pdf|jpe?g|png)$/i;
const MAX_CHAT_FILE_BYTES = 5 * 1024 * 1024;

function AuthorizedChatImage({ fileUrl, alt }: { fileUrl: string; alt: string }) {
  const { objectUrl, error } = useAuthorizedFileUrl(fileUrl);
  if (error || !objectUrl) {
    return (
      <div className="mb-2 rounded border border-black/10 p-2 text-[11px] opacity-80">
        {error || 'Memuat gambar...'}
      </div>
    );
  }
  return (
    <div className="mb-2 rounded overflow-hidden border border-black/10">
      <img src={objectUrl} alt={alt} className="max-h-48 w-full object-cover" />
    </div>
  );
}

export interface OutgoingChatMessage {
  content: string;
  message_type: 'TEXT' | 'IMAGE' | 'DOCUMENT';
  file_url?: string;
}

interface ConsultationChatPanelProps {
  messages: ChatMessage[];
  currentUserId?: string;
  isSessionEnded: boolean;
  isMessagePending?: boolean;
  inputText: string;
  onInputTextChange: (value: string) => void;
  messageError: string;
  retryMessage?: OutgoingChatMessage | null;
  onSendMessage: (payload: OutgoingChatMessage) => void;
}

export function ConsultationChatPanel({
  messages,
  currentUserId,
  isSessionEnded,
  isMessagePending = false,
  inputText,
  onInputTextChange,
  messageError,
  retryMessage,
  onSendMessage,
}: ConsultationChatPanelProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const canDeliverUpload = useRef(false);
  const isChatLocked = isSessionEnded || isMessagePending;
  const retryAttachment =
    retryMessage?.message_type === 'IMAGE' || retryMessage?.message_type === 'DOCUMENT'
      ? retryMessage
      : null;

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useLayoutEffect(() => {
    canDeliverUpload.current = !isSessionEnded;
    return () => {
      canDeliverUpload.current = false;
    };
  }, [isSessionEnded]);

  const handleSubmitText = (): void => {
    const trimmed = inputText.trim();
    if (!trimmed || isChatLocked || isUploading) return;
    onSendMessage({ content: trimmed, message_type: 'TEXT' });
  };

  const handleFileChange = async (
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file || isChatLocked || isUploading || retryAttachment) return;
    if (file.size > MAX_CHAT_FILE_BYTES) {
      setUploadError('Ukuran lampiran melebihi batas maksimal 5MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (
      !ALLOWED_CHAT_MIME_TYPES.includes(file.type) ||
      !ALLOWED_CHAT_EXTENSIONS.test(file.name)
    ) {
      setUploadError('Format lampiran harus PDF, JPG, atau PNG.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setIsUploading(true);
    setUploadError('');
    try {
      const uploaded = await uploadMedicalDocument(file);
      if (!canDeliverUpload.current) return;
      onSendMessage({
        content: file.name,
        message_type: file.type.startsWith('image/') ? 'IMAGE' : 'DOCUMENT',
        file_url: uploaded.url,
      });
    } catch (err) {
      if (!canDeliverUpload.current) return;
      setUploadError(
        err instanceof ApiError ? err.message : 'Gagal mengunggah lampiran konsultasi.'
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-surface-border bg-surface-card flex flex-col">
      <div className="p-3 border-b border-surface-border bg-surface-bg text-xs font-semibold text-text-muted">
        Percakapan Klinis & Dokumen
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center py-12 text-text-muted text-xs">
            Belum ada pesan. Mulai percakapan dengan dokter atau pasien Anda.
          </div>
        ) : (
          messages.map((m) => {
            const isMine = Boolean(currentUserId && m.sender_id === currentUserId);
            const fileUrl = m.payload?.file_url;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-control p-3 text-xs shadow-2xs ${
                    isMine
                      ? 'bg-primary-600 text-white rounded-br-none'
                      : 'bg-surface-bg border border-surface-border text-text-main rounded-bl-none'
                  }`}
                >
                  {m.message_type === 'IMAGE' && fileUrl && isSafeUploadPath(fileUrl) && (
                    <AuthorizedChatImage fileUrl={fileUrl} alt={m.content} />
                  )}
                  {m.message_type === 'DOCUMENT' &&
                    fileUrl &&
                    isSafeUploadPath(fileUrl) && (
                      <button
                        type="button"
                        onClick={() => {
                          void openAuthorizedDocument(fileUrl).catch(() => {
                            setUploadError('Gagal membuka lampiran konsultasi.');
                          });
                        }}
                        className="flex items-center gap-2 p-2 bg-black/10 rounded mb-1 text-[11px] underline text-left"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>{m.content}</span>
                      </button>
                    )}
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
                <span className="text-[10px] text-text-muted mt-1 px-1">
                  {new Date(m.sent_at).toLocaleTimeString('id-ID', {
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
        {messageError && (
          <p className="text-[11px] text-danger-600" role="alert">
            {messageError}
          </p>
        )}
        {!isSessionEnded && uploadError && (
          <p className="text-[11px] text-danger-600" role="alert">
            {uploadError}
          </p>
        )}
        {retryAttachment && !isSessionEnded && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isChatLocked || isUploading}
              onClick={() => onSendMessage(retryAttachment)}
            >
              Kirim ulang lampiran
            </Button>
            <span
              className="min-w-0 truncate text-xs text-text-muted"
              title={retryAttachment.content}
            >
              {retryAttachment.content}
            </span>
          </div>
        )}
        <input
          type="file"
          accept=".pdf,image/jpeg,image/png"
          aria-label="Unggah lampiran obrolan"
          ref={fileInputRef}
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
          disabled={isChatLocked || isUploading || Boolean(retryAttachment)}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Lampirkan berkas"
            disabled={isChatLocked || Boolean(retryAttachment)}
            onClick={() => fileInputRef.current?.click()}
            isLoading={isUploading}
            leftIcon={<Paperclip className="w-4 h-4 text-text-muted" />}
          />
          <input
            type="text"
            aria-label="Tulis pesan klinis"
            placeholder="Tulis pesan klinis..."
            disabled={isSessionEnded}
            readOnly={isMessagePending}
            value={inputText}
            onChange={(e) => onInputTextChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmitText()}
            className="flex-1 bg-surface-bg border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main focus:outline-hidden focus:border-primary-500 disabled:opacity-50"
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            aria-label="Kirim pesan"
            disabled={isChatLocked || isUploading}
            onClick={handleSubmitText}
            leftIcon={<Send className="w-3.5 h-3.5" />}
          />
        </div>
      </div>
    </div>
  );
}
