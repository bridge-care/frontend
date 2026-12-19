import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  Clock,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ProviderItem } from '@/features/booking/types';
import { getDoctorSchedules } from '../api';

interface DoctorBookingCardProps {
  doctor: ProviderItem;
  isSubmitting: boolean;
  onStartConsultation: (doctorId: string, scheduledStart?: string | null) => void;
}

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function DoctorBookingCard({
  doctor,
  isSubmitting,
  onStartConsultation,
}: DoctorBookingCardProps) {
  const [showSchedule, setShowSchedule] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const schedulesQuery = useQuery({
    queryKey: ['doctorCardSchedules', doctor.provider_id, today],
    enabled: showSchedule,
    queryFn: () => getDoctorSchedules(doctor.provider_id, today),
  });

  return (
    <div className="bg-surface-card border border-surface-border rounded-card p-5 flex flex-col justify-between shadow-xs hover:border-primary-400 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center">
            <Stethoscope className="w-6 h-6" />
          </div>
          {doctor.is_verified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success-50 text-success-700 border border-success-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Terverifikasi
            </span>
          )}
        </div>

        <div>
          <h3 className="text-base font-bold text-text-main">{doctor.full_name}</h3>
          <p className="text-xs text-primary-700 font-medium">{doctor.specialization}</p>
          <p className="text-[11px] text-text-muted font-mono mt-1">
            STR: {doctor.str_number}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-text-muted pt-2 border-t border-surface-border">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            30 Menit Sesi
          </span>
          <span className="flex items-center gap-1 font-medium text-text-main">
            <Star className="w-3.5 h-3.5 text-warning-500" />
            {Number(doctor.rating).toFixed(1)} ({doctor.total_reviews})
          </span>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowSchedule((prev) => !prev)}
            className="text-xs font-semibold text-primary-600 hover:underline inline-flex items-center gap-1"
          >
            <Calendar className="w-3.5 h-3.5" />
            {showSchedule ? 'Tutup Jadwal & Kuota' : 'Lihat Jadwal & Kuota'}
          </button>

          {showSchedule && (
            <div className="mt-2 p-2.5 rounded-control bg-surface-bg border border-surface-border space-y-1.5 text-xs">
              {schedulesQuery.isLoading ? (
                <span className="text-text-muted">Memuat jadwal praktik...</span>
              ) : !schedulesQuery.data || schedulesQuery.data.length === 0 ? (
                <span className="text-text-muted">
                  Dokter tersedia untuk konsultasi langsung hari ini.
                </span>
              ) : (
                schedulesQuery.data.map((slot) => (
                  <div key={slot.id} className="flex items-center justify-between gap-2">
                    <span>
                      {DAY_NAMES[slot.day_of_week] || 'Harian'}{' '}
                      {slot.start_time.slice(0, 5)}-{slot.end_time.slice(0, 5)}
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      Sisa kuota: {slot.remaining_quota}/{slot.max_quota}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="pt-5 mt-4 border-t border-surface-border flex items-center justify-between">
        <div>
          <span className="text-[10px] text-text-muted block">Tarif Konsultasi</span>
          <span className="text-base font-bold text-text-main">
            Rp {Number(doctor.hourly_rate || 150000).toLocaleString('id-ID')}
          </span>
        </div>

        <Button
          variant="primary"
          size="sm"
          isLoading={isSubmitting}
          onClick={() => onStartConsultation(doctor.provider_id, null)}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Konsultasi
        </Button>
      </div>
    </div>
  );
}
