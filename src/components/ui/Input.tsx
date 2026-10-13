import React from 'react';
import { cn } from '@/lib/utils';

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size'
> {
  label?: string;
  error?: string;
  helperText?: string;
  sizeVariant?: InputSize;
}

const inputSizeStyles: Record<InputSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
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
    return (
      <div className="w-full flex flex-col gap-1">
        {label && (
          <label
            htmlFor={id}
            className="text-sm font-medium text-text-main flex items-center gap-1"
          >
            {label}
            {required && <span className="text-status-danger">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          disabled={disabled}
          required={required}
          className={cn(
            'w-full rounded-control border bg-surface-card text-text-main placeholder:text-text-muted',
            'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1',
            'disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed',
            error
              ? 'border-status-danger focus:border-status-danger focus:ring-status-danger'
              : 'border-surface-border focus:border-primary-500 focus:ring-primary-500',
            inputSizeStyles[sizeVariant],
            className
          )}
          {...props}
        />
        {error && <span className="text-xs text-status-danger mt-0.5">{error}</span>}
        {!error && helperText && (
          <span className="text-xs text-text-muted mt-0.5">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
