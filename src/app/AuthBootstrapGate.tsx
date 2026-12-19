import { useEffect, useRef, type ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { bootstrapAuthSession } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';

interface AuthBootstrapGateProps {
  children: ReactNode;
}

export function AuthBootstrapGate({ children }: AuthBootstrapGateProps) {
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void bootstrapAuthSession();
  }, []);

  if (isBootstrapping) {
    return (
      <div className="min-h-screen bg-surface-bg p-6 space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="max-w-7xl mx-auto space-y-4">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
