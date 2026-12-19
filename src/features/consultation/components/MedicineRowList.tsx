import { Pill, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PrescriptionItem } from '../types';

interface MedicineRowListProps {
  medicines: PrescriptionItem[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  onChange: (
    index: number,
    field: keyof PrescriptionItem,
    value: string | number
  ) => void;
}

export function MedicineRowList({
  medicines,
  onAdd,
  onRemove,
  onChange,
}: MedicineRowListProps) {
  return (
    <div className="space-y-4 pt-4 border-t border-surface-border">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-primary-700" />
          <h3 className="text-xs font-bold text-text-main">
            Rincian Resep Obat (e-Prescription)
          </h3>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onAdd}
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
                aria-label={`Nama obat ${index + 1}`}
                placeholder="Nama obat & sediaan (cth: Paracetamol 500mg)"
                value={med.name}
                onChange={(e) => onChange(index, 'name', e.target.value)}
                className="w-full bg-surface-card border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main focus:outline-hidden focus:border-primary-500"
              />
            </div>

            <div className="w-full md:w-48">
              <input
                type="text"
                aria-label={`Dosis obat ${index + 1}`}
                placeholder="Dosis (cth: 3x1 sesudah makan)"
                value={med.dosage}
                onChange={(e) => onChange(index, 'dosage', e.target.value)}
                className="w-full bg-surface-card border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main focus:outline-hidden focus:border-primary-500"
              />
            </div>

            <div className="w-full md:w-24">
              <input
                type="number"
                aria-label={`Jumlah obat ${index + 1}`}
                min={1}
                placeholder="Jumlah"
                value={med.quantity}
                onChange={(e) =>
                  onChange(index, 'quantity', parseInt(e.target.value, 10) || 1)
                }
                className="w-full bg-surface-card border border-surface-border rounded-control px-3 py-1.5 text-xs text-text-main text-center focus:outline-hidden focus:border-primary-500"
              />
            </div>

            {medicines.length > 1 && (
              <button
                type="button"
                aria-label={`Hapus obat ${index + 1}`}
                onClick={() => onRemove(index)}
                className="p-1.5 text-text-muted hover:text-danger-600 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
