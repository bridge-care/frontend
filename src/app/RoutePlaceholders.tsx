import { Link } from 'react-router-dom';

interface RouteNoticePageProps {
  title: string;
  description: string;
}

export function RouteNoticePage({ title, description }: RouteNoticePageProps) {
  return (
    <div className="max-w-xl mx-auto bg-surface-card border border-surface-border rounded-card p-6 space-y-3">
      <h1 className="text-xl font-bold text-text-main">{title}</h1>
      <p className="text-sm text-text-muted">{description}</p>
      <Link
        to="/"
        className="inline-flex items-center px-3 py-1.5 rounded-control border border-surface-border text-xs font-medium text-primary-700 hover:bg-primary-50"
      >
        Kembali ke Beranda
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <RouteNoticePage
      title="Halaman Tidak Ditemukan"
      description="Alamat rute yang Anda tuju tidak tersedia pada aplikasi."
    />
  );
}
