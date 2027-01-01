import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { AmbulanceTrackingPage } from './AmbulanceTrackingPage';
import { EmergencyRequestPage } from './EmergencyRequestPage';
import { DEFAULT_DKI_SERVICE_POLYGON, isPointInPolygon } from './constants';
import {
  createAmbulanceRequest,
  getAmbulanceRequestDetail,
  listAmbulanceRequests,
  updateAmbulanceStatus,
} from './api';
import type {
  AmbulanceLocationEvent,
  AmbulanceRequestDetail,
  AmbulanceStatusEvent,
} from './types';

const mockNavigate = vi.fn();
let capturedLocationHandler: ((ev: AmbulanceLocationEvent) => void) | undefined;
let capturedStatusHandler: ((ev: AmbulanceStatusEvent) => void) | undefined;
let socketConnected = true;

vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('./api', () => ({
  createAmbulanceRequest: vi.fn(),
  listAmbulanceRequests: vi.fn(),
  getAmbulanceRequestDetail: vi.fn(),
  updateAmbulanceStatus: vi.fn(),
  requestAmbulanceWsTicket: vi.fn(),
}));

vi.mock('./components/AmbulanceMap', () => ({
  AmbulanceMap: ({
    etaMinutes,
    onMapClick,
  }: {
    etaMinutes?: number | null;
    onMapClick?: (lat: number, lng: number) => void;
  }) => (
    <div data-testid="mock-map">
      {etaMinutes !== null && etaMinutes !== undefined && <span>ETA {etaMinutes}</span>}
      {onMapClick && (
        <button type="button" onClick={() => onMapClick(-6.215, 106.825)}>
          Pilih Titik Peta
        </button>
      )}
    </div>
  ),
}));

vi.mock('./useAmbulanceSocket', () => ({
  useAmbulanceSocket: (opts: {
    onLocationUpdated?: (ev: AmbulanceLocationEvent) => void;
    onStatusUpdated?: (ev: AmbulanceStatusEvent) => void;
  }) => {
    capturedLocationHandler = opts.onLocationUpdated;
    capturedStatusHandler = opts.onStatusUpdated;
    return { isConnected: socketConnected, isReconnecting: false, error: null };
  },
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    ),
  });
}

