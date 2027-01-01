import { PaymentStatusIndicator } from './PaymentStatusIndicator';
import type { PaymentState } from './paymentStatus';
import type { PaymentModalItem } from './types';

export function PaymentSummaryBox({
  item,
  state,
  delayed,
}: {
  item: PaymentModalItem;
  state: PaymentState;
  delayed: boolean;
}) {
  return (
    <div className="p-4 rounded-card bg-surface-bg border border-surface-border space-y-2 text-xs">
      <div className="flex justify-between items-center pb-2 border-b border-surface-border">
        <span className="text-text-muted">No. Pesanan</span>
        <span className="font-mono font-bold text-text-main">{item.order_id}</span>
      </div>
      <div className="flex justify-between items-center pb-2 border-b border-surface-border">
        <span className="text-text-muted">Kode Referensi</span>
        <span className="font-mono font-medium text-text-main">
          {item.reference_code}
        </span>
      </div>
      <div className="flex justify-between items-start gap-2 pb-2 border-b border-surface-border">
        <span className="text-text-muted">Status Pembayaran</span>
        <PaymentStatusIndicator state={state} delayed={delayed} />
      </div>
      <div className="flex justify-between items-center pt-1">
        <span className="text-sm font-semibold text-text-main">Total Tagihan</span>
        <span className="text-lg font-black text-primary-700">
          Rp {item.total_amount.toLocaleString('id-ID')}
        </span>
      </div>
    </div>
  );
}
