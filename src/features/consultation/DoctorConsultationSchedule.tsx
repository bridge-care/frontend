import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stethoscope, Video } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { listProviders } from '@/features/booking/api';
import { ApiError } from '@/lib/apiClient';
import { useIdempotentMutation } from '@/lib/idempotency';
import { useAuthStore } from '@/stores/authStore';
import { createConsultation, listMyConsultations } from './api';
import { DoctorBookingCard } from './components/DoctorBookingCard';
import { DoctorScheduleManager } from './DoctorScheduleManager';
import type { ConsultationDetail, CreateConsultationPayload } from './types';

interface DoctorConsultationScheduleProps {
  onJoinRoom: (consultationId: string) => void;
  onOpenSummary?: (consultationId: string) => void;
  onOpenPrescription?: (consultationId: string) => void;
  onInitiatePayment: (paymentDetails: {
    orderId: string;
    snapToken: string;
    redirectUrl: string;
    amount: number;
    consultationId: string;
  }) => void;
}

export function DoctorConsultationSchedule({
  onJoinRoom,
  onOpenSummary,
  onOpenPrescription,
  onInitiatePayment,
}: DoctorConsultationScheduleProps) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);
  const [isPendingCreate, setIsPendingCreate] = useState(false);

  const consultationsQuery = useQuery<ConsultationDetail[]>({
    queryKey: ['myConsultations', user?.id ?? null],
    queryFn: listMyConsultations,
  });

  const doctorsQuery = useQuery({
    queryKey: ['consultationDoctors'],
    queryFn: () => listProviders({ role: 'DOCTOR', limit: 20 }),
  });

  const { execute: executeCreate, resetKey } = useIdempotentMutation(
    (payload: CreateConsultationPayload, idempotencyKey: string) =>
      createConsultation(payload, idempotencyKey)
  );

  const handleStartConsultation = async (
    doctorId: string,
    scheduledStart?: string | null
  ) => {
    setSelectedDoctorId(doctorId);
    setBookingError(null);
    setIsPendingCreate(true);
    try {
      const result = await executeCreate({
        doctor_id: doctorId,
        scheduled_start: scheduledStart ?? null,
      });
      void queryClient.invalidateQueries({ queryKey: ['myConsultations'] });
      if (result.payment_details?.snap_token || result.payment_details?.redirect_url) {
        onInitiatePayment({
          orderId: result.payment_details.order_id,
          snapToken: result.payment_details.snap_token,
          redirectUrl: result.payment_details.redirect_url || '',
          amount: result.price,
          consultationId: result.consultation_id,
        });
      } else {
        onJoinRoom(result.consultation_id);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (
          (err.statusCode === 409 && err.code !== 'IDEMPOTENCY_CONFLICT') ||
          err.statusCode === 422
        ) {
          resetKey();
        }
        setBookingError({
          message:
            err.statusCode === 503
              ? 'Layanan sedang sibuk. Pesanan belum dibuat. Silakan coba lagi.'
              : err.code === 'IDEMPOTENCY_CONFLICT'
                ? 'Permintaan sebelumnya masih diproses. Silakan coba lagi sebentar lagi.'
                : err.message,
          requestId: err.requestId,
        });
      } else {
        setBookingError({ message: 'Gagal membuat sesi telekonsultasi.' });
      }
    } finally {
      setIsPendingCreate(false);
    }
  };

  const myConsultations = consultationsQuery.data ?? [];
  const doctors = doctorsQuery.data?.data ?? [];
  const activeConsultations = myConsultations.filter(
    (c) => c.status === 'PAID_WAITING_DOCTOR' || c.status === 'ACTIVE'
  );

  const historyColumns: ColumnDef<ConsultationDetail>[] = [
    {
      header: 'Kode Konsultasi',
      accessorKey: 'consultation_code',
      sortable: true,
      cell: (row) => (
        <span className="font-mono font-medium">{row.consultation_code}</span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Tarif',
      align: 'right',
      cell: (row) => `Rp ${Number(row.price).toLocaleString('id-ID')}`,
    },
    {
      header: 'Aksi',
      align: 'right',
      cell: (row) => (
        <div className="flex justify-end gap-1.5">
          {(row.status === 'PAID_WAITING_DOCTOR' || row.status === 'ACTIVE') && (
            <Button size="sm" variant="primary" onClick={() => onJoinRoom(row.id)}>
              Masuk
            </Button>
          )}
          {user?.role === 'DOCTOR' &&
            row.status === 'CONSULTATION_ENDED' &&
            onOpenPrescription && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenPrescription(row.id)}
              >
                Isi Resep
              </Button>
            )}
          {(row.status === 'CONSULTATION_ENDED' || row.status === 'SUMMARY_FILED') &&
            onOpenSummary && (
              <Button size="sm" variant="ghost" onClick={() => onOpenSummary(row.id)}>
                Ringkasan
              </Button>
            )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {user?.role === 'DOCTOR' && user.provider_id && (
        <DoctorScheduleManager providerId={user.provider_id} />
      )}

      {activeConsultations.length > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-card p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-600 text-white rounded-control">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-primary-950">
                Sesi Telekonsultasi Berjalan
              </h3>
              <p className="text-xs text-primary-700">
                Masuk ke ruang konsultasi untuk memulai panggilan video dan chat klinis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeConsultations.map((item) => (
              <div
                key={item.id}
                className="bg-surface-card border border-primary-200 rounded-control p-4 flex items-center justify-between"
              >
                <div className="space-y-1">
                  <span className="text-xs font-mono font-bold text-text-muted">
                    {item.consultation_code}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onJoinRoom(item.id)}
                  leftIcon={<Video className="w-4 h-4" />}
                >
                  Masuk Ruang
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {bookingError && (
        <ErrorState
          title="Gagal Memulai Telekonsultasi"
          description={bookingError.message}
          requestId={bookingError.requestId}
        />
      )}

      <div className="space-y-4">
        <div className="pb-3 border-b border-surface-border">
          <h2 className="text-2xl font-bold tracking-tight text-text-main">
            Jadwal & Direktori Dokter Telekonsultasi
          </h2>
          <p className="text-xs text-text-muted">
            Pilih dokter berlisensi STR terverifikasi dan mulai sesi konsultasi 30 menit
          </p>
        </div>

        {doctorsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Skeleton className="h-48 w-full rounded-card" />
            <Skeleton className="h-48 w-full rounded-card" />
            <Skeleton className="h-48 w-full rounded-card" />
          </div>
        ) : doctorsQuery.error ? (
          <ErrorState
            title="Gagal Memuat Daftar Dokter"
            description={
              doctorsQuery.error instanceof ApiError
                ? doctorsQuery.error.message
                : 'Direktori dokter telekonsultasi tidak dapat dimuat.'
            }
            requestId={
              doctorsQuery.error instanceof ApiError
                ? doctorsQuery.error.requestId
                : undefined
            }
            onRetry={() => void doctorsQuery.refetch()}
          />
        ) : doctors.length === 0 ? (
          <EmptyState
            title="Tidak ada dokter aktif"
            description="Saat ini belum ada tenaga medis dokter yang bertugas."
            icon={<Stethoscope className="w-8 h-8 text-text-muted" />}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {doctors.map((doc) => (
              <DoctorBookingCard
                key={doc.provider_id}
                doctor={doc}
                isSubmitting={isPendingCreate && selectedDoctorId === doc.provider_id}
                onStartConsultation={(id, scheduledStart) =>
                  void handleStartConsultation(id, scheduledStart)
                }
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4 pt-4 border-t border-surface-border">
        <h3 className="text-lg font-bold tracking-tight">Riwayat Telekonsultasi Anda</h3>
        {consultationsQuery.error ? (
          <ErrorState
            title="Gagal Memuat Riwayat Telekonsultasi"
            description={
              consultationsQuery.error instanceof ApiError
                ? consultationsQuery.error.message
                : 'Riwayat konsultasi tidak dapat dimuat.'
            }
            requestId={
              consultationsQuery.error instanceof ApiError
                ? consultationsQuery.error.requestId
                : undefined
            }
            onRetry={() => void consultationsQuery.refetch()}
          />
        ) : (
          <DataTable
            data={myConsultations}
            columns={historyColumns}
            isLoading={consultationsQuery.isLoading}
            emptyMessage="Belum ada riwayat telekonsultasi."
            ariaLabel="Daftar riwayat telekonsultasi"
          />
        )}
      </div>
    </div>
  );
}
