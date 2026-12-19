import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock } from 'lucide-react';
import { DatePicker } from '@/components/ui/DatePicker';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError } from '@/lib/apiClient';
import { getProviderSlots } from './api';
import type { SlotWindow } from './types';

export interface SelectedSlotRange {
  start_time: string;
  end_time: string;
  durationMinutes: 60 | 120;
}

interface SlotPickerSectionProps {
  providerId: string;
  bookingDate: string;
  minDate: string;
  durationMinutes: 60 | 120;
  selectedStartTime?: string;
  onDateChange: (date: string) => void;
  onDurationChange: (minutes: 60 | 120) => void;
  onSelectSlot: (range: SelectedSlotRange | null) => void;
}

const durationOptions = [
  { value: '60', label: '60 Menit (1 Jam)' },
  { value: '120', label: '120 Menit (2 Jam)' },
];

function formatHourWib(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function buildSelectableWindows(
  slots: SlotWindow[],
  durationMinutes: 60 | 120
): Array<{ start_time: string; end_time: string; available: boolean }> {
  if (durationMinutes === 60) {
    return slots.map((slot) => ({
      start_time: slot.start_time,
      end_time: slot.end_time,
      available: slot.is_available,
    }));
  }

  return slots.slice(0, Math.max(0, slots.length - 1)).map((slot, index) => {
    const nextSlot = slots[index + 1];
    const isContiguous =
      Boolean(nextSlot) &&
      new Date(nextSlot.start_time).getTime() === new Date(slot.end_time).getTime();
    return {
      start_time: slot.start_time,
      end_time: nextSlot ? nextSlot.end_time : slot.end_time,
      available: Boolean(slot.is_available && nextSlot?.is_available && isContiguous),
    };
  });
}

export function SlotPickerSection({
  providerId,
  bookingDate,
  minDate,
  durationMinutes,
  selectedStartTime,
  onDateChange,
  onDurationChange,
  onSelectSlot,
}: SlotPickerSectionProps) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['providerSlots', providerId, bookingDate],
    enabled: Boolean(providerId && bookingDate),
    queryFn: () => getProviderSlots(providerId, bookingDate),
  });

  const windows = useMemo(
    () => buildSelectableWindows(data?.slots ?? [], durationMinutes),
    [data?.slots, durationMinutes]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <DatePicker
          id="booking-date-picker"
          label="Tanggal Kunjungan"
          min={minDate}
          value={bookingDate}
          onChange={(e) => {
            onDateChange(e.target.value);
            onSelectSlot(null);
          }}
          required
        />
        <Select
          id="booking-duration-select"
          label="Durasi Layanan"
          options={durationOptions}
          value={String(durationMinutes)}
          onChange={(e) => {
            onDurationChange(Number(e.target.value) === 120 ? 120 : 60);
            onSelectSlot(null);
          }}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-text-main flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-primary-600" />
          Pilih Slot Waktu Tersedia (WIB)
        </label>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title="Gagal Memuat Ketersediaan Slot"
            description={
              error instanceof ApiError
                ? error.message
                : 'Jadwal tenaga medis tidak dapat dimuat.'
            }
            requestId={error instanceof ApiError ? error.requestId : undefined}
            onRetry={() => void refetch()}
          />
        ) : windows.length === 0 ? (
          <EmptyState
            title="Slot Jadwal Tidak Tersedia"
            description="Tidak ada slot jam praktik pada tanggal yang dipilih."
          />
        ) : (
          <div
            role="radiogroup"
            aria-label="Slot waktu kunjungan"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2"
          >
            {windows.map((win) => {
              const isSelected = win.available && selectedStartTime === win.start_time;
              return (
                <button
                  key={win.start_time}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!win.available}
                  onClick={() =>
                    onSelectSlot({
                      start_time: win.start_time,
                      end_time: win.end_time,
                      durationMinutes,
                    })
                  }
                  className={`px-3 py-2 rounded-control border text-xs font-medium transition-colors ${
                    !win.available
                      ? 'bg-surface-muted text-text-muted border-surface-border cursor-not-allowed line-through opacity-60'
                      : isSelected
                        ? 'bg-primary-600 text-white border-primary-600 shadow-xs'
                        : 'bg-surface-card text-text-main border-surface-border hover:border-primary-500'
                  }`}
                >
                  {formatHourWib(win.start_time)} - {formatHourWib(win.end_time)}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
