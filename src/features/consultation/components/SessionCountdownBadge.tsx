import { AlertTriangle, Clock } from 'lucide-react';

function formatTimerMmSs(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SessionCountdownBadge({
  remainingSeconds,
}: {
  remainingSeconds: number;
}) {
  const isWarning = remainingSeconds <= 60;
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1 border rounded-full text-xs font-mono font-bold ${
        isWarning
          ? 'bg-warning-100 border-warning-300 text-warning-900'
          : 'bg-surface-bg border-surface-border text-text-main'
      }`}
    >
      <Clock className="w-3.5 h-3.5 text-primary-700" />
      <span>{formatTimerMmSs(remainingSeconds)}</span>
    </div>
  );
}

export function SessionWarningBanner({
  message,
  remainingSeconds,
}: {
  message: string;
  remainingSeconds: number;
}) {
  return (
    <div
      role="status"
      className="bg-warning-500 text-white px-4 py-2 flex items-center justify-between text-xs font-semibold animate-pulse"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4" />
        <span>{message}</span>
      </div>
      <span className="font-mono">{formatTimerMmSs(remainingSeconds)}</span>
    </div>
  );
}
