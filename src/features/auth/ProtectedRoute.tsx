import type { ReactNode } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Lock } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  fallback?: ReactNode;
  onRequireLogin?: () => void;
}

export function ProtectedRoute({
  children,
  fallback,
  onRequireLogin,
}: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="max-w-md mx-auto p-8 text-center bg-surface-card border border-surface-border rounded-xl">
        <div className="w-12 h-12 rounded-full bg-warning-50 text-warning-600 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold mb-2">Autentikasi Diperlukan</h3>
        <p className="text-sm text-text-muted mb-6">
          Anda perlu masuk terlebih dahulu untuk mengakses layanan dan reservasi ini.
        </p>
        {onRequireLogin && (
          <Button variant="primary" onClick={onRequireLogin}>
            Buka Halaman Masuk
          </Button>
        )}
      </div>
    );
  }

  return <>{children}</>;
}
export default ProtectedRoute;
