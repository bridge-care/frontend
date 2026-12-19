import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ApiError } from '@/lib/apiClient';
import type { UpsertScheduleInput } from '../types';

const dayOptions = [
  { value: '1', label: 'Senin' },
  { value: '2', label: 'Selasa' },
  { value: '3', label: 'Rabu' },
  { value: '4', label: 'Kamis' },
  { value: '5', label: 'Jumat' },
  { value: '6', label: 'Sabtu' },
  { value: '0', label: 'Minggu' },
];

export function ScheduleEditor({
  initialRows,
  onSave,
  isSaving,
  error,
}: {
  initialRows: UpsertScheduleInput[];
  onSave: (rows: UpsertScheduleInput[]) => void;
  isSaving: boolean;
  error: unknown;
}) {
  const [rows, setRows] = useState<UpsertScheduleInput[]>(
    initialRows.length > 0
      ? initialRows
      : [
          {
            day_of_week: 1,
            start_time: '09:00',
            end_time: '12:00',
            max_quota: 5,
            is_active: true,
          },
        ]
  );

  const apiErr = error instanceof ApiError ? error : null;

  return (
    <div className="space-y-4">
      {Boolean(error) && (
        <ErrorState
          title="Gagal Menyimpan Jadwal Praktik"
          description={apiErr?.message || 'Periksa kembali rentang jam dan kuota harian.'}
          requestId={apiErr?.requestId}
        />
      )}

      <div className="space-y-3">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 rounded-control bg-surface-bg border border-surface-border items-end"
          >
            <Select
              id={`sched-day-${idx}`}
              label="Hari"
              sizeVariant="sm"
              options={dayOptions}
              value={String(row.day_of_week)}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, day_of_week: Number(e.target.value) } : item
                  )
                )
              }
            />
            <Input
              id={`sched-start-${idx}`}
              type="time"
              label="Mulai"
              sizeVariant="sm"
              value={row.start_time.slice(0, 5)}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, start_time: e.target.value } : item
                  )
                )
              }
            />
            <Input
              id={`sched-end-${idx}`}
              type="time"
              label="Selesai"
              sizeVariant="sm"
              value={row.end_time.slice(0, 5)}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((item, i) =>
                    i === idx ? { ...item, end_time: e.target.value } : item
                  )
                )
              }
            />
            <Input
              id={`sched-quota-${idx}`}
              type="number"
              min={1}
              max={50}
              label="Kuota"
              sizeVariant="sm"
              value={String(row.max_quota)}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((item, i) =>
                    i === idx
                      ? { ...item, max_quota: Math.max(1, Number(e.target.value) || 1) }
                      : item
                  )
                )
              }
            />
            <div className="flex items-center justify-between gap-2 pb-1">
              <label className="text-xs flex items-center gap-1.5 text-text-main">
                <input
                  type="checkbox"
                  checked={row.is_active}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, is_active: e.target.checked } : item
                      )
                    )
                  }
                />
                Aktif
              </label>
              <button
                type="button"
                aria-label={`Hapus jadwal ${idx + 1}`}
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                className="p-1 text-text-muted hover:text-danger-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setRows((prev) => [
              ...prev,
              {
                day_of_week: 2,
                start_time: '13:00',
                end_time: '16:00',
                max_quota: 5,
                is_active: true,
              },
            ])
          }
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Tambah Sesi Jadwal
        </Button>

        <Button
          type="button"
          variant="primary"
          size="sm"
          isLoading={isSaving}
          onClick={() => onSave(rows)}
          leftIcon={<Save className="w-3.5 h-3.5" />}
        >
          Simpan Jadwal Praktik
        </Button>
      </div>
    </div>
  );
}
