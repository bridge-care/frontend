import { useAuthStore } from '@/stores/authStore';
import { GuestOverviewSection } from './GuestOverviewSection';
import { RoleSummarySection } from './RoleSummarySection';

export function DashboardPage() {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <GuestOverviewSection />;
  }

  return <RoleSummarySection user={user} />;
}

export default DashboardPage;
