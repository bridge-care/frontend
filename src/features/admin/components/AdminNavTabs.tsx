import { NavLink } from 'react-router-dom';

const adminTabs = [
  { to: '/admin', label: 'Metrik & Audit' },
  { to: '/admin/providers', label: 'Verifikasi Nakes' },
  { to: '/admin/catalog', label: 'Katalog Layanan' },
  { to: '/admin/fleets', label: 'Armada Ambulans' },
  { to: '/admin/finance', label: 'Ledger & Refund' },
];

export function AdminNavTabs() {
  return (
    <nav
      aria-label="Navigasi modul admin"
      className="flex flex-wrap gap-2 pb-3 border-b border-surface-border"
    >
      {adminTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === '/admin'}
          className={({ isActive }) =>
            `px-3 py-1.5 rounded-control text-xs font-medium border transition-colors ${
              isActive
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-surface-card text-text-muted border-surface-border hover:text-text-main hover:bg-surface-muted'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
