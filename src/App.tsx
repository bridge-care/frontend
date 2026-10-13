import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StatCard } from '@/components/ui/StatCard';
import { Modal } from '@/components/ui/Modal';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { Activity, Users, Truck, Stethoscope, Plus } from 'lucide-react';

interface MockServiceOrder {
  id: string;
  patientName: string;
  serviceType: string;
  status: 'CONFIRMED' | 'PENDING_PAYMENT' | 'IN_TRANSIT' | 'REQUIRES_REFUND';
  amount: string;
}

const mockOrders: MockServiceOrder[] = [
  {
    id: 'ORD-101',
    patientName: 'Budi Santoso',
    serviceType: 'Home Care Fisioterapi (60 Menit)',
    status: 'CONFIRMED',
    amount: 'Rp 250.000',
  },
  {
    id: 'ORD-102',
    patientName: 'Siti Rahmawati',
    serviceType: 'Telekonsultasi Dokter Spesialis',
    status: 'IN_TRANSIT',
    amount: 'Rp 150.000',
  },
  {
    id: 'ORD-103',
    patientName: 'Agus Wijaya',
    serviceType: 'Layanan Ambulans Tanggap Darurat',
    status: 'PENDING_PAYMENT',
    amount: 'Rp 500.000',
  },
];

const columns: ColumnDef<MockServiceOrder>[] = [
  { header: 'No. Pesanan', accessorKey: 'id', width: '120px' },
  { header: 'Nama Pasien', accessorKey: 'patientName' },
  { header: 'Jenis Layanan', accessorKey: 'serviceType' },
  {
    header: 'Status',
    cell: (item) => <StatusBadge status={item.status} />,
  },
  { header: 'Tarif', accessorKey: 'amount', align: 'right' },
];

export function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [patientName, setPatientName] = useState('');

  return (
    <div className="min-h-screen bg-surface-bg text-text-main flex flex-col">
      <header className="h-16 border-b border-surface-border bg-surface-card px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-control bg-primary-600 text-white flex items-center justify-center font-bold text-lg">
            B
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">Bridge Care</h1>
            <p className="text-xs text-text-muted">
              Platform Layanan Terpadu Medis & Logistik
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIsModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Pesan Layanan
          </Button>
          <Button size="sm" variant="primary">
            Masuk Akun
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight">
            Konsol Kendali Operasional
          </h2>
          <p className="text-sm text-text-muted">
            Status pemantauan terintegrasi layanan home care, telekonsultasi dokter, dan
            armada ambulans.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Kunjungan Hari Ini"
            value="48"
            subValue="Home care nakes terdaftar"
            trend={{ value: '+12% dibanding kemarin', direction: 'up' }}
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            title="Sesi Telekonsultasi"
            value="19"
            subValue="Koneksi real-time aktif"
            trend={{ value: '+5% sesi baru', direction: 'up' }}
            icon={<Stethoscope className="w-5 h-5" />}
          />
          <StatCard
            title="Armada Siaga"
            value="8 / 10"
            subValue="Unit ambulans terdekat"
            trend={{ value: '2 armada bertugas', direction: 'neutral' }}
            icon={<Truck className="w-5 h-5" />}
          />
          <StatCard
            title="Tingkat Respons"
            value="99.4%"
            subValue="SLA penjemputan darurat"
            trend={{ value: '+0.2% optimalitas', direction: 'up' }}
            icon={<Activity className="w-5 h-5" />}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold tracking-tight">
              Daftar Aktivitas Terkini
            </h3>
          </div>
          <DataTable data={mockOrders} columns={columns} totalItems={mockOrders.length} />
        </div>
      </main>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Formulir Pemesanan Layanan Cepat"
        description="Lengkapi informasi pasien untuk reservasi home care atau ambulans."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" size="sm" onClick={() => setIsModalOpen(false)}>
              Lanjutkan Pembayaran
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            id="modal-patient"
            label="Nama Lengkap Pasien"
            placeholder="Contoh: Budi Santoso"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            required
          />
          <Input
            id="modal-phone"
            label="Nomor Kontak WhatsApp"
            placeholder="081234567890"
            required
          />
        </div>
      </Modal>
    </div>
  );
}
export default App;
