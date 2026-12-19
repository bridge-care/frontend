import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCog } from 'lucide-react';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { fetchMyProfile } from './api';
import { ProfileEditForm } from './ProfileEditForm';

export function ProfileMedicalRecordPage() {
  const queryClient = useQueryClient();
  const { user, accessToken, setSession } = useAuthStore();

  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['myProfile', user?.id ?? null],
    queryFn: fetchMyProfile,
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-80 w-full rounded-card" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorState
          title="Gagal Memuat Profil Akun"
          description={
            error instanceof ApiError
              ? error.message
              : 'Data profil dan rekam medis tidak dapat dimuat.'
          }
          requestId={error instanceof ApiError ? error.requestId : undefined}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-surface-card border border-surface-border rounded-card p-6 shadow-xs space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-surface-border">
        <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center">
          <UserCog className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-main">
            Profil & Rekam Medis
          </h1>
          <p className="text-xs text-text-muted">
            {profile.email} ({profile.role})
          </p>
        </div>
      </div>

      <ProfileEditForm
        key={profile.updated_at}
        profile={profile}
        onSaved={(updated) => {
          queryClient.setQueryData(['myProfile'], updated);
          if (user && accessToken) {
            setSession(
              {
                ...user,
                full_name: updated.full_name,
                is_verified: updated.provider
                  ? updated.provider.is_verified
                  : user.is_verified,
              },
              accessToken
            );
          }
        }}
      />
    </div>
  );
}
export default ProfileMedicalRecordPage;
