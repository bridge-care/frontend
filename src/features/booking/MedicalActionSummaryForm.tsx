import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError } from '@/lib/apiClient';
import { createBookingSummary } from './api';
import type { ActionSummaryRecord } from './types';

interface MedicalActionSummaryFormProps {
  bookingId: string;
  bookingCode: string;
  onSuccess?: (summary: ActionSummaryRecord) => void;
  onCancel?: () => void;
}

export function MedicalActionSummaryForm({
  bookingId,
  bookingCode,
  onSuccess,
  onCancel,
}: MedicalActionSummaryFormProps) {
  const queryClient = useQueryClient();
  const [bloodPressure, setBloodPressure] = useState('120/80');
  const [heartRateBpm, setHeartRateBpm] = useState('78');
  const [temperatureCelsius, setTemperatureCelsius] = useState('36.6');
  const [oxygenSaturation, setOxygenSaturation] = useState('98');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [validationError, setValidationError] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      createBookingSummary(bookingId, {
        blood_pressure: bloodPressure.trim(),
        heart_rate_bpm: Number(heartRateBpm),
        temperature_celsius: Number(temperatureCelsius),
        oxygen_saturation: oxygenSaturation ? Number(oxygenSaturation) : null,
        clinical_notes: clinicalNotes.trim(),
        recommendations: recommendations.trim() || null,
      }),
    onSuccess: (summary) => {
      void queryClient.invalidateQueries({ queryKey: ['providerBookings'] });
      onSuccess?.(summary);
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError('');
    if (!bloodPressure.trim() || !clinicalNotes.trim()) {
      setValidationError('Tekanan darah dan catatan klinis wajib diisi.');
      return;
    }
    mutation.mutate();
  };

  const apiErr = mutation.error instanceof ApiError ? mutation.error : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-2 text-primary-700 text-xs font-semibold">
        <Activity className="w-4 h-4" />
        <span>Kunjungan: {bookingCode}</span>
      </div>

      {(validationError || mutation.error) && (
        <ErrorState
          title="Gagal Menyimpan Tanda Vital"
          description={
            validationError ||
            apiErr?.message ||
            'Terjadi kesalahan saat menyimpan ringkasan tindakan.'
          }
          requestId={apiErr?.requestId}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          id="vitals-bp"
          label="Tekanan Darah (mmHg)"
          placeholder="120/80"
          value={bloodPressure}
          onChange={(e) => setBloodPressure(e.target.value)}
          required
        />
        <Input
          id="vitals-hr"
          type="number"
          min={30}
          max={250}
          label="Detak Jantung (bpm)"
          value={heartRateBpm}
          onChange={(e) => setHeartRateBpm(e.target.value)}
          required
        />
        <Input
          id="vitals-temp"
          type="number"
          step="0.1"
          min={33}
          max={43}
          label="Suhu Tubuh (°C)"
          value={temperatureCelsius}
          onChange={(e) => setTemperatureCelsius(e.target.value)}
          required
        />
        <Input
          id="vitals-spo2"
          type="number"
          min={50}
          max={100}
          label="Saturasi Oksigen (%)"
          value={oxygenSaturation}
          onChange={(e) => setOxygenSaturation(e.target.value)}
        />
      </div>

      <Textarea
        id="vitals-notes"
        label="Catatan Klinis & Tindakan"
        placeholder="Hasil observasi fisik, tindakan perawatan luka atau fisioterapi..."
        value={clinicalNotes}
        onChange={(e) => setClinicalNotes(e.target.value)}
        rows={3}
        required
      />

      <Textarea
        id="vitals-recommendations"
        label="Saran Lanjutan (Opsional)"
        placeholder="Jadwal kontrol ulang atau edukasi perawatan mandiri"
        value={recommendations}
        onChange={(e) => setRecommendations(e.target.value)}
        rows={2}
      />

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Batal
          </Button>
        )}
        <Button
          type="submit"
          variant="primary"
          size="sm"
          isLoading={mutation.isPending}
          leftIcon={<CheckCircle2 className="w-4 h-4" />}
        >
          Simpan Ringkasan Tindakan
        </Button>
      </div>
    </form>
  );
}
