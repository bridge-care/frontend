import { CheckCircle2, ShieldCheck, Star, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ProviderItem } from './types';

interface ProviderCardProps {
  provider: ProviderItem;
  isSelected: boolean;
  onSelect?: (provider: ProviderItem) => void;
}

export function ProviderCard({ provider: p, isSelected, onSelect }: ProviderCardProps) {
  return (
    <div
      className={`p-5 rounded-card border transition-all ${
        isSelected
          ? 'border-primary-600 bg-primary-50/30 shadow-sm ring-1 ring-primary-600'
          : 'border-surface-border bg-surface-card hover:border-surface-border-strong'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
            {p.full_name.charAt(0)}
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-main flex items-center gap-1.5">
              {p.full_name}
              {p.is_verified && <ShieldCheck className="w-4 h-4 text-success-600" />}
            </h3>
            <span className="text-xs text-text-muted">{p.specialization}</span>
          </div>
        </div>
      </div>

      <div className="bg-surface-bg rounded-control p-2.5 mb-4 text-xs space-y-1 border border-surface-border/60">
        <div className="flex justify-between">
          <span className="text-text-muted">No. STR:</span>
          <span className="font-mono font-medium">{p.str_number}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-muted">Rating:</span>
          <span className="font-semibold text-text-main flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-warning-500" />
            {Number(p.rating).toFixed(1)} ({p.total_reviews})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-muted">Status:</span>
          <span className="text-success-700 font-semibold flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5" /> Terverifikasi
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-surface-border/60">
        <div>
          <span className="text-[10px] text-text-muted block">Tarif per Jam</span>
          <span className="text-sm font-extrabold text-primary-700">
            Rp {p.hourly_rate.toLocaleString('id-ID')}
          </span>
        </div>

        {onSelect && (
          <Button
            size="sm"
            variant={isSelected ? 'primary' : 'outline'}
            onClick={() => onSelect(p)}
            leftIcon={isSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : undefined}
          >
            {isSelected ? 'Terpilih' : 'Pilih Mitra'}
          </Button>
        )}
      </div>
    </div>
  );
}
