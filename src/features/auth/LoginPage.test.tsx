import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { LoginPage } from './LoginPage';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      post: vi.fn(),
    },
  };
});

describe('LoginPage Component', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('logs user into in-memory auth store and triggers onSuccess', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      access_token: 'jwt-mem-token',
      token_type: 'Bearer',
      expires_in: 900,
      user: {
        id: 'usr-1',
        email: 'sarah@bridgecare.id',
        full_name: 'Sarah Santoso',
        role: 'PATIENT',
        is_verified: true,
      },
    });
    const onSuccess = vi.fn();

    render(<LoginPage onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/alamat email/i), 'sarah@bridgecare.id');
    await userEvent.type(screen.getByLabelText(/kata sandi/i), 'Patient123!');
    await userEvent.click(screen.getByRole('button', { name: /masuk sekarang/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/auth/login',
        { email: 'sarah@bridgecare.id', password: 'Patient123!' },
        { skipAuthRefresh: true }
      );
      expect(useAuthStore.getState().accessToken).toBe('jwt-mem-token');
      expect(useAuthStore.getState().user?.full_name).toBe('Sarah Santoso');
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('renders error alert with correlation ID when login fails', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(
      new ApiError({
        message: 'Email atau kata sandi salah',
        statusCode: 401,
        code: 'UNAUTHORIZED',
        requestId: 'req-login-401',
      })
    );

    render(<LoginPage />);

    await userEvent.type(screen.getByLabelText(/alamat email/i), 'bad@bridgecare.id');
    await userEvent.type(screen.getByLabelText(/kata sandi/i), 'wrongpass');
    await userEvent.click(screen.getByRole('button', { name: /masuk sekarang/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email atau kata sandi salah');
      expect(screen.getByText(/ID Korelasi: req-logi/i)).toBeInTheDocument();
    });
  });

  it('invokes patient and provider registration callbacks', async () => {
    const onPatient = vi.fn();
    const onProvider = vi.fn();
    render(
      <LoginPage onSwitchToRegister={onPatient} onSwitchToProviderRegister={onProvider} />
    );

    await userEvent.click(screen.getByRole('button', { name: /daftar sebagai pasien/i }));
    await userEvent.click(
      screen.getByRole('button', { name: /daftar sebagai tenaga medis/i })
    );

    expect(onPatient).toHaveBeenCalledTimes(1);
    expect(onProvider).toHaveBeenCalledTimes(1);
  });
});
