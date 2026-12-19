import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { DispatcherRadarConsole } from './DispatcherRadarConsole';
import { DriverCompanionConsole } from './DriverCompanionConsole';
import {
  listAmbulanceFleets,
  listAmbulanceRequests,
  submitDriverLocation,
  updateAmbulanceStatus,
} from './api';
import type { AmbulanceLocationEvent } from './types';

let onRadarLocation: ((ev: AmbulanceLocationEvent) => void) | undefined;
let onRadarDispatch: (() => void) | undefined;

vi.mock('./api', () => ({
  listAmbulanceFleets: vi.fn(),
  listAmbulanceRequests: vi.fn(),
  submitDriverLocation: vi.fn(),
  updateAmbulanceStatus: vi.fn(),
  requestAmbulanceWsTicket: vi.fn(),
}));

vi.mock('./components/AmbulanceMap', () => ({
  AmbulanceMap: ({ fleets }: { fleets?: { id: string; label: string }[] }) => (
    <div data-testid="radar-map">
      {fleets?.map((f) => (
        <span key={f.id}>{f.label}</span>
      ))}
    </div>
  ),
}));

vi.mock('./useAmbulanceSocket', () => ({
  useAmbulanceSocket: (opts: {
    onLocationUpdated?: (ev: AmbulanceLocationEvent) => void;
    onDispatchCreated?: () => void;
  }) => {
    onRadarLocation = opts.onLocationUpdated;
    onRadarDispatch = opts.onDispatchCreated;
    return { isConnected: true, isReconnecting: false, error: null };
  },
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('DispatcherRadarConsole & DriverCompanionConsole', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    onRadarLocation = undefined;
    onRadarDispatch = undefined;
  });

  it('menampilkan radar armada, statistik siaga/bertugas, dan pembaruan posisi WS', async () => {
    vi.mocked(listAmbulanceFleets).mockResolvedValue([
      {
        id: 'flt-1',
        vehicle_plate_number: 'B 1001 AMB',
        model_name: 'HiAce',
        driver_id: 'drv-1',
        driver_name: 'Agus',
        operational_status: 'AVAILABLE',
        is_active: true,
        latitude: -6.2,
        longitude: 106.84,
      },
      {
        id: 'flt-2',
        vehicle_plate_number: 'B 1002 AMB',
        model_name: 'Sprinter',
        driver_id: 'drv-2',
        driver_name: 'Budi',
        operational_status: 'DISPATCHED',
        is_active: true,
        latitude: null,
        longitude: null,
      },
    ]);
    vi.mocked(listAmbulanceRequests).mockResolvedValue({
      data: [
        {
          id: 'r-1',
          request_code: 'AMB-01',
          patient_id: 'pat-1',
          status: 'FLEET_ASSIGNED',
          pickup_address: 'Jl. Asia Afrika',
          pickup_latitude: -6.22,
          pickup_longitude: 106.8,
          total_fare: '0',
          created_at: '2026-12-01T10:00:00Z',
          updated_at: '2026-12-01T10:00:00Z',
        },
      ],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-1',
        page: 1,
        limit: 10,
        total_records: 1,
        total_pages: 1,
      },
    });

    renderWithClient(<DispatcherRadarConsole />);
    expect(await screen.findByText('Radar Terhubung')).toBeInTheDocument();
    expect((await screen.findAllByText('B 1001 AMB')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Armada Siaga')).toBeInTheDocument();

    act(() => {
      onRadarLocation?.({
        request_id: 'r-1',
        fleet_id: 'flt-2',
        latitude: -6.21,
        longitude: 106.83,
        status: 'EN_ROUTE_PICKUP',
        recorded_at: '2026-12-01T10:05:00Z',
      });
    });
    expect(
      await screen.findByText('B 1002 AMB', { selector: 'span' })
    ).toBeInTheDocument();

    act(() => {
      onRadarDispatch?.();
    });
    await waitFor(() => {
      expect(listAmbulanceFleets).toHaveBeenCalledTimes(2);
    });
  });

  it('mengirim telemetri GPS, simulasi rute, transisi status, dan tagihan pasca-layanan', async () => {
    const user = userEvent.setup();
    vi.mocked(listAmbulanceRequests).mockResolvedValue({
      data: [
        {
          id: 'task-1',
          request_code: 'AMB-TASK-1',
          patient_id: 'pat-1',
          status: 'EN_ROUTE_HOSPITAL',
          pickup_address: 'Jl. Kuningan',
          pickup_latitude: -6.22,
          pickup_longitude: 106.83,
          destination_hospital_name: 'RSCM',
          assigned_fleet_id: 'flt-1',
          total_fare: '0',
          created_at: '2026-12-01T10:00:00Z',
          updated_at: '2026-12-01T10:00:00Z',
        },
      ],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-1',
        page: 1,
        limit: 10,
        total_records: 1,
        total_pages: 1,
      },
    });
    vi.mocked(submitDriverLocation).mockResolvedValue({
      recorded: true,
      recorded_at: '2026-12-01T10:15:00Z',
    });
    vi.mocked(updateAmbulanceStatus).mockResolvedValue({
      request_id: 'task-1',
      previous_status: 'EN_ROUTE_HOSPITAL',
      current_status: 'ARRIVED_HOSPITAL',
      total_fare: '210000',
      payment_details: {
        order_id: 'ORDER-AMB-77',
        gross_amount: '210000',
        snap_token: 'snap-amb-77',
        redirect_url: 'https://sandbox.midtrans.com/pay/77',
      },
    });

    renderWithClient(<DriverCompanionConsole />);
    expect(await screen.findByText('AMB-TASK-1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kirim Koordinat GPS/i }));
    await waitFor(() => {
      expect(submitDriverLocation).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText(/Telemetri terakhir terkirim/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kirim Titik GPS Simulasi/i }));
    await waitFor(() => {
      expect(submitDriverLocation).toHaveBeenCalledTimes(2);
    });

    await user.click(screen.getByRole('button', { name: /Tiba di Rumah Sakit/i }));
    expect(
      await screen.findByText(/Tagihan Pasca-Layanan Diterbitkan/i)
    ).toBeInTheDocument();
    expect(screen.getByText('ORDER-AMB-77')).toBeInTheDocument();
    expect(screen.getByText(/210\.000/)).toBeInTheDocument();
  });

  it('menampilkan empty state dan error state pada konsol pengemudi', async () => {
    vi.mocked(listAmbulanceRequests).mockResolvedValueOnce({
      data: [],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-2',
        page: 1,
        limit: 10,
        total_records: 0,
        total_pages: 1,
      },
    });
    const emptyRender = renderWithClient(<DriverCompanionConsole />);
    expect(await screen.findByText('Belum Ada Penugasan Aktif')).toBeInTheDocument();
    emptyRender.unmount();

    vi.mocked(listAmbulanceRequests).mockRejectedValueOnce(
      new ApiError({
        statusCode: 500,
        code: 'SERVER_ERROR',
        message: 'Gagal memuat tugas',
        requestId: 'req-drv-err',
      })
    );
    renderWithClient(<DriverCompanionConsole />);
    expect(await screen.findByText('Gagal memuat tugas')).toBeInTheDocument();
  });

  it('menyembunyikan tombol selesai saat status ARRIVED_HOSPITAL dan menunggu pelunasan', async () => {
    vi.mocked(listAmbulanceRequests).mockResolvedValueOnce({
      data: [
        {
          id: 'task-arrived',
          request_code: 'AMB-ARR-1',
          patient_id: 'pat-1',
          status: 'ARRIVED_HOSPITAL',
          pickup_address: 'Jl. Sudirman',
          pickup_latitude: -6.21,
          pickup_longitude: 106.82,
          destination_hospital_name: 'RSCM',
          assigned_fleet_id: 'flt-1',
          total_fare: '210000',
          created_at: '2026-12-01T10:00:00Z',
          updated_at: '2026-12-01T10:20:00Z',
        },
      ],
      meta: {
        timestamp: '2026-12-01T10:20:00Z',
        request_id: 'req-arr-1',
        page: 1,
        limit: 10,
        total_records: 1,
        total_pages: 1,
      },
    });

    renderWithClient(<DriverCompanionConsole />);
    expect(
      await screen.findByText('Menunggu Pelunasan Tagihan Pasien')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Selesaikan Penugasan/i })
    ).not.toBeInTheDocument();
  });
});
