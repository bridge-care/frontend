import { useNavigate } from 'react-router-dom';
import { CalendarCheck, ShieldCheck, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { UserRole } from '@/types';

export function RoleQuickActions({ role }: { role: UserRole }) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-wrap gap-2">
      {role === 'PATIENT' && (
        <>
          <Button
            variant="primary"
            onClick={() => navigate('/booking')}
            leftIcon={<CalendarCheck className="w-4 h-4" />}
          >
            Buat Reservasi
          </Button>
          <Button
            variant="danger"
            onClick={() => navigate('/ambulance/request')}
            leftIcon={<Truck className="w-4 h-4" />}
          >
            Panggil Ambulans
          </Button>
        </>
      )}
      {(role === 'DOCTOR' || role === 'NURSE' || role === 'PHYSIOTHERAPIST') && (
        <Button
          variant="primary"
          onClick={() => navigate('/provider/orders')}
          leftIcon={<CalendarCheck className="w-4 h-4" />}
        >
          Kelola Kunjungan
        </Button>
      )}
      {role === 'AMBULANCE_DRIVER' && (
        <Button
          variant="primary"
          onClick={() => navigate('/ambulance/driver')}
          leftIcon={<Truck className="w-4 h-4" />}
        >
          Buka Konsol Pengemudi
        </Button>
      )}
      {role === 'DISPATCHER' && (
        <Button
          variant="primary"
          onClick={() => navigate('/ambulance/radar')}
          leftIcon={<Truck className="w-4 h-4" />}
        >
          Buka Radar Armada
        </Button>
      )}
      {role === 'ADMIN' && (
        <Button
          variant="primary"
          onClick={() => navigate('/admin')}
          leftIcon={<ShieldCheck className="w-4 h-4" />}
        >
          Buka Konsol Admin
        </Button>
      )}
    </div>
  );
}
