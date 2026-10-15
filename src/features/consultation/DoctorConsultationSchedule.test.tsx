import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DoctorConsultationSchedule } from './DoctorConsultationSchedule';
import { apiClient } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('DoctorConsultationSchedule Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  const renderComponent = (props: {
    onJoinRoom?: (id: string) => void;
    onInitiatePayment?: (p: {
      orderId: string;
      snapToken: string;
      amount: number;
      consultationId: string;
    }) => void;
  } = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <DoctorConsultationSchedule
          onJoinRoom={props.onJoinRoom || vi.fn()}
          onInitiatePayment={props.onInitiatePayment || vi.fn()}
        />
      </QueryClientProvider>
    );
  };

  it('renders doctors list and initiates consultation', async () => {
    vi.mocked(apiClient.get).mockImplementation((url: string) => {
      if (url === '/api/v1/consultations') {
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      if (url.includes('/api/v1/providers')) {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'doc-01',
                name: 'dr. Handoko, Sp.PD',
                specialization: 'Dokter Spesialis Penyakit Dalam',
                isVerified: true,
                price: 150000,
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          consultation_id: 'c-new-01',
          payment_details: {
            order_id: 'ORDER-01',
            snap_token: 'snap-token-01',
          },
          price: 150000,
        },
      },
    });

    const onInitiatePayment = vi.fn();
    renderComponent({ onInitiatePayment });

    await waitFor(() => {
      expect(screen.getByText('dr. Handoko, Sp.PD')).toBeInTheDocument();
    });

    const consultButtons = screen.getAllByRole('button', { name: /Konsultasi/i });
    await userEvent.click(consultButtons[0]);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/api/v1/consultations', {
        doctor_id: 'doc-01',
      });
    });

    await waitFor(() => {
      expect(onInitiatePayment).toHaveBeenCalledWith({
        orderId: 'ORDER-01',
        snapToken: 'snap-token-01',
        amount: 150000,
        consultationId: 'c-new-01',
      });
    });
  });
});