describe('EmergencyRequestPage & AmbulanceTrackingPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    useAuthStore.getState().setSession(
      {
        id: 'pat-1',
        email: 'patient@example.com',
        full_name: 'Pasien',
        role: 'PATIENT',
        is_verified: true,
      },
      'test-token'
    );
    socketConnected = true;
    capturedLocationHandler = undefined;
    capturedStatusHandler = undefined;
  });

  it('memvalidasi koordinat dalam dan luar poligon DKI Jakarta', () => {
    expect(isPointInPolygon(-6.2088, 106.8456, DEFAULT_DKI_SERVICE_POLYGON)).toBe(true);
    expect(isPointInPolygon(-6.9175, 107.6191, DEFAULT_DKI_SERVICE_POLYGON)).toBe(false);
  });

  it('mengirim panggilan ambulans dengan Idempotency-Key dan menampilkan galat berkorelasi', async () => {
    const user = userEvent.setup();
    vi.mocked(listAmbulanceRequests).mockResolvedValue({
      data: [
        {
          id: 'old-1',
          request_code: 'AMB-OLD',
          patient_id: 'pat-1',
          status: 'COMPLETED',
          pickup_address: 'Jl. Merdeka 1',
          pickup_latitude: -6.2,
          pickup_longitude: 106.84,
          total_fare: '180000',
          created_at: '2026-12-01T10:00:00Z',
          updated_at: '2026-12-01T10:30:00Z',
        },
      ],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-1',
        page: 1,
        limit: 5,
        total_records: 1,
        total_pages: 1,
      },
    });
    vi.mocked(createAmbulanceRequest)
      .mockRejectedValueOnce(
        new ApiError({
          statusCode: 409,
          code: 'CONFLICT',
          message: 'Armada sedang sibuk',
          requestId: 'req-err-amb',
        })
      )
      .mockResolvedValueOnce({
        request_id: 'amb-new-1',
        request_code: 'AMB-NEW',
        status: 'FLEET_ASSIGNED',
      });

    renderWithClient(<EmergencyRequestPage />);
    expect(await screen.findByText('AMB-OLD')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pilih Titik Peta' }));
    await user.type(
      screen.getByLabelText(/Alamat Lengkap Penjemputan/i),
      'Jl. Sudirman No. 10'
    );
    await user.click(screen.getByRole('button', { name: /Panggil Ambulans Darurat/i }));

    expect(await screen.findByText('Armada sedang sibuk')).toBeInTheDocument();
    expect(screen.getByText(/req-err-/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Panggil Ambulans Darurat/i }));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/ambulance/tracking/amb-new-1');
    });

    const firstKey = vi.mocked(createAmbulanceRequest).mock.calls[0][1];
    const secondKey = vi.mocked(createAmbulanceRequest).mock.calls[1][1];
    expect(firstKey).toBeTruthy();
    expect(secondKey).toBeTruthy();
    expect(firstKey).not.toBe(secondKey);
  });

  it('memperbarui posisi, status, pembatalan, dan pembayaran pasca-layanan pada pelacakan', async () => {
    const user = userEvent.setup();
    const detail = {
      request_id: 'amb-1',
      request_code: 'AMB-001',
      status: 'FLEET_ASSIGNED',
      pickup_address: 'Jl. Thamrin No. 5',
      pickup_latitude: -6.19,
      pickup_longitude: 106.82,
      total_fare: '0',
      fleet: {
        fleet_id: 'flt-1',
        vehicle_plate_number: 'B 911 BC',
        driver_name: 'Agus',
        driver_phone: '08123456789',
        current_latitude: -6.2,
        current_longitude: 106.83,
        estimated_arrival_minutes: 9,
      },
      created_at: '2026-12-01T10:00:00Z',
    };
    vi.mocked(getAmbulanceRequestDetail).mockResolvedValue(detail);
    vi.mocked(updateAmbulanceStatus).mockResolvedValue({
      request_id: 'amb-1',
      previous_status: 'FLEET_ASSIGNED',
      current_status: 'CANCELLED',
      total_fare: '0',
    });

    renderWithClient(<AmbulanceTrackingPage requestId="amb-1" />);
    expect(await screen.findByText('Pelacakan Ambulans AMB-001')).toBeInTheDocument();
    expect(screen.getByText('B 911 BC')).toBeInTheDocument();
    expect(screen.getByText('ETA 9')).toBeInTheDocument();

    act(() => {
      capturedLocationHandler?.({
        request_id: 'amb-1',
        fleet_id: 'flt-1',
        latitude: -6.195,
        longitude: 106.822,
        estimated_arrival_minutes: 3,
        status: 'EN_ROUTE_PICKUP',
        recorded_at: '2026-12-01T10:05:00Z',
      });
    });
    expect(await screen.findByText('ETA 3')).toBeInTheDocument();

    const fetchInvoice = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValue(new ApiError({ statusCode: 404, message: 'Not found' }));
    vi.mocked(getAmbulanceRequestDetail).mockResolvedValue({
      ...detail,
      status: 'ARRIVED_HOSPITAL',
      total_fare: '185000',
    });
    act(() => {
      capturedStatusHandler?.({
        request_id: 'amb-1',
        previous_status: 'FLEET_ASSIGNED',
        current_status: 'ARRIVED_HOSPITAL',
        total_fare: '185000',
        payment_details: null,
      });
    });
    expect(await screen.findByText('Tagihan ambulans sedang disiapkan.')).toBeVisible();
    await waitFor(() =>
      expect(fetchInvoice).toHaveBeenCalledWith(
        '/api/v1/payments/ORDER-AMB-001',
        expect.objectContaining({ maxRetries: 0 })
      )
    );
    expect(
      screen.queryByRole('button', { name: /Bayar Tagihan Ambulans/i })
    ).not.toBeInTheDocument();

    act(() => {
      capturedStatusHandler?.({
        request_id: 'amb-1',
        previous_status: 'ARRIVED_HOSPITAL',
        current_status: 'ARRIVED_HOSPITAL',
        total_fare: '185000',
        payment_details: {
          order_id: 'ORDER-AMB-1',
          gross_amount: '185000',
          snap_token: 'snap-amb-1',
          redirect_url: 'https://sandbox.midtrans.com/pay/amb-1',
        },
      });
    });
    expect(
      await screen.findByText(/Total Tarif Ambulans: Rp 185\.000/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Lihat Tagihan Ambulans/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Lihat di Riwayat Tagihan/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/billing');
  });

  it('membaca status HTTP saat tersambung kembali dan memisahkan data permintaan A dan B', async () => {
    const detail = {
      request_id: 'a',
      request_code: 'AMB-A',
      status: 'EN_ROUTE_HOSPITAL',
      pickup_address: 'Jl. A',
      pickup_latitude: -6.2,
      pickup_longitude: 106.8,
      total_fare: '0',
      created_at: '2026-01-01T00:00:00Z',
    };
    let arrived = false;
    vi.mocked(getAmbulanceRequestDetail).mockImplementation(async (id) =>
      id === 'a'
        ? { ...detail, status: arrived ? 'ARRIVED_HOSPITAL' : detail.status }
        : { ...detail, request_id: 'b', request_code: 'AMB-B', status: 'FLEET_ASSIGNED' }
    );
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      order_id: 'ORDER-AMB-A',
      service_type: 'AMBULANCE',
      target_status: 'ARRIVED_HOSPITAL',
      transaction_status: 'pending',
      payment_token: 'mock',
      gross_amount: 180000,
      expiry_time: new Date(Date.now() - 1_000).toISOString(),
    });
    const view = renderWithClient(<AmbulanceTrackingPage requestId="a" />);
    expect(await screen.findByText('Menuju Rumah Sakit')).toBeVisible();
    socketConnected = false;
    view.rerender(<AmbulanceTrackingPage requestId="a" />);
    arrived = true;
    socketConnected = true;
    view.rerender(<AmbulanceTrackingPage requestId="a" />);
    expect(
      await screen.findByRole('button', { name: 'Lihat Tagihan Ambulans' })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Bayar Tagihan Ambulans' })
    ).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
    act(() =>
      capturedStatusHandler?.({
        request_id: 'a',
        previous_status: 'ON_SCENE',
        current_status: 'EN_ROUTE_HOSPITAL',
        total_fare: '0',
      })
    );
    expect(screen.getByText('Tiba di Rumah Sakit')).toBeVisible();
    act(() =>
      capturedLocationHandler?.({
        request_id: 'a',
        fleet_id: 'f',
        latitude: -6.2,
        longitude: 106.8,
        status: 'ARRIVED_HOSPITAL',
        estimated_arrival_minutes: 3,
        recorded_at: '',
      })
    );
    expect(await screen.findByText('ETA 3')).toBeVisible();
    view.rerender(<AmbulanceTrackingPage requestId="b" />);
    expect(await screen.findByText('Pelacakan Ambulans AMB-B')).toBeVisible();
    act(() =>
      capturedStatusHandler?.({
        request_id: 'a',
        previous_status: 'FLEET_ASSIGNED',
        current_status: 'ARRIVED_HOSPITAL',
        total_fare: '180000',
        payment_details: {
          order_id: 'ORDER-AMB-A',
          gross_amount: 180000,
          snap_token: 'mock',
          redirect_url: '',
        },
      })
    );
    expect(screen.queryByText('ETA 3')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Tagihan Ambulans/i })
    ).not.toBeInTheDocument();
    expect(screen.getByText('Armada Ditugaskan')).toBeVisible();
  });

  it.each(['status', 'reconnect'])(
    'membaca ulang detail setelah %s mendahului jawaban GET pertama',
    async (trigger) => {
      const before = {
        request_id: 'amb-first',
        request_code: 'AMB-FIRST',
        status: 'EN_ROUTE_HOSPITAL',
        pickup_address: 'Jl. Uji',
        pickup_latitude: -6.2,
        pickup_longitude: 106.8,
        total_fare: '0',
        created_at: '',
      };
      let firstReply!: (detail: AmbulanceRequestDetail) => void;
      vi.mocked(getAmbulanceRequestDetail)
        .mockReturnValueOnce(
          new Promise((resolve) => {
            firstReply = resolve;
          })
        )
        .mockResolvedValue({ ...before, status: 'ARRIVED_HOSPITAL' });
      vi.spyOn(apiClient, 'get').mockResolvedValue({
        order_id: 'ORDER-AMB-FIRST',
        transaction_status: 'pending',
        target_status: 'ARRIVED_HOSPITAL',
        service_type: 'AMBULANCE',
        payment_token: 'mock-token',
      });
      const page = <AmbulanceTrackingPage requestId="amb-first" />;
      const view = renderWithClient(page);
      await waitFor(() => expect(getAmbulanceRequestDetail).toHaveBeenCalledTimes(1));
      if (trigger === 'reconnect') {
        socketConnected = false;
        view.rerender(<AmbulanceTrackingPage requestId="amb-first" />);
        socketConnected = true;
        view.rerender(<AmbulanceTrackingPage requestId="amb-first" />);
        expect(getAmbulanceRequestDetail).toHaveBeenCalledTimes(1);
      } else {
        act(() =>
          capturedStatusHandler?.({
            request_id: 'amb-first',
            previous_status: 'EN_ROUTE_HOSPITAL',
            current_status: 'ARRIVED_HOSPITAL',
            total_fare: '185000',
          })
        );
      }
      act(() => firstReply(before));
      expect(
        await screen.findByRole('button', { name: 'Bayar Tagihan Ambulans' })
      ).toBeVisible();
      expect(getAmbulanceRequestDetail).toHaveBeenCalledTimes(2);
    }
  );

  it('mengizinkan pembatalan sebelum menuju rumah sakit dan menangani gagal muat', async () => {
    const user = userEvent.setup();
    vi.mocked(getAmbulanceRequestDetail).mockResolvedValueOnce({
      request_id: 'amb-cancel',
      request_code: 'AMB-CNL',
      status: 'EN_ROUTE_PICKUP',
      pickup_address: 'Jl. Gatot Subroto',
      pickup_latitude: -6.22,
      pickup_longitude: 106.81,
      total_fare: '0',
      created_at: '2026-12-01T10:00:00Z',
    });
    vi.mocked(updateAmbulanceStatus).mockResolvedValueOnce({
      request_id: 'amb-cancel',
      previous_status: 'EN_ROUTE_PICKUP',
      current_status: 'CANCELLED',
      total_fare: '0',
    });

    const first = renderWithClient(<AmbulanceTrackingPage requestId="amb-cancel" />);
    await user.click(await screen.findByRole('button', { name: /Batalkan Panggilan/i }));
    await waitFor(() => {
      expect(updateAmbulanceStatus).toHaveBeenCalledWith('amb-cancel', 'CANCELLED');
    });
    first.unmount();

    vi.mocked(getAmbulanceRequestDetail).mockRejectedValueOnce(
      new ApiError({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Data tidak ditemukan',
        requestId: 'req-404',
      })
    );
    renderWithClient(<AmbulanceTrackingPage requestId="amb-missing" />);
    expect(await screen.findByText('Data tidak ditemukan')).toBeInTheDocument();
    expect(screen.getByText(/req-404/)).toBeInTheDocument();
  });
});
