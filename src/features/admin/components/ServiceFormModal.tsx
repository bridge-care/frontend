import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { parseWholeRupiah, wholeRupiahMessage } from '@/lib/rupiah';
import type { ServiceCatalogItem } from '@/features/booking/types';
import type { AdminUpsertServicePayload } from '../types';

interface ServiceFormModalProps {
  isOpen: boolean;
  editingItem: ServiceCatalogItem | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: AdminUpsertServicePayload) => void;
}

export function ServiceFormModal({
  isOpen,
  editingItem,
  isSaving,
  onClose,
  onSubmit,
}: ServiceFormModalProps) {
  const [serviceName, setServiceName] = useState(editingItem?.service_name || '');
  const [category, setCategory] = useState(editingItem?.category || 'Nursing');
  const [description, setDescription] = useState(editingItem?.description || '');
  const [baseRate, setBaseRate] = useState(
    editingItem ? String(editingItem.base_rate) : ''
  );
  const [rateError, setRateError] = useState('');
  const [isActive, setIsActive] = useState(editingItem ? editingItem.is_active : true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const rate = parseWholeRupiah(baseRate);
    if (rate === null) {
      setRateError(wholeRupiahMessage);
      return;
    }
    onSubmit({
      service_name: serviceName.trim(),
      category: category.trim(),
      description: description.trim(),
      base_rate: rate,
      is_active: isActive,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingItem ? 'Ubah Layanan Medis' : 'Tambah Layanan Baru'}
      footer={
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Batal
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="admin-svc-name"
          label="Nama Layanan"
          value={serviceName}
          onChange={(e) => setServiceName(e.target.value)}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="admin-svc-category"
            label="Kategori"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          />
          <Input
            id="admin-svc-rate"
            inputMode="numeric"
            label="Tarif Dasar (Rp)"
            aria-required="true"
            aria-invalid={Boolean(rateError)}
            value={baseRate}
            error={rateError}
            onChange={(e) => {
              setBaseRate(e.target.value);
              setRateError('');
            }}
          />
        </div>
        <Textarea
          id="admin-svc-desc"
          label="Deskripsi Layanan"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
        <label className="text-xs flex items-center gap-2 text-text-main">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Tampilkan sebagai layanan aktif
        </label>

        <Button type="submit" variant="primary" className="w-full" isLoading={isSaving}>
          Simpan Data Layanan
        </Button>
      </form>
    </Modal>
  );
}
