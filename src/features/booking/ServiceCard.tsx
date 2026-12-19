import { CheckCircle2, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ServiceCatalogItem } from './types';

interface ServiceCardProps {
  service: ServiceCatalogItem;
  isSelected: boolean;
  onSelect?: (service: ServiceCatalogItem) => void;
}

export function ServiceCard({ service: item, isSelected, onSelect }: ServiceCardProps) {
  return (
    <div
      className={`p-5 rounded-card border transition-all ${
        isSelected
          ? 'border-primary-600 bg-primary-50/30 shadow-sm ring-1 ring-primary-600'
          : 'border-surface-border bg-surface-card hover:border-surface-border-strong'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-control bg-primary-50 text-primary-600 flex items-center justify-center">
          <Stethoscope className="w-5 h-5" />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-bg border border-surface-border text-text-muted">
          {item.category}
        </span>
      </div>

      <h3 className="text-base font-bold text-text-main mb-1">{item.service_name}</h3>
      <p className="text-xs text-text-muted mb-4 line-clamp-2">{item.description}</p>

      <div className="flex items-center justify-between pt-3 border-t border-surface-border/60">
        <div>
          <span className="text-[10px] text-text-muted block">Tarif Mulai</span>
          <span className="text-sm font-extrabold text-primary-700">
            Rp {item.base_rate.toLocaleString('id-ID')}
          </span>
        </div>

        {onSelect && (
          <Button
            size="sm"
            variant={isSelected ? 'primary' : 'outline'}
            onClick={() => onSelect(item)}
            leftIcon={isSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : undefined}
          >
            {isSelected ? 'Dipilih' : 'Pilih Layanan'}
          </Button>
        )}
      </div>
    </div>
  );
}
