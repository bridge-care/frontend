import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, LocateFixed, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError } from '@/lib/apiClient';
import { useIdempotentMutation } from '@/lib/idempotency';
import { createBooking } from './api';
import { ProviderDirectory, type ProviderItem } from './ProviderDirectory';
import { ServiceCatalogPage, type ServiceCatalogItem } from './ServiceCatalogPage';
import { SlotPickerSection, type SelectedSlotRange } from './SlotPickerSection';
import type { BookingCreatedResult, CreateBookingPayload } from './types';

export type { BookingCreatedResult };

interface SlotBookingWizardProps {
  onBookingSuccess: (result: BookingCreatedResult) => void;
  onCancel?: () => void;
}

function getDefaultBookingDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SlotBookingWizard({
  onBookingSuccess,
  onCancel,
}: SlotBookingWizardProps) {
  const queryClient = useQueryClient();
  const minDate = getDefaultBookingDate();
  const [selectedService, setSelectedService] = useState<ServiceCatalogItem | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<ProviderItem | null>(null);
  const [bookingDate, setBookingDate] = useState(minDate);
  const [durationMinutes, setDurationMinutes] = useState<60 | 120>(120);
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotRange | null>(null);
  const [serviceAddress, setServiceAddress] = useState('');
  const [latitude, setLatitude] = useState('-6.2088');
  const [longitude, setLongitude] = useState('106.8456');
  const [geoNotice, setGeoNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();
  const [activeLockExpiration, setActiveLockExpiration] = useState<Date | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  const { execute: executeIdempotentBooking, resetKey } = useIdempotentMutation(
    (payload: CreateBookingPayload, idempotencyKey: string) =>
      createBooking(payload, idempotencyKey)
  );

  useEffect(() => {
    if (!activeLockExpiration) return;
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

  const estimatedTotal = selectedProvider
    ? selectedProvider.hourly_rate * (durationMinutes === 120 ? 2 : 1)
    : 0;

  const handleDetectLocation = () => {
    setGeoNotice('');
    if (!navigator.geolocation) {
      setGeoNotice('Peramban tidak mendukung geolokasi; isi koordinat secara manual.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setGeoNotice('Koordinat GPS perangkat berhasil dimuat.');
      },
      () => {
        setGeoNotice('Izin lokasi ditolak; silakan sesuaikan koordinat secara manual.');
      }
    );
  };

  const handleBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) {
      setErrorMessage('Pilih tenaga medis terlebih dahulu.');
      return;
    }
    if (!selectedSlot) {
      setErrorMessage('Pilih slot waktu kunjungan yang tersedia.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setCorrelationId(undefined);

    const parsedLat = Number(latitude);
    const parsedLng = Number(longitude);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setIsSubmitting(false);
      setErrorMessage('Koordinat lintang dan bujur wajib berupa angka valid.');
      return;
    }

    try {
      const result = await executeIdempotentBooking({
        healthcare_provider_id: selectedProvider.provider_id,
        service_id: selectedService?.id ?? null,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
        service_address: serviceAddress.trim(),
        service_latitude: parsedLat,
        service_longitude: parsedLng,
      });

      if (result.lock_expires_at) {
        const expDate = new Date(result.lock_expires_at);
        setActiveLockExpiration(expDate);
        setRemainingSeconds(
          Math.max(0, Math.floor((expDate.getTime() - Date.now()) / 1000))
        );
      }
      void queryClient.invalidateQueries({ queryKey: ['providerSlots'] });
      onBookingSuccess(result);
    } catch (err) {
      if (err instanceof ApiError) {
        if (
          (err.statusCode === 409 && err.code !== 'IDEMPOTENCY_CONFLICT') ||
          err.statusCode === 422
        ) {
          resetKey();
        }
        setCorrelationId(err.requestId);
        if (err.code === 'IDEMPOTENCY_CONFLICT') {
          setErrorMessage(
            'Permintaan sebelumnya masih diproses. Silakan coba lagi sebentar lagi.'
          );
        } else if (err.statusCode === 409) {
          setErrorMessage(
            'Slot waktu ini baru saja terkunci atau dipesan oleh pasien lain. Pilih jam atau tenaga medis lain tanpa mengulang pengisian formulir.'
          );
          void queryClient.invalidateQueries({ queryKey: ['providerSlots'] });
        } else if (err.statusCode === 503) {
          setErrorMessage(
            'Layanan sedang sibuk. Pesanan belum dibuat. Silakan coba lagi.'
          );
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Gagal memproses pembuatan reservasi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {remainingSeconds !== null && remainingSeconds > 0 && (
        <div
          role="status"
          className="p-4 rounded-card bg-warning-50 border border-warning-200 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-warning-600 animate-pulse" />
            <div>
              <h4 className="text-sm font-bold text-warning-900">
                Slot Waktu Dikunci Sementara
              </h4>
              <p className="text-xs text-warning-800">
                Selesaikan pembayaran sebelum hitung mundur habis agar jadwal terkunci.
              </p>
            </div>
          </div>
          <div className="font-mono text-lg font-black text-warning-800 px-3 py-1 bg-warning-100 rounded-control">
            {formatTimer(remainingSeconds)}
          </div>
        </div>
      )}

      {errorMessage && (
        <ErrorState
          title="Kendala Pembuatan Reservasi"
          description={errorMessage}
          requestId={correlationId}
        />
      )}

      <ServiceCatalogPage
        onSelectService={(s) => setSelectedService(s)}
        selectedServiceId={selectedService?.id}
      />

      <div className="pt-4 border-t border-surface-border">
        <ProviderDirectory
          onSelectProvider={(p) => {
            setSelectedProvider(p);
            setSelectedSlot(null);
          }}
          selectedProviderId={selectedProvider?.provider_id}
          specializationFilter={selectedService?.category}
        />
      </div>

      {selectedProvider && (
        <div className="p-6 rounded-card border border-primary-200 bg-primary-50/20 space-y-4">
          <div className="flex items-center gap-2 text-primary-800">
            <ShieldCheck className="w-5 h-5 text-primary-600" />
            <h3 className="font-bold text-base">
              Konfirmasi Jadwal & Alamat: {selectedProvider.full_name}
            </h3>
          </div>

          <form onSubmit={handleBookingSubmit} className="space-y-4">
            <SlotPickerSection
              providerId={selectedProvider.provider_id}
              bookingDate={bookingDate}
              minDate={minDate}
              durationMinutes={durationMinutes}
              selectedStartTime={selectedSlot?.start_time}
              onDateChange={setBookingDate}
              onDurationChange={setDurationMinutes}
              onSelectSlot={setSelectedSlot}
            />

            <Textarea
              id="booking-address"
              label="Alamat Lengkap Kunjungan"
              placeholder="Nama jalan, nomor rumah, patokan, kecamatan, dan kota"
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              rows={2}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <Input
                id="booking-latitude"
                type="number"
                step="any"
                label="Lintang (Latitude)"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
              />
              <Input
                id="booking-longitude"
                type="number"
                step="any"
                label="Bujur (Longitude)"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
              />
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleDetectLocation}
                leftIcon={<LocateFixed className="w-4 h-4" />}
              >
                Gunakan Lokasi Saat Ini
              </Button>
            </div>
            {geoNotice && <p className="text-xs text-text-muted">{geoNotice}</p>}

            <div className="p-4 rounded-control bg-surface-card border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-text-muted block">
                  Estimasi Total Biaya
                </span>
                <span className="text-xl font-black text-primary-700">
                  Rp {estimatedTotal.toLocaleString('id-ID')}
                </span>
                <span className="text-[11px] text-text-muted block">
                  {durationMinutes / 60} jam x Rp{' '}
                  {selectedProvider.hourly_rate.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="flex gap-2">
                {onCancel && (
                  <Button variant="ghost" type="button" onClick={onCancel}>
                    Batal
                  </Button>
                )}
                <Button variant="primary" type="submit" isLoading={isSubmitting}>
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
