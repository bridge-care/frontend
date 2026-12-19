import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import type { UserRole } from '@/types';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

export function RoleGuard({ allowedRoles, children, fallback }: RoleGuardProps) {
  const user = useAuthStore((state) => state.user);

  if (!user || !allowedRoles.includes(user.role)) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div
        role="alert"
        className="p-6 text-center bg-danger-50 border border-danger-200 rounded-container max-w-md mx-auto my-6 space-y-3"
      >
        <ShieldAlert className="w-8 h-8 text-danger-600 mx-auto" />
        <div>
          <h4 className="font-bold text-danger-900 text-sm mb-1">Akses Ditolak</h4>
          <p className="text-xs text-danger-700">
            Peran Anda ({user?.role || 'Guest'}) tidak memiliki izin untuk halaman ini.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium rounded-control border border-danger-200 bg-surface-card text-danger-700 hover:bg-danger-100"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}

export default RoleGuard;
