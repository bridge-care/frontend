import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { X, LogIn, LogOut, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { UserProfile } from '@/types';
import type { NavItem } from './routes';

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: NavItem[];
  isAuthenticated: boolean;
  user: UserProfile | null;
  onLogout: () => void;
  onNavigateLogin: () => void;
  onNavigateRegister: () => void;
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  navItems,
  isAuthenticated,
  user,
  onLogout,
  onNavigateLogin,
  onNavigateRegister,
}: MobileNavDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi seluler"
      className="fixed inset-0 z-50 lg:hidden flex"
    >
      <div
        className="fixed inset-0 bg-text-main/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-72 max-w-[85vw] bg-surface-card h-full border-r border-surface-border flex flex-col shadow-lg">
        <div className="h-16 px-4 border-b border-surface-border flex items-center justify-between">
          <span className="font-bold text-base text-text-main">Navigasi Bridge Care</span>
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-control text-text-muted hover:bg-surface-muted hover:text-text-main"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `min-h-[44px] px-3 rounded-control flex items-center text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-semibold'
                    : 'text-text-main hover:bg-surface-muted'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-surface-border bg-surface-bg space-y-3">
          {isAuthenticated && user ? (
            <>
              <div>
                <p className="text-sm font-semibold text-text-main truncate">
                  {user.full_name}
                </p>
                <p className="text-xs font-semibold text-primary-700 uppercase">
                  {user.role}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full min-h-[44px]"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                Keluar
              </Button>
            </>
          ) : (
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                className="w-full min-h-[44px]"
                onClick={() => {
                  onClose();
                  onNavigateLogin();
                }}
                leftIcon={<LogIn className="w-4 h-4" />}
              >
                Masuk
              </Button>
              <Button
                type="button"
                variant="primary"
                className="w-full min-h-[44px]"
                onClick={() => {
                  onClose();
                  onNavigateRegister();
                }}
                leftIcon={<UserPlus className="w-4 h-4" />}
              >
                Daftar Akun
              </Button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
