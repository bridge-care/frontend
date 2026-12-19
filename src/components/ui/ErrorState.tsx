import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  description: string;
  requestId?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Gagal Memuat Data',
  description,
  requestId,
  onRetry,
  retryLabel = 'Coba Lagi',
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-container border border-danger-200 bg-danger-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          aria-hidden="true"
          className="w-5 h-5 text-danger-600 shrink-0 mt-0.5"
        />
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-danger-900">{title}</h3>
          <p className="text-sm font-medium text-danger-800">{description}</p>
          {requestId && (
            <p className="text-xs font-mono text-danger-700">
              ID Korelasi: {requestId.slice(0, 8)}
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          className="text-danger-600 border-danger-200 hover:bg-danger-100 shrink-0"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
};
