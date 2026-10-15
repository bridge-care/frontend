import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';

import { LoginPage, RegisterPage } from '@/features/auth';
import {
  ServiceCatalogPage,
  ProviderDirectory,
  SlotBookingWizard,
  type BookingCreatedResult,
} from '@/features/booking';
import { PaymentModal, BillingHistoryPage } from '@/features/payment';
import {
  DoctorConsultationSchedule,
  ConsultationRoom,
  MedicalPrescriptionForm,
} from '@/features/consultation';

import {
  Activity,
  Users,
  Truck,
  Stethoscope,
  CalendarCheck,
  History,
  LogIn,
  LogOut,
  UserCheck,
} from 'lucide-react';

type ActiveTab =
  | 'overview'
  | 'wizard'
  | 'catalog'
  | 'providers'
  | 'consultation'
  | 'room'
  | 'prescription'
  | 'history'
  | 'login'
  | 'register';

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
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [activeBooking, setActiveBooking] = useState<BookingCreatedResult | null>(null);
  const [activeConsultationId, setActiveConsultationId] = useState<string | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const { user, isAuthenticated, clearAuth } = useAuthStore();

  const handleBookingSuccess = (result: BookingCreatedResult) => {
    setActiveBooking(result);
    setIsPaymentModalOpen(true);
    queryClient.invalidateQueries({ queryKey: ['myBookings'] });
  };

  const handlePaymentSettled = () => {
    queryClient.invalidateQueries({ queryKey: ['myBookings'] });
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    clearAuth();
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen bg-surface-bg text-text-main flex flex-col font-sans">
      <header className="h-16 border-b border-surface-border bg-surface-card px-6 flex items-center justify-between sticky top-0 z-40 shadow-xs">
        <div className="flex items-center gap-6">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => setActiveTab('overview')}
          >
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

          <nav className="hidden lg:flex items-center gap-1 text-xs">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'overview'
                  ? 'bg-surface-bg text-primary-700 font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              Konsol Kendali
            </button>
            <button
              onClick={() => setActiveTab('wizard')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'wizard'
                  ? 'bg-surface-bg text-primary-700 font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              Reservasi Home Care
            </button>
            <button
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'catalog'
                  ? 'bg-surface-bg text-primary-700 font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              Katalog Tindakan
            </button>
            <button
              onClick={() => setActiveTab('providers')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'providers'
                  ? 'bg-surface-bg text-primary-700 font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              Direktori Nakes
            </button>
            <button
              onClick={() => setActiveTab('consultation')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'consultation' || activeTab === 'room'
                  ? 'bg-surface-bg text-primary-700 font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              Telekonsultasi Dokter
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'history'
                  ? 'bg-surface-bg text-primary-700 font-semibold'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              Riwayat Pesanan
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <span className="text-xs font-bold block">{user.fullName}</span>
                <span className="text-[10px] text-primary-700 uppercase tracking-wider font-semibold">
                  {user.role}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleLogout}
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
              >
                Keluar
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setActiveTab('login')}
                leftIcon={<LogIn className="w-3.5 h-3.5" />}
              >
                Masuk
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setActiveTab('register')}
                leftIcon={<UserCheck className="w-3.5 h-3.5" />}
              >
                Daftar Akun
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Konsol Kendali Operasional
                </h2>
                <p className="text-sm text-text-muted">
                  Status pemantauan terintegrasi layanan home care, telekonsultasi dokter,
                  dan armada ambulans.
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  onClick={() => setActiveTab('wizard')}
                  leftIcon={<CalendarCheck className="w-4 h-4" />}
                >
                  Mulai Reservasi Paramedis
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setActiveTab('history')}
                  leftIcon={<History className="w-4 h-4" />}
                >
                  Lihat Riwayat Tagihan
                </Button>
              </div>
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
                  Aktivitas Kunjungan Terkini
                </h3>
              </div>
              <DataTable
                data={mockOrders}
                columns={columns}
                totalItems={mockOrders.length}
              />
            </div>
          </div>
        )}

        {activeTab === 'wizard' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-surface-border">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Wizard Reservasi Home Care
                </h2>
                <p className="text-xs text-text-muted">
                  Pilih tindakan medis, jadwalkan slot paramedis, dan kunci pesanan via
                  Redis soft-lock
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveTab('overview')}>
                Kembali ke Beranda
              </Button>
            </div>
            <SlotBookingWizard
              onBookingSuccess={handleBookingSuccess}
              onCancel={() => setActiveTab('overview')}
            />
          </div>
        )}

        {activeTab === 'catalog' && (
          <div className="space-y-4">
            <ServiceCatalogPage onSelectService={() => setActiveTab('wizard')} />
          </div>
        )}

        {activeTab === 'providers' && (
          <div className="space-y-4">
            <ProviderDirectory onSelectProvider={() => setActiveTab('wizard')} />
          </div>
        )}

        {activeTab === 'consultation' && (
          <div className="space-y-4">
            <DoctorConsultationSchedule
              onJoinRoom={(id) => {
                setActiveConsultationId(id);
                setActiveTab('room');
              }}
              onInitiatePayment={(paymentDetails) => {
                setActiveBooking({
                  id: paymentDetails.consultationId,
                  bookingCode: paymentDetails.orderId,
                  totalPrice: paymentDetails.amount,
                  paymentDetails: {
                    orderId: paymentDetails.orderId,
                    snapToken: paymentDetails.snapToken,
                    redirectUrl: '',
                  },
                });
                setIsPaymentModalOpen(true);
              }}
            />
          </div>
        )}

        {activeTab === 'room' && activeConsultationId && (
          <div className="space-y-4">
            <ConsultationRoom
              consultationId={activeConsultationId}
              onLeaveRoom={() => setActiveTab('consultation')}
              onOpenPrescriptionForm={() => setActiveTab('prescription')}
            />
          </div>
        )}

        {activeTab === 'prescription' && activeConsultationId && (
          <div className="space-y-4">
            <MedicalPrescriptionForm
              consultationId={activeConsultationId}
              onSuccess={() => setActiveTab('consultation')}
              onCancel={() => setActiveTab('consultation')}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4">
            <BillingHistoryPage />
          </div>
        )}

        {activeTab === 'login' && (
          <div className="py-6">
            <LoginPage
              onSuccess={() => setActiveTab('wizard')}
              onSwitchToRegister={() => setActiveTab('register')}
            />
          </div>
        )}

        {activeTab === 'register' && (
          <div className="py-6">
            <RegisterPage
              onSuccess={() => setActiveTab('login')}
              onSwitchToLogin={() => setActiveTab('login')}
            />
          </div>
        )}
      </main>

      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        booking={activeBooking}
        onPaymentSettled={handlePaymentSettled}
      />
    </div>
  );
}
export default App;
