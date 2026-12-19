import { ExternalLink, ShieldCheck } from 'lucide-react';
import { FileUpload } from '@/components/ui/FileUpload';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { openAuthorizedDocument } from '@/lib/authorizedFile';
import { isSafeUploadPath } from '@/lib/safeUrl';
import type { ProviderProfileData } from './types';

interface ProviderCredentialSectionProps {
  provider: ProviderProfileData;
  strDocUrl: string;
  sipDocUrl: string;
  onStrUploaded: (url: string) => void;
  onSipUploaded: (url: string) => void;
}

export function ProviderCredentialSection({
  provider,
  strDocUrl,
  sipDocUrl,
  onStrUploaded,
  onSipUploaded,
}: ProviderCredentialSectionProps) {
  return (
    <div className="pt-4 border-t border-surface-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary-600" />
          <h3 className="text-sm font-bold text-text-main">
            Kredensial & Berkas Izin Praktik
          </h3>
        </div>
        <StatusBadge status={provider.verification_status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-control bg-surface-bg border border-surface-border text-xs">
        <div>
          <span className="text-text-muted block">Nomor STR</span>
          <span className="font-mono font-semibold text-text-main">
            {provider.str_number}
          </span>
          {strDocUrl && isSafeUploadPath(strDocUrl) && (
            <button
              type="button"
              onClick={() => void openAuthorizedDocument(strDocUrl)}
              className="inline-flex items-center gap-1 mt-1 text-primary-600 hover:underline"
            >
              <ExternalLink className="w-3 h-3" /> Lihat Berkas STR
            </button>
          )}
        </div>

        <div>
          <span className="text-text-muted block">Nomor SIP</span>
          <span className="font-mono font-semibold text-text-main">
            {provider.sip_number || '-'}
          </span>
          {sipDocUrl && isSafeUploadPath(sipDocUrl) && (
            <button
              type="button"
              onClick={() => void openAuthorizedDocument(sipDocUrl)}
              className="inline-flex items-center gap-1 mt-1 text-primary-600 hover:underline"
            >
              <ExternalLink className="w-3 h-3" /> Lihat Berkas SIP
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FileUpload
          label="Perbarui Berkas STR (PDF/JPG/PNG)"
          autoUpload
          onUploadSuccess={(res) => onStrUploaded(res.url)}
        />
        <FileUpload
          label="Perbarui Berkas SIP (PDF/JPG/PNG)"
          autoUpload
          onUploadSuccess={(res) => onSipUploaded(res.url)}
        />
      </div>
    </div>
  );
}
