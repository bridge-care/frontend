import React from 'react';
import { cn } from '@/lib/utils';
import type { SystemStatus } from '@/types';

export interface StatusBadgeProps {
  status: SystemStatus;
  customLabel?: string;
  className?: string;
}

const WARNING_BADGE = 'bg-warning-100 text-warning-800 border-warning-200';
const SUCCESS_BADGE = 'bg-success-100 text-success-800 border-success-200';
const INFO_BADGE = 'bg-info-100 text-info-800 border-info-200';
const DANGER_BADGE = 'bg-danger-100 text-danger-800 border-danger-200';
const NEUTRAL_BADGE = 'bg-surface-muted text-text-muted border-surface-border';

const statusStyles: Record<SystemStatus, string> = {
  CREATED: NEUTRAL_BADGE,
  PENDING: WARNING_BADGE,
  PENDING_PAYMENT: WARNING_BADGE,
  SEARCHING_FLEET: WARNING_BADGE,
  PAID_WAITING_DOCTOR: WARNING_BADGE,
  MAINTENANCE: WARNING_BADGE,
  CONFIRMED: SUCCESS_BADGE,
  COMPLETED: SUCCESS_BADGE,
  AVAILABLE: SUCCESS_BADGE,
  VERIFIED: SUCCESS_BADGE,
  SETTLEMENT: SUCCESS_BADGE,
  CAPTURE: SUCCESS_BADGE,
  SUMMARY_FILED: SUCCESS_BADGE,
  IN_TRANSIT: INFO_BADGE,
  IN_SERVICE: INFO_BADGE,
  FLEET_ASSIGNED: INFO_BADGE,
  ASSIGNED: INFO_BADGE,
  DISPATCHED: INFO_BADGE,
  ACTIVE: INFO_BADGE,
  EN_ROUTE_PICKUP: INFO_BADGE,
  ON_SCENE: INFO_BADGE,
  EN_ROUTE_HOSPITAL: INFO_BADGE,
  ARRIVED_HOSPITAL: SUCCESS_BADGE,
  CONSULTATION_ENDED: NEUTRAL_BADGE,
  OFF_DUTY: NEUTRAL_BADGE,
  REFUNDED: NEUTRAL_BADGE,
  REFUND: NEUTRAL_BADGE,
  REQUIRES_REFUND: DANGER_BADGE,
  CANCELLED: DANGER_BADGE,
  CANCEL: DANGER_BADGE,
  EXPIRED: DANGER_BADGE,
  EXPIRE: DANGER_BADGE,
  NO_FLEET_AVAILABLE: DANGER_BADGE,
  REJECTED: DANGER_BADGE,
  DENY: DANGER_BADGE,
  CHARGEBACK: DANGER_BADGE,
};

const statusLabels: Record<SystemStatus, string> = {
  CREATED: 'Dibuat',
  PENDING: 'Menunggu',
  PENDING_PAYMENT: 'Menunggu Pembayaran',
  CONFIRMED: 'Terkonfirmasi',
  IN_TRANSIT: 'Dalam Perjalanan',
  IN_SERVICE: 'Sedang Dilayani',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
  EXPIRED: 'Kedaluwarsa',
  REQUIRES_REFUND: 'Perlu Pengembalian Dana',
  REFUNDED: 'Dana Dikembalikan',
  PAID_WAITING_DOCTOR: 'Menunggu Dokter',
  ACTIVE: 'Sesi Aktif',
  CONSULTATION_ENDED: 'Sesi Berakhir',
  SUMMARY_FILED: 'Resume Tersimpan',
  SEARCHING_FLEET: 'Mencari Armada',
  FLEET_ASSIGNED: 'Armada Ditugaskan',
  EN_ROUTE_PICKUP: 'Menuju Lokasi Jemput',
  ON_SCENE: 'Tiba di Lokasi',
  EN_ROUTE_HOSPITAL: 'Menuju Rumah Sakit',
  ARRIVED_HOSPITAL: 'Tiba di Rumah Sakit',
  NO_FLEET_AVAILABLE: 'Armada Tidak Tersedia',
  AVAILABLE: 'Tersedia',
  ASSIGNED: 'Ditugaskan',
  DISPATCHED: 'Diterjunkan',
  MAINTENANCE: 'Perawatan Unit',
  OFF_DUTY: 'Tidak Bertugas',
  VERIFIED: 'Terverifikasi',
  REJECTED: 'Ditolak',
  SETTLEMENT: 'Lunas',
  CAPTURE: 'Terkonfirmasi Bank',
  DENY: 'Ditolak Gateway',
  CANCEL: 'Dibatalkan',
  EXPIRE: 'Kedaluwarsa',
  REFUND: 'Dana Dikembalikan',
  CHARGEBACK: 'Sengketa Pembayaran',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  customLabel,
  className,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center h-6 px-2 rounded-control border text-xs font-medium tracking-tight',
        statusStyles[status] ?? NEUTRAL_BADGE,
        className
      )}
    >
      {customLabel || statusLabels[status] || status}
    </span>
  );
};
