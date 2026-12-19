import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { ActionSummaryRecord, HomeCareBookingRecord } from './types';

interface BookingSummaryModalProps {
  booking: HomeCareBookingRecord | null;
  onClose: () => void;
}

function SummaryDetails({ summary }: { summary: ActionSummaryRecord }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-3 bg-surface-bg border border-surface-border rounded-control p-3 text-xs">
        <div>
          <span className="text-text-muted block">Tekanan Darah</span>
          <span className="font-bold text-text-main">{summary.blood_pressure} mmHg</span>
        </div>
        <div>
          <span className="text-text-muted block">Detak Jantung</span>
          <span className="font-bold text-text-main">{summary.heart_rate_bpm} bpm</span>
        </div>
        <div>
          <span className="text-text-muted block">Suhu Tubuh</span>
          <span className="font-bold text-text-main">
            {summary.temperature_celsius} °C
          </span>
        </div>
        <div>
          <span className="text-text-muted block">Saturasi Oksigen</span>
          <span className="font-bold text-text-main">
            {summary.oxygen_saturation ? `${summary.oxygen_saturation}%` : '-'}
          </span>
        </div>
      </div>

      <div className="space-y-1">
        <span className="text-xs font-semibold text-text-main block">Catatan Klinis</span>
        <p className="text-xs text-text-muted whitespace-pre-wrap bg-surface-bg border border-surface-border rounded-control p-3">
          {summary.clinical_notes}
        </p>
      </div>

      {summary.recommendations && (
        <div className="space-y-1">
          <span className="text-xs font-semibold text-text-main block">Saran</span>
          <p className="text-xs text-text-muted whitespace-pre-wrap bg-surface-bg border border-surface-border rounded-control p-3">
            {summary.recommendations}
          </p>
        </div>
      )}
    </div>
  );
}

export function BookingSummaryModal({ booking, onClose }: BookingSummaryModalProps) {
  return (
    <Modal
      isOpen={Boolean(booking?.action_summary)}
      onClose={onClose}
      title={`Ringkasan Tindakan ${booking?.booking_code || ''}`}
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      {booking?.action_summary && <SummaryDetails summary={booking.action_summary} />}
    </Modal>
  );
}
