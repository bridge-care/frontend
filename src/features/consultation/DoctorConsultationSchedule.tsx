import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ConsultationDetail } from './types';
import {
  Stethoscope,
  Video,
  Clock,
  ShieldCheck,
  Calendar,
  ArrowRight,
} from 'lucide-react';

interface DoctorItem {
  id: string;
  name: string;
  specialization: string;
  isVerified: boolean;
  strNumber?: string;
  sipNumber?: string;
  price: number;
}

interface DoctorConsultationScheduleProps {
  onJoinRoom: (consultationId: string) => void;
  onInitiatePayment: (paymentDetails: {
    orderId: string;
    snapToken: string;
    amount: number;
    consultationId: string;
  }) => void;
}

export function DoctorConsultationSchedule({
  onJoinRoom,
  onInitiatePayment,
}: DoctorConsultationScheduleProps) {
  const queryClient = useQueryClient();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);

  const { data: myConsultations = [], isLoading: isLoadingConsultations } = useQuery<
    ConsultationDetail[]
  >({
    queryKey: ['myConsultations'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/consultations');
      return res.data?.data || [];
    },
  });

  const { data: doctors = [], isLoading: isLoadingDoctors } = useQuery<DoctorItem[]>({
    queryKey: ['consultationDoctors'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/providers?role=DOCTOR');
      return res.data?.data || [
        {
          id: 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
          name: 'dr. Handoko, Sp.PD',
          specialization: 'Dokter Spesialis Penyakit Dalam',
          isVerified: true,
          strNumber: 'STR-3171-8899-2024',
          price: 150000,
        },
        {
          id: 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
          name: 'dr. Sarah Santoso, Sp.A',
          specialization: 'Dokter Spesialis Anak',
          isVerified: true,
          strNumber: 'STR-3171-4455-2023',
          price: 150000,
        },
      ];
    },
  });

  const createConsultationMutation = useMutation({
    mutationFn: async (doctorId: string) => {
      const res = await apiClient.post('/api/v1/consultations', {
        doctor_id: doctorId,
      });
      return res.data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['myConsultations'] });
      if (data.payment_details && data.payment_details.snap_token) {
        onInitiatePayment({
          orderId: data.payment_details.order_id,
          snapToken: data.payment_details.snap_token,
          amount: data.price,
          consultationId: data.consultation_id,
        });
      } else {
        onJoinRoom(data.consultation_id);
      }
    },
  });

  const handleStartConsultation = (doctorId: string) => {
    setSelectedDoctorId(doctorId);
    createConsultationMutation.mutate(doctorId);
  };

  const activeConsultations = myConsultations.filter(
    (c) => c.status === 'PAID_WAITING_DOCTOR' || c.status === 'ACTIVE'
  );

  return (
    <div className="space-y-8">
      {activeConsultations.length > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-card p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-600 text-white rounded-control">
              <Video className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-bold text-primary-950">
                Sesi Telekonsultasi Berjalan
              </h3>
              <p className="text-xs text-primary-700">
                Anda memiliki sesi yang siap atau sedang aktif di ruang telekonsultasi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeConsultations.map((item) => (
              <div
                key={item.id}
                className="bg-surface-card border border-primary-200 rounded-control p-4 flex items-center justify-between shadow-2xs"
              >
                <div className="space-y-1">
                  <span className="text-xs font-mono font-bold text-text-muted">
                    {item.consultationCode}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                    <span className="text-xs text-text-muted">Maks. 30 Menit</span>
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

      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-surface-border">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Jadwal & Direktori Dokter Telekonsultasi
            </h2>
            <p className="text-xs text-text-muted">
              Pilih dokter berlisensi STR terverifikasi dan inisiasi sesi video interaktif secara terproteksi
            </p>
          </div>
        </div>

        {isLoadingDoctors ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-6">
            <Skeleton className="h-48 w-full rounded-card" />
            <Skeleton className="h-48 w-full rounded-card" />
            <Skeleton className="h-48 w-full rounded-card" />
          </div>
        ) : doctors.length === 0 ? (
          <div className="pt-6">
            <EmptyState
              title="Tidak ada dokter aktif"
              description="Saat ini belum ada tenaga medis dokter yang bertugas."
              icon={<Stethoscope className="w-8 h-8 text-text-muted" />}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-6">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-surface-card border border-surface-border rounded-card p-5 flex flex-col justify-between shadow-xs hover:border-primary-400 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-lg">
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    {doc.isVerified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Terverifikasi
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-text-main">{doc.name}</h3>
                    <p className="text-xs text-primary-700 font-medium">
                      {doc.specialization}
                    </p>
                    {doc.strNumber && (
                      <p className="text-[11px] text-text-muted font-mono mt-1">
                        STR: {doc.strNumber}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-text-muted pt-2 border-t border-surface-border">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-text-muted" />
                      30 Menit Sesi
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-text-muted" />
                      Tersedia Sekarang
                    </span>
                  </div>
                </div>

                <div className="pt-5 mt-4 border-t border-surface-border flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-text-muted block">Tarif Konsultasi</span>
                    <span className="text-base font-bold text-text-main">
                      Rp {Number(doc.price || 150000).toLocaleString('id-ID')}
                    </span>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={createConsultationMutation.isPending && selectedDoctorId === doc.id}
                    onClick={() => handleStartConsultation(doc.id)}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Konsultasi
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4 pt-6 border-t border-surface-border">
        <h3 className="text-lg font-bold tracking-tight">Riwayat Telekonsultasi Anda</h3>

        {isLoadingConsultations ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : myConsultations.length === 0 ? (
          <EmptyState
            title="Belum ada riwayat"
            description="Riwayat konsultasi dokter Anda akan tercantum di sini."
            icon={<Clock className="w-8 h-8 text-text-muted" />}
          />
        ) : (
          <div className="border border-surface-border rounded-card overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-bg border-b border-surface-border text-text-muted">
                <tr>
                  <th className="p-3 font-semibold">Kode Konsultasi</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold">Batas Durasi</th>
                  <th className="p-3 font-semibold text-right">Tarif</th>
                  <th className="p-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {myConsultations.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-bg/50">
                    <td className="p-3 font-mono font-medium">{c.consultationCode}</td>
                    <td className="p-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="p-3 text-text-muted">30 Menit</td>
                    <td className="p-3 text-right font-medium">
                      Rp {Number(c.price).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right">
                      {c.status === 'PAID_WAITING_DOCTOR' || c.status === 'ACTIVE' ? (
                        <Button
                          size="xs"
                          variant="primary"
                          onClick={() => onJoinRoom(c.id)}
                        >
                          Masuk
                        </Button>
                      ) : (
                        <span className="text-[11px] text-text-muted">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
