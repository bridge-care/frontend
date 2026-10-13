import React from 'react';
import { FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'min-h-[280px] flex flex-col items-center justify-center p-6 text-center rounded-container border border-dashed border-surface-border bg-surface-card',
        className
      )}
    >
      <div className="w-12 h-12 flex items-center justify-center text-text-muted mb-3">
        {icon || <FolderOpen className="w-10 h-10" />}
      </div>
      <h3 className="text-base font-semibold text-text-main">{title}</h3>
      {description && (
        <p className="text-sm text-text-muted mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
