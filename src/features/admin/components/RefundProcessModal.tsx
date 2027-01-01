import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';

interface RefundProcessModalProps {
  isOpen: boolean;
  initialOrderId?: string;
  isSubmitting: boolean;
  error?: { message: string; requestId?: string } | null;
  onClose: () => void;
  onSubmit: (orderId: string, reason: string) => void;
}

export function RefundProcessModal({
  isOpen,
  initialOrderId = '',
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: RefundProcessModalProps) {
  const [orderId, setOrderId] = useState(initialOrderId);
  const [reason, setReason] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(orderId.trim(), reason.trim());
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Proses Refund Manual"
      description="Masukkan nomor pesanan yang perlu pengembalian dana, termasuk pesanan ambulans."
      footer={
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Batal
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <ErrorState
            title="Kendala Pengembalian Dana"
            description={error.message}
            requestId={error.requestId}
          />
        )}
        <Input
          id="refund-order-id"
          label="Nomor Pesanan (Order ID)"
          placeholder="ORDER-..."
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          required
        />
        <Textarea
          id="refund-reason"
          label="Alasan & Referensi Pengembalian"
          placeholder="Bukti transfer manual atau catatan penyelesaian benturan slot"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          required
        />
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          isLoading={isSubmitting}
        >
          Konfirmasi Refund Selesai
        </Button>
      </form>
    </Modal>
  );
}
