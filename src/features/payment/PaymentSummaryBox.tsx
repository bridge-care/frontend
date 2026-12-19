import { AlertTriangle, CheckCircle } from 'lucide-react';
import { PaymentStatusIndicator } from './PaymentStatusIndicator';
import type { PaymentModalItem } from './types';

interface PaymentSummaryBoxProps {
  item: PaymentModalItem;
  activeStatus: string;
  isModalOpen: boolean;
  onStatusResolved: (resolvedStatus: string) => void;
}

export function PaymentSummaryBox({
  item,
  activeStatus,
  isModalOpen,
  onStatusResolved,
}: PaymentSummaryBoxProps) {
  return (
    <>
      <div className="p-4 rounded-card bg-surface-bg border border-surface-border space-y-2 text-xs">
        <div className="flex justify-between items-center pb-2 border-b border-surface-border">
          <span className="text-text-muted">No. Pesanan (Order ID)</span>
          <span className="font-mono font-bold text-text-main">{item.order_id}</span>
        </div>

        <div className="flex justify-between items-center pb-2 border-b border-surface-border">
          <span className="text-text-muted">Kode Referensi</span>
          <span className="font-mono font-medium text-text-main">
            {item.reference_code}
          </span>
        </div>

        <div className="flex justify-between items-start pb-2 border-b border-surface-border">
          <span className="text-text-muted">Status Pembayaran Saat Ini</span>
          <PaymentStatusIndicator
            orderId={item.order_id}
            status={activeStatus}
            enablePolling={isModalOpen}
            onStatusResolved={(resolved) => {
              if (resolved.target_status) {
                onStatusResolved(resolved.target_status);
              }
            }}
          />
        </div>

        <div className="flex justify-between items-center pt-1">
          <span className="text-sm font-semibold text-text-main">Total Tagihan</span>
          <span className="text-lg font-black text-primary-700">
            Rp {item.total_amount.toLocaleString('id-ID')}
          </span>
        </div>
      </div>

      {(activeStatus === 'CONFIRMED' || activeStatus === 'PAID_WAITING_DOCTOR') && (
        <div className="p-3 rounded-control bg-success-50 border border-success-200 text-success-800 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-success-600 shrink-0" />
          <span>Pembayaran terverifikasi lunas dan status layanan telah aktif.</span>
        </div>
      )}

      {(activeStatus === 'EXPIRED' || activeStatus === 'REQUIRES_REFUND') && (
        <div className="p-3 rounded-control bg-warning-50 border border-warning-200 text-warning-800 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-warning-600 shrink-0" />
          <span>
            {activeStatus === 'REQUIRES_REFUND'
              ? 'Transaksi ditandai untuk proses refund manual oleh admin.'
              : 'Transaksi kedaluwarsa. Silakan buat pengajuan baru.'}
          </span>
        </div>
      )}
    </>
  );
}
