import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import type { PrescriptionItem } from './types';
import {
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Pill,
} from 'lucide-react';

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

  const fileSummaryMutation = useMutation({
    mutationFn: async () => {
      if (!medicalSummary.trim()) {
        throw new Error('Ringkasan diagnosa medis wajib diisi.');
      }

      const validMedicines = medicines.filter((m) => m.name.trim() !== '');
      const payload = {
        medical_summary: medicalSummary.trim(),
        prescription_data:
          validMedicines.length > 0 ? { medicines: validMedicines } : null,
      };

      const res = await apiClient.post(
        `/api/v1/consultations/${consultationId}/summary`,
        payload
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consultation', consultationId] });
      queryClient.invalidateQueries({ queryKey: ['myConsultations'] });
      onSuccess();
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Gagal menyimpan resume dan resep obat.');
    },
  });

  const handleAddMedicine = () => {
    setMedicines((prev) => [...prev, { name: '', dosage: '', quantity: 1 }]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMedicineChange = (
    index: number,
    field: keyof PrescriptionItem,
    value: string | number
  ) => {
    setMedicines((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  return (
    <div className="max-w-2xl mx-auto bg-surface-card border border-surface-border rounded-card p-6 shadow-xs space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-surface-border">
        <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Resume Diagnosa & Resep Obat Elektronik
          </h2>
          <p className="text-xs text-text-muted">
            Lengkapi catatan pemeriksaan klinis dan instruksi preskripsi digital untuk pasien
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-control text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-2">
        <label className="text-xs font-bold text-text-main block">
          Catatan Diagnosa & Resume Medis <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={4}
          value={medicalSummary}
          onChange={(e) => setMedicalSummary(e.target.value)}
          placeholder="Tuliskan anamnesis singkat, diagnosa klinis, saran tindakan, dan anjuran istirahat..."
          className="w-full bg-surface-bg border border-surface-border rounded-control p-3 text-xs text-text-main focus:outline-hidden focus:border-primary-500"
        />
      </div>

      <div className="space-y-4 pt-4 border-t border-surface-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill className="w-4 h-4 text-primary-700" />
            <h3 className="text-xs font-bold text-text-main">
              Rincian Resep Obat (e-Prescription)
            </h3>
          </div>
          <Button
            size="xs"
            variant="outline"
            onClick={handleAddMedicine}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Tambah Obat
          </Button>
        </div>

        <div className="space-y-3">
          {medicines.map((med, index) => (
            <div
              key={index}
              className="p-3 bg-surface-bg border border-surface-border rounded-control flex flex-col md:flex-row gap-3 items-center"
            >
              <div className="flex-1 w-full">
                <input
                  type="text"
                  placeholder="Nama obat & sediaan (cth: Paracetamol 500mg)"
                  value={med.name}
                  onChange={(e) =>
                    handleMedicineChange(index, 'name', e.target.value)
                  }
                  className="w-full bg-surface-card border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main focus:outline-hidden focus:border-primary-500"
                />
              </div>

              <div className="w-full md:w-48">
                <input
                  type="text"
                  placeholder="Dosis (cth: 3x1 sesudah makan)"
                  value={med.dosage}
                  onChange={(e) =>
                    handleMedicineChange(index, 'dosage', e.target.value)
                  }
                  className="w-full bg-surface-card border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main focus:outline-hidden focus:border-primary-500"
                />
              </div>

              <div className="w-full md:w-24">
                <input
                  type="number"
                  min={1}
                  placeholder="Jumlah"
                  value={med.quantity}
                  onChange={(e) =>
                    handleMedicineChange(
                      index,
                      'quantity',
                      parseInt(e.target.value) || 1
                    )
                  }
                  className="w-full bg-surface-card border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main text-center focus:outline-hidden focus:border-primary-500"
                />
              </div>

              {medicines.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveMedicine(index)}
                  className="p-1.5 text-text-muted hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-surface-border flex items-center justify-end gap-3">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Batal
        </Button>
        <Button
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
