import React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCharCount?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      helperText,
      showCharCount = false,
      id,
      className,
      required,
      disabled,
      maxLength,
      value,
      rows = 3,
      ...props
    },
    ref
  ) => {
    const fallbackId = React.useId();
    const controlId = id || fallbackId;
    const messageId = error || helperText ? `${controlId}-msg` : undefined;
    const currentLength = typeof value === 'string' ? value.length : 0;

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
        <textarea
          ref={ref}
          id={controlId}
          rows={rows}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          value={value}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={messageId}
          className={cn(
            'w-full rounded-control border bg-surface-card px-3.5 py-2.5 text-sm text-text-main placeholder:text-text-muted',
            'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1',
            'disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed',
            error
              ? 'border-status-danger focus:border-status-danger focus:ring-status-danger'
              : 'border-surface-border focus:border-primary-500 focus:ring-primary-500',
            className
          )}
          {...props}
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1">
            {error && (
              <span id={messageId} className="text-xs text-status-danger">
                {error}
              </span>
            )}
            {!error && helperText && (
              <span id={messageId} className="text-xs text-text-muted">
                {helperText}
              </span>
            )}
          </div>
          {showCharCount && (
            <span className="text-xs text-text-muted tabular-nums">
              {maxLength ? `${currentLength}/${maxLength}` : currentLength}
            </span>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
