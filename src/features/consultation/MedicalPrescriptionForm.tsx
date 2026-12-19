import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError } from '@/lib/apiClient';
import { fileConsultationSummary } from './api';
import { MedicineRowList } from './components/MedicineRowList';
import type { PrescriptionItem } from './types';

interface MedicalPrescriptionFormProps {
  consultationId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function MedicalPrescriptionForm({
  consultationId,
  onSuccess,
  onCancel,
}: MedicalPrescriptionFormProps) {
  const queryClient = useQueryClient();
  const [medicalSummary, setMedicalSummary] = useState('');
  const [medicines, setMedicines] = useState<PrescriptionItem[]>([
    { name: '', dosage: '', quantity: 1 },
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | undefined>();

  const fileSummaryMutation = useMutation({
    mutationFn: async () => {
      if (!medicalSummary.trim()) {
        throw new Error('Ringkasan diagnosa medis wajib diisi.');
      }
      const validMedicines = medicines.filter((m) => m.name.trim() !== '');
      return fileConsultationSummary(consultationId, {
        medical_summary: medicalSummary.trim(),
        prescription_data:
          validMedicines.length > 0 ? { medicines: validMedicines } : null,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['consultation', consultationId] });
      void queryClient.invalidateQueries({ queryKey: ['myConsultations'] });
      onSuccess();
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setCorrelationId(err.requestId);
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal menyimpan resume dan resep obat.');
      }
    },
  });

  return (
    <div className="max-w-2xl mx-auto bg-surface-card border border-surface-border rounded-card p-6 shadow-xs space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-surface-border">
        <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Resume Diagnosa & Resep Obat Elektronik
          </h2>
          <p className="text-xs text-text-muted">
            Lengkapi catatan pemeriksaan klinis dan instruksi preskripsi digital
          </p>
        </div>
      </div>

      {errorMsg && (
        <ErrorState
          title="Gagal Menyimpan Resume Medis"
          description={errorMsg}
          requestId={correlationId}
        />
      )}

      <Textarea
        id="consultation-medical-summary"
        label="Catatan Diagnosa & Resume Medis"
        rows={4}
        value={medicalSummary}
        onChange={(e) => setMedicalSummary(e.target.value)}
        placeholder="Tuliskan anamnesis singkat, diagnosa klinis, saran tindakan, dan anjuran istirahat..."
        required
      />

      <MedicineRowList
        medicines={medicines}
        onAdd={() =>
          setMedicines((prev) => [...prev, { name: '', dosage: '', quantity: 1 }])
        }
        onRemove={(index) => setMedicines((prev) => prev.filter((_, i) => i !== index))}
        onChange={(index, field, value) =>
          setMedicines((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
          )
        }
      />

      <div className="pt-4 border-t border-surface-border flex items-center justify-end gap-3">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Batal
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          isLoading={fileSummaryMutation.isPending}
          onClick={() => fileSummaryMutation.mutate()}
          leftIcon={<CheckCircle2 className="w-4 h-4" />}
        >
          Kirim Resume & Resep
        </Button>
      </div>
    </div>
  );
}
