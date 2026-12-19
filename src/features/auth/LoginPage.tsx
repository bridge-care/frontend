import { useState, type FormEvent } from 'react';
import { LogIn } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { loginUser } from './api';

interface LoginPageProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
  onSwitchToProviderRegister?: () => void;
}

export function LoginPage({
  onSuccess,
  onSwitchToRegister,
  onSwitchToProviderRegister,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();
  const setSession = useAuthStore((state) => state.setSession);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setCorrelationId(undefined);

    try {
      const data = await loginUser({ email, password });
      setSession(data.user, data.access_token);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setCorrelationId(err.requestId);
      } else {
        setErrorMessage('Gagal menghubungi server autentikasi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-surface-card border border-surface-border rounded-card shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-control bg-primary-600 text-white flex items-center justify-center">
          <LogIn className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-text-main">
            Masuk ke Akun
          </h2>
          <p className="text-xs text-text-muted">
            Akses layanan medis dan riwayat reservasi Anda
          </p>
        </div>
      </div>

      {errorMessage && (
        <ErrorState
          title="Autentikasi Gagal"
          description={errorMessage}
          requestId={correlationId}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="login-email"
          type="email"
          label="Alamat Email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          id="login-password"
          type="password"
          label="Kata Sandi"
          placeholder="Masukkan kata sandi"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
          Masuk Sekarang
        </Button>
      </form>

      {(onSwitchToRegister || onSwitchToProviderRegister) && (
        <div className="mt-5 pt-4 border-t border-surface-border flex flex-col gap-2 text-center">
          {onSwitchToRegister && (
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="text-xs text-primary-600 hover:underline font-medium"
            >
              Belum punya akun? Daftar sebagai Pasien
            </button>
          )}
          {onSwitchToProviderRegister && (
            <button
              type="button"
              onClick={onSwitchToProviderRegister}
              className="text-xs text-text-muted hover:text-primary-600 hover:underline font-medium"
            >
              Daftar sebagai Tenaga Medis (Dokter, Perawat, Fisioterapis)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
export default LoginPage;
