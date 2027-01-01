import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogManagementView } from './CatalogManagementView';
import { FleetManagementView } from './FleetManagementView';
import {
  createAdminFleet,
  createAdminService,
  deactivateAdminFleet,
  deactivateAdminService,
  listAdminFleets,
  listAdminServices,
  updateAdminFleet,
  updateAdminService,
} from './api';

vi.mock('./api', () => ({
  listAdminServices: vi.fn(),
  createAdminService: vi.fn(),
  updateAdminService: vi.fn(),
  deactivateAdminService: vi.fn(),
  listAdminFleets: vi.fn(),
  createAdminFleet: vi.fn(),
  updateAdminFleet: vi.fn(),
  deactivateAdminFleet: vi.fn(),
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

describe('CatalogManagementView & FleetManagementView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menjalankan tambah, ubah, dan nonaktifkan layanan katalog', async () => {
    const user = userEvent.setup();
    const existing = {
      id: 'svc-1',
      service_name: 'Perawatan Luka Modern',
      category: 'Nursing',
      description: 'Penggantian perban steril',
      base_rate: 175000,
      is_active: true,
    };
    vi.mocked(listAdminServices).mockResolvedValue([existing]);
    vi.mocked(createAdminService).mockResolvedValue({
      ...existing,
      id: 'svc-2',
      service_name: 'Fisioterapi Pasca Stroke',
    });
    vi.mocked(updateAdminService).mockResolvedValue({
      ...existing,
      service_name: 'Perawatan Luka Lanjutan',
    });
    vi.mocked(deactivateAdminService).mockResolvedValue({ deactivated: true });

    renderWithClient(<CatalogManagementView />);
    expect(await screen.findByText('Perawatan Luka Modern')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tambah Layanan/i }));
    const createSvcDialog = within(await screen.findByRole('dialog'));
    await user.type(
      createSvcDialog.getByLabelText(/Nama Layanan/i),
      'Fisioterapi Pasca Stroke'
    );
    const saveService = createSvcDialog.getByRole('button', {
      name: /Simpan Data Layanan/i,
    });
    const rate = createSvcDialog.getByLabelText(/Tarif Dasar/i);
    await user.click(saveService);
    expect(createSvcDialog.getByText(/rupiah bulat/i)).toBeVisible();
    await user.type(rate, '10000.50');
    await user.click(saveService);
    expect(createSvcDialog.getByText(/rupiah bulat/i)).toBeVisible();
    expect(createAdminService).not.toHaveBeenCalled();
    await user.clear(rate);
    await user.type(rate, '10001');
    await user.click(saveService);
    await waitFor(() => {
      expect(createAdminService).toHaveBeenCalledWith(
        expect.objectContaining({ service_name: 'Fisioterapi Pasca Stroke' })
      );
    });

    await user.click(screen.getByRole('button', { name: /^Ubah$/i }));
    const editSvcDialog = within(await screen.findByRole('dialog'));
    const nameInput = editSvcDialog.getByLabelText(/Nama Layanan/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Perawatan Luka Lanjutan');
    await user.click(editSvcDialog.getByRole('button', { name: /Simpan Data Layanan/i }));
    await waitFor(() => {
      expect(updateAdminService).toHaveBeenCalledWith(
        'svc-1',
        expect.objectContaining({ service_name: 'Perawatan Luka Lanjutan' })
      );
    });

    await user.click(screen.getByRole('button', { name: /Nonaktifkan/i }));
    await waitFor(() => {
      expect(deactivateAdminService).toHaveBeenCalledWith('svc-1');
    });
  });

  it('memvalidasi UUID pengemudi, memilih cepat driver, CRUD, dan nonaktifkan armada', async () => {
    const user = userEvent.setup();
    const driverUuid = '00000000-0000-0000-0000-000000000004';
    const existingFleet = {
      id: 'flt-1',
      vehicle_plate_number: 'B 9111 BC',
      model_name: 'Toyota HiAce ICU',
      driver_id: driverUuid,
      driver_name: 'Agus Setiawan',
      operational_status: 'AVAILABLE',
      is_active: true,
      latitude: -6.2,
      longitude: 106.84,
    };
    vi.mocked(listAdminFleets).mockResolvedValue([existingFleet]);
    vi.mocked(createAdminFleet).mockResolvedValue({
      ...existingFleet,
      id: 'flt-2',
      vehicle_plate_number: 'B 9222 BC',
    });
    vi.mocked(updateAdminFleet).mockResolvedValue({
      ...existingFleet,
      model_name: 'Sprinter ICU',
    });
    vi.mocked(deactivateAdminFleet).mockResolvedValue({ deactivated: true });

    renderWithClient(<FleetManagementView />);
    expect(await screen.findByText('B 9111 BC')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tambah Armada/i }));
    const createFleetDialog = within(await screen.findByRole('dialog'));
    await user.type(createFleetDialog.getByLabelText(/Pelat Nomor/i), 'B 9222 BC');
    await user.type(
      createFleetDialog.getByLabelText(/Model Kendaraan/i),
      'Hyundai Staria'
    );
    await user.type(
      createFleetDialog.getByLabelText(/ID Pengemudi \(UUID\)/i),
      'bukan-uuid'
    );
    await user.click(
      createFleetDialog.getByRole('button', { name: /Simpan Unit Armada/i })
    );
    expect(
      await createFleetDialog.findByText(/UUID pengemudi tidak valid/i)
    ).toBeInTheDocument();
    expect(createAdminFleet).not.toHaveBeenCalled();

    await user.selectOptions(
      createFleetDialog.getByLabelText(/Pilih Cepat Pengemudi Terdaftar/i),
      driverUuid
    );
    await user.click(
      createFleetDialog.getByRole('button', { name: /Simpan Unit Armada/i })
    );
    await waitFor(() => {
      expect(createAdminFleet).toHaveBeenCalledWith(
        expect.objectContaining({
          vehicle_plate_number: 'B 9222 BC',
          driver_id: driverUuid,
        })
      );
    });

    await user.click(screen.getByRole('button', { name: /^Ubah$/i }));
    const editFleetDialog = within(await screen.findByRole('dialog'));
    const modelInput = editFleetDialog.getByLabelText(/Model Kendaraan/i);
    await user.clear(modelInput);
    await user.type(modelInput, 'Sprinter ICU');
    await user.click(
      editFleetDialog.getByRole('button', { name: /Simpan Unit Armada/i })
    );
    await waitFor(() => {
      expect(updateAdminFleet).toHaveBeenCalledWith(
        'flt-1',
        expect.objectContaining({ model_name: 'Sprinter ICU' })
      );
    });

    await user.click(screen.getByRole('button', { name: /Nonaktifkan/i }));
    await waitFor(() => {
      expect(deactivateAdminFleet).toHaveBeenCalledWith('flt-1');
    });
  });
});
