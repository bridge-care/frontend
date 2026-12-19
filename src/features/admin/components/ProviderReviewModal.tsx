import { useState } from 'react';
import { CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import { openAuthorizedDocument, useAuthorizedFileUrl } from '@/lib/authorizedFile';
import { isSafeUploadPath } from '@/lib/safeUrl';
import type { AdminProviderItem } from '../types';

interface ProviderReviewModalProps {
  provider: AdminProviderItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onVerify: (
    providerId: string,
    status: 'VERIFIED' | 'REJECTED',
    reason?: string
  ) => void;
}

function CredentialPreview({
  label,
  url,
  alt,
  onOpenError,
}: {
  label: string;
  url?: string | null;
  alt: string;
  onOpenError: (message: string) => void;
}) {
  const safe = isSafeUploadPath(url);
  const { objectUrl, mimeType } = useAuthorizedFileUrl(safe ? url : null);

  if (!url) {
    return <span className="text-text-muted">Belum diunggah</span>;
  }
  if (!safe) {
    return <span className="text-danger-600">Tautan dokumen tidak valid</span>;
  }

  return (
    <>
      {objectUrl && mimeType?.startsWith('image/') && (
        <img
          src={objectUrl}
          alt={alt}
          className="max-h-32 w-full object-contain rounded bg-surface-bg"
        />
      )}
      <button
        type="button"
        onClick={() => {
          void openAuthorizedDocument(url).catch(() => {
            onOpenError(`Gagal membuka ${label.toLowerCase()}.`);
          });
        }}
        className="inline-flex items-center gap-1 text-primary-600 hover:underline"
      >
        <ExternalLink className="w-3.5 h-3.5" /> {label}
      </button>
    </>
  );
}

export function ProviderReviewModal({
  provider,
  isSubmitting,
  onClose,
  onVerify,
}: ProviderReviewModalProps) {
  const [rejectionReason, setRejectionReason] = useState('');
  const [fileError, setFileError] = useState('');

  if (!provider) return null;

  return (
    <Modal
      isOpen={Boolean(provider)}
      onClose={onClose}
      title={`Verifikasi Kredensial: ${provider.full_name}`}
      description={`${provider.role} (${provider.specialization})`}
      maxWidth="xl"
      footer={
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3 p-3 rounded-control bg-surface-bg border border-surface-border">
          <div>
            <span className="text-text-muted block">Nomor STR</span>
            <span className="font-mono font-bold">{provider.str_number}</span>
          </div>
          <div>
            <span className="text-text-muted block">Nomor SIP</span>
            <span className="font-mono font-bold">{provider.sip_number || '-'}</span>
          </div>
          <div>
            <span className="text-text-muted block">Email</span>
            <span>{provider.email}</span>
          </div>
          <div>
            <span className="text-text-muted block">Status Saat Ini</span>
            <StatusBadge status={provider.verification_status} />
          </div>
        </div>

        {fileError && (
          <p className="text-[11px] text-danger-600" role="alert">
            {fileError}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-control border border-surface-border space-y-2">
            <span className="font-semibold block">Dokumen STR</span>
            <CredentialPreview
              label="Buka Berkas STR"
              url={provider.str_document_url}
              alt={`Dokumen STR ${provider.full_name}`}
              onOpenError={setFileError}
            />
          </div>

          <div className="p-3 rounded-control border border-surface-border space-y-2">
            <span className="font-semibold block">Dokumen SIP</span>
            <CredentialPreview
              label="Buka Berkas SIP"
              url={provider.sip_document_url}
              alt={`Dokumen SIP ${provider.full_name}`}
              onOpenError={setFileError}
            />
          </div>
        </div>

        <Textarea
          id="provider-reject-reason"
          label="Alasan Penolakan (Jika Ditolak)"
          placeholder="Contoh: Foto STR buram atau masa berlaku habis"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          rows={2}
        />

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={isSubmitting}
            onClick={() =>
              onVerify(
                provider.id,
                'REJECTED',
                rejectionReason.trim() || 'Dokumen kredensial belum sesuai ketentuan.'
              )
            }
            leftIcon={<XCircle className="w-4 h-4" />}
          >
            Tolak Verifikasi
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            onClick={() => onVerify(provider.id, 'VERIFIED')}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            Setujui & Verifikasi
          </Button>
        </div>
      </div>
    </Modal>
  );
}
