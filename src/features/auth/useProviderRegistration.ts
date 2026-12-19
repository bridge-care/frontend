import { useState } from 'react';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import {
  loginUser,
  registerProvider,
  updateMyProfile,
  uploadMedicalDocument,
} from './api';
import type { RegisterProviderPayload } from './types';

interface UseProviderRegistrationResult {
  isSubmitting: boolean;
  errorMessage: string;
  correlationId?: string;
  stageMessage: string;
  partialSessionCreated: boolean;
  submitRegistration: (
    payload: RegisterProviderPayload,
    strFile: File | null,
    sipFile: File | null
  ) => Promise<void>;
  retryDocumentUpload: () => Promise<void>;
}

export function useProviderRegistration(
  onComplete: (hasUploadedSession: boolean) => void
): UseProviderRegistrationResult {
  const setSession = useAuthStore((state) => state.setSession);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();
  const [stageMessage, setStageMessage] = useState('');
  const [partialSessionCreated, setPartialSessionCreated] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<{
    strFile: File | null;
    sipFile: File | null;
  }>({ strFile: null, sipFile: null });

  const uploadAndAttachDocuments = async (
    strFile: File | null,
    sipFile: File | null
  ): Promise<boolean> => {
    setStageMessage('Mengunggah dokumen kredensial STR/SIP...');
    const updates: { str_document_url?: string; sip_document_url?: string } = {};
    if (strFile) {
      const strUploaded = await uploadMedicalDocument(strFile);
      updates.str_document_url = strUploaded.url;
    }
    if (sipFile) {
      const sipUploaded = await uploadMedicalDocument(sipFile);
      updates.sip_document_url = sipUploaded.url;
    }
    if (updates.str_document_url || updates.sip_document_url) {
      await updateMyProfile(updates);
    }
    return true;
  };

  const submitRegistration = async (
    payload: RegisterProviderPayload,
    strFile: File | null,
    sipFile: File | null
  ) => {
    setIsSubmitting(true);
    setErrorMessage('');
    setCorrelationId(undefined);
    setPartialSessionCreated(false);
    setPendingFiles({ strFile, sipFile });

    try {
      setStageMessage('Mendaftarkan akun tenaga medis...');
      await registerProvider(payload);

      if (!strFile && !sipFile) {
        onComplete(false);
        return;
      }

      setStageMessage('Membuka sesi untuk pengiriman berkas...');
      const loginRes = await loginUser({
        email: payload.email,
        password: payload.password,
      });
      setSession(loginRes.user, loginRes.access_token);

      try {
        await uploadAndAttachDocuments(strFile, sipFile);
        onComplete(true);
      } catch (uploadErr) {
        setPartialSessionCreated(true);
        if (uploadErr instanceof ApiError) {
          setErrorMessage(
            `Akun telah aktif, tetapi unggah berkas gagal: ${uploadErr.message}. Anda dapat mencoba ulang atau melengkapi berkas melalui halaman profil.`
          );
          setCorrelationId(uploadErr.requestId);
        } else {
          setErrorMessage(
            'Akun telah aktif, tetapi unggah berkas gagal. Silakan coba ulang atau unggah melalui halaman profil.'
          );
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setCorrelationId(err.requestId);
      } else {
        setErrorMessage('Gagal memproses pendaftaran tenaga medis.');
      }
    } finally {
      setStageMessage('');
      setIsSubmitting(false);
    }
  };

  const retryDocumentUpload = async () => {
    if (!pendingFiles.strFile && !pendingFiles.sipFile) {
      onComplete(true);
      return;
    }
    setIsSubmitting(true);
    setErrorMessage('');
    setCorrelationId(undefined);
    try {
      await uploadAndAttachDocuments(pendingFiles.strFile, pendingFiles.sipFile);
      onComplete(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setCorrelationId(err.requestId);
      } else {
        setErrorMessage('Gagal mengunggah ulang dokumen STR/SIP.');
      }
    } finally {
      setStageMessage('');
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting,
    errorMessage,
    correlationId,
    stageMessage,
    partialSessionCreated,
    submitRegistration,
    retryDocumentUpload,
  };
}
