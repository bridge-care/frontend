import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { getDoctorSchedules, upsertMyDoctorSchedules } from './api';
import { ScheduleEditor } from './components/ScheduleEditor';
import type { DoctorScheduleItem, UpsertScheduleInput } from './types';

export function DoctorScheduleManager({ providerId }: { providerId: string }) {
  const queryClient = useQueryClient();
  const [savedNotice, setSavedNotice] = useState(false);

  const { data: schedules = [], isLoading } = useQuery<DoctorScheduleItem[]>({
    queryKey: ['doctorSchedules', providerId],
    enabled: Boolean(providerId),
    queryFn: () => getDoctorSchedules(providerId),
  });

  const saveMutation = useMutation({
    mutationFn: (rows: UpsertScheduleInput[]) => upsertMyDoctorSchedules(rows),
    onSuccess: () => {
      setSavedNotice(true);
      void queryClient.invalidateQueries({ queryKey: ['doctorSchedules', providerId] });
    },
  });

  const initialRows: UpsertScheduleInput[] = schedules.map((s) => ({
    day_of_week: s.day_of_week,
    start_time: s.start_time.slice(0, 5),
    end_time: s.end_time.slice(0, 5),
    max_quota: s.max_quota,
    is_active: s.is_active,
  }));

  return (
    <div className="bg-surface-card border border-surface-border rounded-card p-5 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-primary-600" />
          <div>
            <h3 className="text-base font-bold text-text-main">
              Pengaturan Jadwal & Kuota Praktik
            </h3>
            <p className="text-xs text-text-muted">
              Atur hari, jam operasional, dan kapasitas pasien telekonsultasi harian
            </p>
          </div>
        </div>
        {savedNotice && (
          <span className="text-xs font-semibold text-success-700">Tersimpan</span>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <ScheduleEditor
          key={schedules.map((s) => s.id).join(',') || 'new'}
          initialRows={initialRows}
          isSaving={saveMutation.isPending}
          error={saveMutation.error}
          onSave={(rows) => {
            setSavedNotice(false);
            saveMutation.mutate(rows);
          }}
        />
      )}
    </div>
  );
}
