import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StatusBadge } from './StatusBadge';
import type { SystemStatus } from '@/types';

const ALL_STATUSES: SystemStatus[] = [
  'CREATED',
  'PENDING_PAYMENT',
  'CONFIRMED',
  'IN_TRANSIT',
  'IN_SERVICE',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'REQUIRES_REFUND',
  'REFUNDED',
  'PAID_WAITING_DOCTOR',
  'ACTIVE',
  'CONSULTATION_ENDED',
  'SUMMARY_FILED',
  'SEARCHING_FLEET',
  'FLEET_ASSIGNED',
  'EN_ROUTE_PICKUP',
  'ON_SCENE',
  'EN_ROUTE_HOSPITAL',
  'ARRIVED_HOSPITAL',
  'NO_FLEET_AVAILABLE',
  'AVAILABLE',
  'ASSIGNED',
  'DISPATCHED',
  'MAINTENANCE',
  'OFF_DUTY',
  'PENDING',
  'VERIFIED',
  'REJECTED',
];

describe('StatusBadge Component', () => {
  it('renders confirmed status with indonesian label', () => {
    render(<StatusBadge status="CONFIRMED" />);
    expect(screen.getByText('Terkonfirmasi')).toBeInTheDocument();
  });

  it('renders custom label when provided', () => {
    render(<StatusBadge status="IN_TRANSIT" customLabel="Menuju Lokasi" />);
    expect(screen.getByText('Menuju Lokasi')).toBeInTheDocument();
  });

  it('applies semantic danger styling for requires refund status', () => {
    render(<StatusBadge status="REQUIRES_REFUND" />);
    const badge = screen.getByText('Perlu Pengembalian Dana');
    expect(badge.className).toContain('text-danger-800');
  });

  it('renders every system lifecycle status cleanly', () => {
    render(
      <div>
        {ALL_STATUSES.map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </div>
    );
    expect(screen.getByText('Dana Dikembalikan')).toBeInTheDocument();
    expect(screen.getByText('Menuju Lokasi Jemput')).toBeInTheDocument();
    expect(screen.getByText('Tiba di Rumah Sakit')).toBeInTheDocument();
  });
});
