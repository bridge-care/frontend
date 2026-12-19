import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import {
  createAdminFleet,
  createAdminService,
  deactivateAdminFleet,
  deactivateAdminService,
  getOperationalMetrics,
  listAdminFleets,
  listAdminProviders,
  listAdminServices,
  listAuditLogs,
  listLedgerEntries,
  processManualRefund,
  updateAdminFleet,
  updateAdminService,
  verifyAdminProvider,
} from './api';
import {
  createAmbulanceRequest,
  getAmbulanceRequestDetail,
  listAmbulanceFleets,
  listAmbulanceRequests,
  requestAmbulanceWsTicket,
  submitDriverLocation,
  updateAmbulanceStatus,
} from '@/features/ambulance/api';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn().mockResolvedValue({}),
    getPaginated: vi.fn().mockResolvedValue({ data: [], meta: {} }),
    getCursor: vi.fn().mockResolvedValue({ data: [], meta: {} }),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}));

describe('admin & ambulance api clients', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('membangun query dan memanggil seluruh endpoint admin', async () => {
    await listAdminProviders({
      verification_status: 'PENDING',
      role: 'NURSE',
      page: 2,
      limit: 10,
    });
    await listAdminProviders({});
    await verifyAdminProvider('p-1', { status: 'VERIFIED', rejection_reason: null });
    await listAdminServices();
    await createAdminService({
      service_name: 'S',
      category: 'C',
      description: 'D',
      base_rate: 100000,
      is_active: true,
    });
    await updateAdminService('s-1', {
      service_name: 'S',
      category: 'C',
      description: 'D',
      base_rate: 100000,
      is_active: true,
    });
    await deactivateAdminService('s-1');
    await listAdminFleets();
    await createAdminFleet({
      vehicle_plate_number: 'B 1 EM',
      model_name: 'HiAce',
      driver_id: 'd-1',
      operational_status: 'AVAILABLE',
    });
    await updateAdminFleet('f-1', { operational_status: 'MAINTENANCE' });
    await deactivateAdminFleet('f-1');
    await listLedgerEntries({
      order_id: 'ORD-1',
      entry_type: 'CREDIT',
      cursor: 'c1',
      limit: 10,
    });
    await listLedgerEntries({});
    await processManualRefund({ order_id: 'ORD-1', reason: 'Dup' }, 'idem-1');
    await getOperationalMetrics();
    await listAuditLogs({ entity_type: 'PROVIDER', cursor: 'a1', limit: 5 });
    await listAuditLogs({});

    expect(apiClient.getPaginated).toHaveBeenCalledWith(
      '/api/v1/admin/providers?verification_status=PENDING&role=NURSE&page=2&limit=10'
    );
    expect(apiClient.getPaginated).toHaveBeenCalledWith('/api/v1/admin/providers');
    expect(apiClient.patch).toHaveBeenCalledWith('/api/v1/admin/providers/p-1/verify', {
      status: 'VERIFIED',
      rejection_reason: null,
    });
    expect(apiClient.getCursor).toHaveBeenCalledWith(
      '/api/v1/admin/ledger-entries?order_id=ORD-1&entry_type=CREDIT&cursor=c1&limit=10'
    );
    expect(apiClient.getCursor).toHaveBeenCalledWith('/api/v1/admin/ledger-entries');
    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/admin/refunds',
      { order_id: 'ORD-1', reason: 'Dup' },
      { idempotencyKey: 'idem-1' }
    );
    expect(apiClient.getCursor).toHaveBeenCalledWith(
      '/api/v1/admin/audit-logs?entity_type=PROVIDER&cursor=a1&limit=5'
    );
    expect(apiClient.getCursor).toHaveBeenCalledWith('/api/v1/admin/audit-logs');
    expect(apiClient.delete).toHaveBeenCalledWith('/api/v1/admin/services/s-1');
    expect(apiClient.delete).toHaveBeenCalledWith('/api/v1/admin/fleets/f-1');
  });

  it('membangun query dan memanggil seluruh endpoint ambulans', async () => {
    await createAmbulanceRequest(
      {
        pickup_address: 'Jl. Merdeka',
        pickup_latitude: -6.2,
        pickup_longitude: 106.84,
      },
      'idem-amb'
    );
    await listAmbulanceRequests({ status: 'FLEET_ASSIGNED', page: 1, limit: 5 });
    await listAmbulanceRequests();
    await getAmbulanceRequestDetail('r-1');
    await updateAmbulanceStatus('r-1', 'ON_SCENE');
    await listAmbulanceFleets();
    await submitDriverLocation(-6.2, 106.84);
    await requestAmbulanceWsTicket('r-1');
    await requestAmbulanceWsTicket();

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/ambulance/requests',
      expect.objectContaining({ pickup_address: 'Jl. Merdeka' }),
      { idempotencyKey: 'idem-amb' }
    );
    expect(apiClient.getPaginated).toHaveBeenCalledWith(
      '/api/v1/ambulance/requests?status=FLEET_ASSIGNED&page=1&limit=5'
    );
    expect(apiClient.getPaginated).toHaveBeenCalledWith('/api/v1/ambulance/requests');
    expect(apiClient.post).toHaveBeenCalledWith('/api/v1/ambulance/ws-ticket', {
      request_id: 'r-1',
    });
    expect(apiClient.post).toHaveBeenCalledWith('/api/v1/ambulance/ws-ticket', {});
  });

  it('membaca poligon cakupan dari env valid maupun tidak valid', async () => {
    vi.resetModules();
    vi.stubEnv(
      'VITE_AMBULANCE_COVERAGE_POLYGON',
      '[[-6.3,106.7],[-6.3,106.9],[-6.1,106.8]]'
    );
    const validMod = await import('@/features/ambulance/constants');
    expect(validMod.DEFAULT_DKI_SERVICE_POLYGON).toHaveLength(3);

    vi.resetModules();
    vi.stubEnv('VITE_AMBULANCE_COVERAGE_POLYGON', '{rusak');
    const fallbackMod = await import('@/features/ambulance/constants');
    expect(fallbackMod.DEFAULT_DKI_SERVICE_POLYGON).toHaveLength(4);

    vi.resetModules();
    vi.stubEnv('VITE_AMBULANCE_COVERAGE_POLYGON', '[]');
    const shortMod = await import('@/features/ambulance/constants');
    expect(shortMod.DEFAULT_DKI_SERVICE_POLYGON).toHaveLength(4);
    vi.unstubAllEnvs();
  });
});
