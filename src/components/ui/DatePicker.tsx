import React from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

export type DatePickerSize = 'sm' | 'md' | 'lg';

export interface DatePickerProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size'
> {
  label?: string;
  error?: string;
  helperText?: string;
  sizeVariant?: DatePickerSize;
}

const datePickerSizeStyles: Record<DatePickerSize, string> = {
  sm: 'h-8 pl-8 pr-3 text-xs',
  md: 'h-10 pl-9 pr-4 text-sm',
  lg: 'h-12 pl-10 pr-5 text-base',
};

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  (
    {
      label,
      error,
      helperText,
      sizeVariant = 'md',
      id,
      className,
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const fallbackId = React.useId();
    const controlId = id || fallbackId;
    const messageId = error || helperText ? `${controlId}-msg` : undefined;

    return (
      <div className="w-full flex flex-col gap-1">
        {label && (
          <label
            htmlFor={controlId}
            className="text-sm font-medium text-text-main flex items-center gap-1"
          >
            {label}
            {required && <span className="text-status-danger">*</span>}
          </label>
        )}
        <div className="relative">
          <Calendar
            aria-hidden="true"
            className="w-4 h-4 text-text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            ref={ref}
            id={controlId}
            type="date"
            disabled={disabled}
            required={required}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={messageId}
            className={cn(
              'w-full rounded-control border bg-surface-card text-text-main',
              'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1',
              'disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed',
              error
                ? 'border-status-danger focus:border-status-danger focus:ring-status-danger'
                : 'border-surface-border focus:border-primary-500 focus:ring-primary-500',
              datePickerSizeStyles[sizeVariant],
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <span id={messageId} className="text-xs text-status-danger mt-0.5">
            {error}
          </span>
        )}
        {!error && helperText && (
          <span id={messageId} className="text-xs text-text-muted mt-0.5">
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';
