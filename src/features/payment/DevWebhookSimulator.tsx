import { useState } from 'react';
import { RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface DevWebhookSimulatorProps {
  orderId: string;
  grossAmount: number;
  isProcessing: boolean;
  onSimulateStart: () => void;
  onSimulateSuccess: (nextStatus: 'CONFIRMED' | 'EXPIRED') => void;
  onSimulateError: (message: string, requestId?: string) => void;
  onSimulateEnd: () => void;
}

export function DevWebhookSimulator({
  orderId,
  grossAmount,
  isProcessing,
  onSimulateStart,
  onSimulateSuccess,
  onSimulateError,
  onSimulateEnd,
}: DevWebhookSimulatorProps) {
  const [busyAction, setBusyAction] = useState<'settlement' | 'expire' | null>(null);

  if (!import.meta.env.DEV) {
    return null;
  }

  const sendSimulatedWebhook = async (transactionStatus: 'settlement' | 'expire') => {
    setBusyAction(transactionStatus);
    onSimulateStart();
    try {
      const response = await fetch('/__dev/midtrans-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId,
          status_code: transactionStatus === 'settlement' ? '200' : '407',
          gross_amount: grossAmount.toFixed(2),
          currency: 'IDR',
          payment_type: 'qris',
          transaction_status: transactionStatus,
        }),
      });
      const json = (await response.json().catch(() => null)) as {
        error?: { message?: string };
        meta?: { request_id?: string };
      } | null;
      if (!response.ok) {
        onSimulateError(
          json?.error?.message || `Simulasi webhook gagal (HTTP ${response.status}).`,
          json?.meta?.request_id || response.headers.get('X-Request-ID') || undefined
        );
        return;
      }
      onSimulateSuccess(transactionStatus === 'settlement' ? 'CONFIRMED' : 'EXPIRED');
    } catch {
      onSimulateError('Gagal menghubungi middleware simulasi callback lokal.');
    } finally {
      setBusyAction(null);
      onSimulateEnd();
    }
  };

  return (
    <div className="pt-2 border-t border-surface-border/60">
      <span className="text-[11px] text-text-muted uppercase font-bold block mb-2">
        Simulator Callback Lokal (Pengembangan)
      </span>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          isLoading={isProcessing && busyAction === 'settlement'}
          disabled={isProcessing}
          onClick={() => void sendSimulatedWebhook('settlement')}
          leftIcon={<RefreshCcw className="w-3.5 h-3.5 text-success-600" />}
        >
          Kirim Webhook Lunas
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs text-danger-600 hover:text-danger-700"
          isLoading={isProcessing && busyAction === 'expire'}
          disabled={isProcessing}
          onClick={() => void sendSimulatedWebhook('expire')}
        >
          Kirim Webhook Expire
        </Button>
      </div>
    </div>
  );
}
