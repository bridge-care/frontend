import React from 'react';
import { cn } from '@/lib/utils';

export type SelectSize = 'sm' | 'md' | 'lg';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  'size'
> {
  label?: string;
  error?: string;
  helperText?: string;
  sizeVariant?: SelectSize;
  options: SelectOption[];
  placeholder?: string;
}

const selectSizeStyles: Record<SelectSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
};

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      helperText,
      sizeVariant = 'md',
      options,
      placeholder,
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
        <select
          ref={ref}
          id={controlId}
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
            selectSizeStyles[sizeVariant],
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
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

Select.displayName = 'Select';
