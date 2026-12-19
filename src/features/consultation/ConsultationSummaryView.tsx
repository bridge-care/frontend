import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileText, Pill } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { getConsultationById } from './api';

interface ConsultationSummaryViewProps {
  consultationId: string;
  onBack: () => void;
  onOpenPrescriptionForm?: () => void;
}

export function ConsultationSummaryView({
  consultationId,
  onBack,
  onOpenPrescriptionForm,
}: ConsultationSummaryViewProps) {
  const { user } = useAuthStore();
  const isDoctor = user?.role === 'DOCTOR';

  const {
    data: consultation,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['consultation', user?.id ?? null, consultationId],
    enabled: Boolean(consultationId),
    queryFn: () => getConsultationById(consultationId),
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-card" />
      </div>
    );
  }

  if (error || !consultation) {
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorState
          title="Gagal Memuat Ringkasan Telekonsultasi"
          description={
            error instanceof ApiError
              ? error.message
              : 'Data sesi telekonsultasi tidak ditemukan.'
          }
          requestId={error instanceof ApiError ? error.requestId : undefined}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const medicines = consultation.prescription_data?.medicines ?? [];

  return (
    <div className="max-w-3xl mx-auto bg-surface-card border border-surface-border rounded-card p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-surface-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text-main">
              Ringkasan & Resep Telekonsultasi
            </h1>
            <p className="text-xs text-text-muted font-mono">
              Kode: {consultation.consultation_code}
            </p>
          </div>
        </div>

        <StatusBadge status={consultation.status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-control bg-surface-bg border border-surface-border text-xs">
        <div>
          <span className="text-text-muted block">Mulai Sesi</span>
          <span className="font-semibold text-text-main">
            {consultation.actual_started_at
              ? new Date(consultation.actual_started_at).toLocaleString('id-ID')
              : '-'}
          </span>
        </div>
        <div>
          <span className="text-text-muted block">Selesai Sesi</span>
          <span className="font-semibold text-text-main">
            {consultation.actual_ended_at
              ? new Date(consultation.actual_ended_at).toLocaleString('id-ID')
              : '-'}
          </span>
        </div>
        <div>
          <span className="text-text-muted block">Tarif Konsultasi</span>
          <span className="font-bold text-primary-700">
            Rp {Number(consultation.price).toLocaleString('id-ID')}
          </span>
        </div>
      </div>

      {!consultation.medical_summary ? (
        <EmptyState
          title="Resume Medis Belum Diisi"
          description="Dokter belum mengunggah catatan diagnosa dan resep elektronik untuk sesi ini."
          action={
            isDoctor &&
            consultation.status === 'CONSULTATION_ENDED' &&
            onOpenPrescriptionForm ? (
              <Button size="sm" variant="primary" onClick={onOpenPrescriptionForm}>
                Isi Resume & Resep Obat
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-text-main">
              Catatan Diagnosa & Resume Medis
            </h2>
            <p className="text-sm text-text-main whitespace-pre-wrap bg-surface-bg border border-surface-border rounded-control p-4">
              {consultation.medical_summary}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Pill className="w-4 h-4 text-primary-700" />
              <h2 className="text-sm font-bold text-text-main">Resep Obat Elektronik</h2>
            </div>
            {medicines.length === 0 ? (
              <p className="text-xs text-text-muted">
                Tidak ada resep obat yang dilampirkan pada sesi ini.
              </p>
            ) : (
              <div className="border border-surface-border rounded-control overflow-hidden">
                <table
                  className="w-full text-xs text-left"
                  aria-label="Daftar resep obat"
                >
                  <thead className="bg-surface-muted border-b border-surface-border text-text-main">
                    <tr>
                      <th className="p-3 font-semibold">Nama Obat</th>
                      <th className="p-3 font-semibold">Dosis & Aturan Pakai</th>
                      <th className="p-3 font-semibold text-right">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {medicines.map((med, idx) => (
                      <tr key={`${med.name}-${idx}`}>
                        <td className="p-3 font-medium text-text-main">{med.name}</td>
                        <td className="p-3 text-text-muted">{med.dosage}</td>
                        <td className="p-3 text-right font-mono">{med.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-surface-border flex justify-between">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBack}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Kembali ke Jadwal Konsultasi
        </Button>
      </div>
    </div>
  );
}
