import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import type { AmbulanceFleetStatus } from '@/features/ambulance/types';
import type { AdminCreateFleetPayload } from '../types';

interface FleetFormModalProps {
  isOpen: boolean;
  editingFleet: AmbulanceFleetStatus | null;
  knownDrivers: Array<{ id: string; name: string }>;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: AdminCreateFleetPayload & { is_active?: boolean }) => void;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const statusOptions = [
  { value: 'AVAILABLE', label: 'Tersedia (AVAILABLE)' },
  { value: 'MAINTENANCE', label: 'Perawatan (MAINTENANCE)' },
  { value: 'OFF_DUTY', label: 'Tidak Bertugas (OFF_DUTY)' },
];

export function FleetFormModal({
  isOpen,
  editingFleet,
  knownDrivers,
  isSaving,
  onClose,
  onSubmit,
}: FleetFormModalProps) {
  const [plate, setPlate] = useState(editingFleet?.vehicle_plate_number || '');
  const [modelName, setModelName] = useState(editingFleet?.model_name || '');
  const [driverId, setDriverId] = useState(editingFleet?.driver_id || '');
  const [operationalStatus, setOperationalStatus] = useState<
    'AVAILABLE' | 'MAINTENANCE' | 'OFF_DUTY'
  >(
    (editingFleet?.operational_status as 'AVAILABLE' | 'MAINTENANCE' | 'OFF_DUTY') ||
      'AVAILABLE'
  );
  const [driverError, setDriverError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedDriver = driverId.trim();
    if (!UUID_PATTERN.test(trimmedDriver)) {
      setDriverError('UUID pengemudi tidak valid.');
      return;
    }
    setDriverError('');
    onSubmit({
      vehicle_plate_number: plate.trim(),
      model_name: modelName.trim(),
      driver_id: trimmedDriver,
      operational_status: operationalStatus,
      latitude: editingFleet?.latitude ?? -6.2088,
      longitude: editingFleet?.longitude ?? 106.8456,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingFleet ? 'Ubah Unit Armada' : 'Tambah Armada Ambulans'}
      footer={
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Batal
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="fleet-plate"
            label="Pelat Nomor"
            placeholder="B 9123 BC"
            value={plate}
            onChange={(e) => setPlate(e.target.value)}
            required
          />
          <Input
            id="fleet-model"
            label="Model Kendaraan"
            placeholder="Toyota HiAce ICU"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            required
          />
        </div>

        {knownDrivers.length > 0 && (
          <Select
            id="fleet-driver-pick"
            label="Pilih Cepat Pengemudi Terdaftar"
            placeholder="Pilih dari daftar pengemudi..."
            options={knownDrivers.map((d) => ({
              value: d.id,
              label: `${d.name} (${d.id.slice(0, 8)})`,
            }))}
            value={knownDrivers.some((d) => d.id === driverId) ? driverId : ''}
            onChange={(e) => {
              if (e.target.value) {
                setDriverId(e.target.value);
                setDriverError('');
              }
            }}
          />
        )}

        <Input
          id="fleet-driver-uuid"
          label="ID Pengemudi (UUID)"
          placeholder="00000000-0000-0000-0000-000000000004"
          value={driverId}
          error={driverError}
          onChange={(e) => setDriverId(e.target.value)}
          required
        />

        <Select
          id="fleet-op-status"
          label="Status Operasional"
          options={statusOptions}
          value={operationalStatus}
          onChange={(e) =>
            setOperationalStatus(
              e.target.value as 'AVAILABLE' | 'MAINTENANCE' | 'OFF_DUTY'
            )
          }
        />

        <Button type="submit" variant="primary" className="w-full" isLoading={isSaving}>
          Simpan Unit Armada
        </Button>
      </form>
    </Modal>
  );
}
