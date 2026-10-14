import type { ReactNode } from 'react';
import { useAuthStore } from '@/stores/authStore';
import type { UserRole } from '@/types';
import { ShieldAlert } from 'lucide-react';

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
      <div className="p-6 text-center bg-danger-50 border border-danger-200 rounded-lg max-w-md mx-auto my-6">
        <ShieldAlert className="w-8 h-8 text-danger-600 mx-auto mb-2" />
        <h4 className="font-bold text-danger-900 text-sm mb-1">Akses Ditolak</h4>
        <p className="text-xs text-danger-700">
          Peran Anda ({user?.role || 'Guest'}) tidak memiliki izin untuk fitur ini.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
export default RoleGuard;
