import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LocateFixed, Navigation } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError } from '@/lib/apiClient';
import { useIdempotentMutation } from '@/lib/idempotency';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import { createAmbulanceRequest, listAmbulanceRequests } from './api';
import { AmbulanceMap } from './components/AmbulanceMap';
import { EmergencyRequestButton } from './components/EmergencyRequestButton';
import { DEFAULT_DKI_SERVICE_POLYGON, isPointInPolygon } from './constants';
import type { CreateAmbulancePayload } from './types';

export function EmergencyRequestPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [pickupAddress, setPickupAddress] = useState('');
  const [hospitalName, setHospitalName] = useState('RSUPN Dr. Cipto Mangunkusumo');
  const [latitude, setLatitude] = useState('-6.2088');
  const [longitude, setLongitude] = useState('106.8456');
  const [geoMessage, setGeoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();

  const recentQuery = useQuery({
    queryKey: ['myAmbulanceRequests', userId],
    queryFn: () => listAmbulanceRequests({ limit: 5 }),
  });

  const { execute: executeDispatch, resetKey } = useIdempotentMutation(
    (payload: CreateAmbulancePayload, idempotencyKey: string) =>
      createAmbulanceRequest(payload, idempotencyKey)
  );

  const parsedLat = Number(latitude);
  const parsedLng = Number(longitude);
  const coordsValid = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);
  const inCoverage =
    coordsValid && isPointInPolygon(parsedLat, parsedLng, DEFAULT_DKI_SERVICE_POLYGON);

  const handleUseLocation = () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Geolokasi tidak tersedia pada peramban ini.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setGeoMessage('Koordinat GPS saat ini berhasil diisi.');
      },
      () => {
        setGeoMessage('Izin lokasi ditolak; pilih titik pada peta atau isi manual.');
      }
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!coordsValid) {
      setErrorMessage('Koordinat jemput wajib berupa angka valid.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage('');
    setCorrelationId(undefined);

    try {
      const created = await executeDispatch({
        pickup_address: pickupAddress.trim(),
        pickup_latitude: parsedLat,
        pickup_longitude: parsedLng,
        destination_hospital_name: hospitalName.trim() || undefined,
        destination_latitude: -6.1976,
        destination_longitude: 106.8469,
      });
      void queryClient.invalidateQueries({ queryKey: ['myAmbulanceRequests'] });
      navigate(`/ambulance/tracking/${created.request_id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.statusCode === 409 || err.statusCode === 422) {
          resetKey();
        }
        setErrorMessage(err.message);
        setCorrelationId(err.requestId);
      } else {
        setErrorMessage('Gagal mengirim permintaan ambulans darurat.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Panggilan Ambulans Darurat
        </h1>
        <p className="text-xs text-text-muted">
          Tentukan titik penjemputan dalam zona layanan DKI Jakarta untuk penugasan armada
          otomatis
        </p>
      </div>

      {errorMessage && (
        <ErrorState
          title="Kendala Panggilan Ambulans"
          description={errorMessage}
          requestId={correlationId}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <AmbulanceMap
            pickupLocation={
              coordsValid ? { latitude: parsedLat, longitude: parsedLng } : null
            }
            hospitalLocation={{
              latitude: -6.1976,
              longitude: 106.8469,
              label: hospitalName || 'RS Tujuan',
            }}
            coveragePolygon={DEFAULT_DKI_SERVICE_POLYGON}
            onMapClick={(lat, lng) => {
              setLatitude(lat.toFixed(6));
              setLongitude(lng.toFixed(6));
            }}
            heightClassName="h-96"
          />
          <p
            className={`text-xs font-medium ${inCoverage ? 'text-success-700' : 'text-danger-600'}`}
          >
            {inCoverage
              ? 'Titik jemput berada dalam poligon layanan operasional DKI Jakarta.'
              : 'Koordinat berada di luar area poligon layanan DKI Jakarta.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-surface-card border border-surface-border rounded-card p-5 space-y-4 shadow-xs"
        >
          <Textarea
            id="ambulance-pickup-address"
            label="Alamat Lengkap Penjemputan"
            placeholder="Jalan, patokan lokasi pasien, lantai atau nomor unit"
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            rows={3}
            required
          />

          <Input
            id="ambulance-hospital"
            label="Rumah Sakit Tujuan"
            value={hospitalName}
            onChange={(e) => setHospitalName(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="ambulance-lat"
              type="number"
              step="any"
              label="Lintang Jemput"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              required
            />
            <Input
              id="ambulance-lng"
              type="number"
              step="any"
              label="Bujur Jemput"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              required
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUseLocation}
            leftIcon={<LocateFixed className="w-4 h-4" />}
          >
            Gunakan Lokasi Saat Ini
          </Button>
          {geoMessage && <p className="text-xs text-text-muted">{geoMessage}</p>}

          <EmergencyRequestButton isLoading={isSubmitting} />
        </form>
      </div>

      {recentQuery.data && recentQuery.data.data.length > 0 && (
        <div className="bg-surface-card border border-surface-border rounded-card p-5 space-y-3">
          <h2 className="text-base font-bold text-text-main">
            Riwayat Panggilan Ambulans Terkini
          </h2>
          <div className="space-y-2">
            {recentQuery.data.data.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-control bg-surface-bg border border-surface-border text-xs"
              >
                <div>
                  <span className="font-mono font-bold mr-2">{req.request_code}</span>
                  <span className="text-text-muted">{req.pickup_address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={(req.status as SystemStatus) || 'SEARCHING_FLEET'}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/ambulance/tracking/${req.id}`)}
                    leftIcon={<Navigation className="w-3.5 h-3.5" />}
                  >
                    Lacak
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
export default EmergencyRequestPage;
