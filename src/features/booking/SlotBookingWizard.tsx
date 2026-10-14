import { useState, useEffect, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiClient, ApiError } from '@/lib/apiClient';
import { ServiceCatalogPage, type ServiceCatalogItem } from './ServiceCatalogPage';
import { ProviderDirectory, type ProviderItem } from './ProviderDirectory';
import { Calendar, Clock, MapPin, AlertCircle, ShieldCheck } from 'lucide-react';

export interface BookingCreatedResult {
  booking_id: string;
  booking_code: string;
  status: string;
  total_price: number;
  lock_expires_at: string;
  payment_details: {
    order_id: string;
    snap_token: string;
    redirect_url: string;
  };
}

interface SlotBookingWizardProps {
  onBookingSuccess: (result: BookingCreatedResult) => void;
  onCancel?: () => void;
}

export function SlotBookingWizard({
  onBookingSuccess,
  onCancel,
}: SlotBookingWizardProps) {
  const [selectedService, setSelectedService] = useState<ServiceCatalogItem | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<ProviderItem | null>(null);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultDateStr = tomorrow.toISOString().split('T')[0];

  const [bookingDate, setBookingDate] = useState(defaultDateStr);
  const [startHour, setStartHour] = useState('09:00');
  const [durationHours, setDurationHours] = useState('2');
  const [serviceAddress, setServiceAddress] = useState(
    'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [activeLockExpiration, setActiveLockExpiration] = useState<Date | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (!activeLockExpiration) {
      return;
    }

    const interval = setInterval(() => {
      const diff = Math.floor((activeLockExpiration.getTime() - Date.now()) / 1000);
      if (diff <= 0) {
        setRemainingSeconds(0);
        clearInterval(interval);
      } else {
        setRemainingSeconds(diff);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeLockExpiration]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateTotalPrice = () => {
    if (!selectedProvider) {
      return 0;
    }
    const hours = parseInt(durationHours, 10) || 1;
    return selectedProvider.hourly_rate * hours;
  };

  const handleBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) {
      setErrorMessage('Pilih tenaga medis terlebih dahulu.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    const startDateTime = new Date(`${bookingDate}T${startHour}:00`);
    const hours = parseInt(durationHours, 10) || 1;
    const endDateTime = new Date(startDateTime.getTime() + hours * 60 * 60 * 1000);

    try {
      const result = await apiClient<BookingCreatedResult>('/v1/bookings', {
        method: 'POST',
        body: JSON.stringify({
          healthcare_provider_id: selectedProvider.provider_id,
          service_id: selectedService?.id,
          start_time: startDateTime.toISOString(),
          end_time: endDateTime.toISOString(),
          service_address: serviceAddress,
          service_latitude: -6.2088,
          service_longitude: 106.8456,
        }),
      });

      if (result.lock_expires_at) {
        setActiveLockExpiration(new Date(result.lock_expires_at));
      }

      onBookingSuccess(result);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.statusCode === 409) {
          setErrorMessage(
            'Slot waktu ini sedang dikunci atau telah dipesan oleh pasien lain. Silakan pilih jam atau tenaga medis yang berbeda.'
          );
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Gagal memproses pembuatan reservasi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {remainingSeconds !== null && remainingSeconds > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-600 animate-pulse" />
            <div>
              <h4 className="text-sm font-bold text-amber-900">
                Slot Waktu Dikunci Sementara (Redis Soft-Lock)
              </h4>
              <p className="text-xs text-amber-700">
                Selesaikan pembayaran sebelum batas waktu berakhir untuk mengunci jadwal
                secara permanen.
              </p>
            </div>
          </div>
          <div className="font-mono text-lg font-black text-amber-700 px-3 py-1 bg-amber-100 rounded-lg">
            {formatTimer(remainingSeconds)}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-danger-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-danger-900">Kendala Reservasi</h4>
            <p className="text-xs">{errorMessage}</p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <ServiceCatalogPage
          onSelectService={(s) => setSelectedService(s)}
          selectedServiceId={selectedService?.id}
        />
      </div>

      <div className="space-y-4 pt-4 border-t border-surface-border">
        <ProviderDirectory
          onSelectProvider={(p) => setSelectedProvider(p)}
          selectedProviderId={selectedProvider?.provider_id}
          specializationFilter={selectedService?.category}
        />
      </div>

      {selectedProvider && (
        <div className="p-6 rounded-xl border border-primary-200 bg-primary-50/20 space-y-4">
          <div className="flex items-center gap-2 text-primary-800">
            <ShieldCheck className="w-5 h-5 text-primary-600" />
            <h3 className="font-bold text-base">Detail Konfirmasi Jadwal & Lokasi</h3>
          </div>

          <form onSubmit={handleBookingSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Tanggal Kunjungan
                </label>
                <input
                  type="date"
                  className="w-full text-xs px-3 py-2 rounded-control border border-surface-border bg-surface-card"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  min={defaultDateStr}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Jam Mulai
                </label>
                <select
                  className="w-full text-xs px-3 py-2 rounded-control border border-surface-border bg-surface-card"
                  value={startHour}
                  onChange={(e) => setStartHour(e.target.value)}
                >
                  <option value="08:00">08:00 WIB</option>
                  <option value="09:00">09:00 WIB</option>
                  <option value="10:00">10:00 WIB</option>
                  <option value="13:00">13:00 WIB</option>
                  <option value="14:00">14:00 WIB</option>
                  <option value="15:00">15:00 WIB</option>
                  <option value="16:00">16:00 WIB</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-main">
                  Durasi Kunjungan
                </label>
                <select
                  className="w-full text-xs px-3 py-2 rounded-control border border-surface-border bg-surface-card"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                >
                  <option value="1">1 Jam (Tindakan Cepat)</option>
                  <option value="2">2 Jam (Tindakan Komprehensif)</option>
                  <option value="3">3 Jam</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Alamat Lengkap Pasien
              </label>
              <Input
                id="booking-address"
                placeholder="Jalan, No. Rumah, RT/RW, Kelurahan, Kecamatan"
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                required
              />
            </div>

            <div className="p-4 rounded-lg bg-surface-card border border-surface-border flex items-center justify-between">
              <div>
                <span className="text-xs text-text-muted block">
                  Estimasi Total Biaya
                </span>
                <span className="text-xl font-black text-primary-700">
                  Rp {calculateTotalPrice().toLocaleString('id-ID')}
                </span>
                <span className="text-[10px] text-text-muted block">
                  ({durationHours} jam x Rp{' '}
                  {selectedProvider.hourly_rate.toLocaleString('id-ID')})
                </span>
              </div>

              <div className="flex gap-2">
                {onCancel && (
                  <Button variant="ghost" type="button" onClick={onCancel}>
                    Batal
                  </Button>
                )}
                <Button variant="primary" type="submit" isLoading={isLoading}>
                  Kunci Slot & Lanjut Pembayaran
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
export default SlotBookingWizard;
