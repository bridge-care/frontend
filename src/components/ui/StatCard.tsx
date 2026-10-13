import React from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

export interface StatCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
  };
  icon: React.ReactNode;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subValue,
  trend,
  icon,
  className,
}) => {
  return (
    <div
      className={cn(
        'bg-surface-card p-5 rounded-container border border-surface-border shadow-sm flex items-start justify-between',
        className
      )}
    >
      <div className="flex flex-col">
        <span className="text-sm font-medium text-text-muted">{title}</span>
        <span className="text-2xl font-bold text-text-main mt-1 tracking-tight">
          {value}
        </span>
        {subValue && <span className="text-xs text-text-muted mt-1">{subValue}</span>}
        {trend && (
          <div className="flex items-center gap-1 mt-2 text-xs font-medium">
            {trend.direction === 'up' && (
              <TrendingUp className="w-3.5 h-3.5 text-status-success" />
            )}
            {trend.direction === 'down' && (
              <TrendingDown className="w-3.5 h-3.5 text-status-danger" />
            )}
            <span
              className={
                trend.direction === 'up'
                  ? 'text-status-success'
                  : trend.direction === 'down'
                    ? 'text-status-danger'
                    : 'text-text-muted'
              }
            >
              {trend.value}
            </span>
          </div>
        )}
      </div>
      <div className="w-11 h-11 rounded-control bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
        {icon}
      </div>
    </div>
  );
};
