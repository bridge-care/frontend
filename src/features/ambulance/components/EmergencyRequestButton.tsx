import { Siren } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface EmergencyRequestButtonProps {
  isLoading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit';
  label?: string;
}

export function EmergencyRequestButton({
  isLoading = false,
  disabled = false,
  onClick,
  type = 'submit',
  label = 'Panggil Ambulans Darurat Sekarang',
}: EmergencyRequestButtonProps) {
  return (
    <Button
      type={type}
      variant="danger"
      size="lg"
      className="w-full font-bold shadow-sm"
      isLoading={isLoading}
      disabled={disabled}
      onClick={onClick}
      leftIcon={<Siren className="w-5 h-5" />}
    >
      {label}
    </Button>
  );
}
