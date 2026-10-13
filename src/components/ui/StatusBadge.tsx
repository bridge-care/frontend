import React from 'react';
import { cn } from '@/lib/utils';
import type { SystemStatus } from '@/types';

export interface StatusBadgeProps {
  status: SystemStatus;
  customLabel?: string;
  className?: string;
}

const statusStyles: Record<SystemStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800 border-amber-300',
  SEARCHING_FLEET: 'bg-amber-100 text-amber-800 border-amber-300',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  AVAILABLE: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  IN_TRANSIT: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  IN_SERVICE: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  FLEET_ASSIGNED: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  ASSIGNED: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  REQUIRES_REFUND: 'bg-red-100 text-red-800 border-red-300',
  CANCELLED: 'bg-red-100 text-red-800 border-red-300',
  EXPIRED: 'bg-red-100 text-red-800 border-red-300',
};

const statusLabels: Record<SystemStatus, string> = {
  PENDING_PAYMENT: 'Menunggu Pembayaran',
  SEARCHING_FLEET: 'Mencari Armada',
  CONFIRMED: 'Terkonfirmasi',
  COMPLETED: 'Selesai',
  AVAILABLE: 'Tersedia',
  IN_TRANSIT: 'Dalam Perjalanan',
  IN_SERVICE: 'Sedang Dilayani',
  FLEET_ASSIGNED: 'Armada Ditugaskan',
  ASSIGNED: 'Ditugaskan',
  REQUIRES_REFUND: 'Perlu Pengembalian Dana',
  CANCELLED: 'Dibatalkan',
  EXPIRED: 'Kedaluwarsa',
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
        statusStyles[status],
        className
      )}
    >
      {customLabel || statusLabels[status] || status}
    </span>
  );
};
