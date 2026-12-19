import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LogIn, LogOut, Menu, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { getVisibleNavItems } from './routes';
import { MobileNavDrawer } from './MobileNavDrawer';

export function AppShell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, clearAuth } = useAuthStore();
  const { isSidebarOpen, toggleSidebar } = useUiStore();

  const navItems = getVisibleNavItems(isAuthenticated, user?.role);

  const handleLogout = async () => {
    try {
      await apiClient.post('/api/v1/auth/logout', undefined, {
        skipAuthRefresh: true,
      });
    } catch {
      clearAuth();
    } finally {
      clearAuth();
      queryClient.clear();
      navigate('/auth/login');
    }
  };

  return (
    <div className="min-h-screen bg-surface-bg text-text-main flex flex-col font-sans">
      <header className="h-16 border-b border-surface-border bg-surface-card px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40 shadow-xs">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            aria-label="Buka menu navigasi"
            onClick={toggleSidebar}
            className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-control text-text-main hover:bg-surface-muted"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-control bg-primary-600 text-white flex items-center justify-center font-bold text-lg">
              B
            </div>
            <div>
              <span className="text-base font-bold tracking-tight block leading-tight">
                Bridge Care
              </span>
              <span className="text-xs text-text-muted hidden sm:block">
                Layanan Medis & Logistik Terpadu
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-1 ml-2 overflow-x-auto"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-control text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700 font-semibold'
                      : 'text-text-muted hover:text-text-main hover:bg-surface-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <span className="text-xs font-bold block">{user.full_name}</span>
                <span className="text-[10px] text-primary-700 uppercase tracking-wider font-semibold">
                  {user.role}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleLogout()}
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
              >
                Keluar
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/auth/login')}
                leftIcon={<LogIn className="w-3.5 h-3.5" />}
              >
                Masuk
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => navigate('/auth/register/patient')}
                leftIcon={<UserCheck className="w-3.5 h-3.5" />}
              >
                Daftar Akun
              </Button>
            </div>
          )}
        </div>
      </header>

      <MobileNavDrawer
        isOpen={isSidebarOpen}
        onClose={toggleSidebar}
        navItems={navItems}
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={() => void handleLogout()}
        onNavigateLogin={() => navigate('/auth/login')}
        onNavigateRegister={() => navigate('/auth/register/patient')}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
