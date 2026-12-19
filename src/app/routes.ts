import type { UserRole } from '@/types';

export interface NavItem {
  to: string;
  label: string;
  visibility: 'PUBLIC' | 'GUEST_AND_PATIENT' | 'ALL_AUTH' | UserRole[];
}

export const APP_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Beranda', visibility: 'PUBLIC' },
  { to: '/catalog', label: 'Katalog Layanan', visibility: 'GUEST_AND_PATIENT' },
  { to: '/providers', label: 'Direktori Nakes', visibility: 'GUEST_AND_PATIENT' },
  { to: '/booking', label: 'Reservasi Home Care', visibility: ['PATIENT'] },
  { to: '/consultation', label: 'Telekonsultasi', visibility: ['PATIENT', 'DOCTOR'] },
  {
    to: '/provider/orders',
    label: 'Pesanan Kunjungan',
    visibility: ['DOCTOR', 'NURSE', 'PHYSIOTHERAPIST'],
  },
  { to: '/ambulance/request', label: 'Ambulans Darurat', visibility: ['PATIENT'] },
  { to: '/ambulance/driver', label: 'Tugas Ambulans', visibility: ['AMBULANCE_DRIVER'] },
  {
    to: '/ambulance/radar',
    label: 'Radar Armada',
    visibility: ['DISPATCHER', 'ADMIN'],
  },
  { to: '/billing', label: 'Tagihan', visibility: ['PATIENT'] },
  { to: '/admin', label: 'Administrasi', visibility: ['ADMIN'] },
  { to: '/profile', label: 'Profil & Rekam Medis', visibility: 'ALL_AUTH' },
];

export function getVisibleNavItems(
  isAuthenticated: boolean,
  role: UserRole | undefined
): NavItem[] {
  return APP_NAV_ITEMS.filter((item) => {
    if (item.visibility === 'PUBLIC') return true;
    if (item.visibility === 'GUEST_AND_PATIENT') {
      return !isAuthenticated || role === 'PATIENT';
    }
    if (item.visibility === 'ALL_AUTH') {
      return isAuthenticated;
    }
    if (!isAuthenticated || !role) return false;
    return item.visibility.includes(role);
  });
}
