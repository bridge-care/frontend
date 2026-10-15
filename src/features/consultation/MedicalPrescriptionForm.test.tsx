import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MedicalPrescriptionForm } from './MedicalPrescriptionForm';
import { apiClient } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

describe('MedicalPrescriptionForm Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  const renderComponent = (props: { onSuccess?: () => void; onCancel?: () => void } = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MedicalPrescriptionForm
          consultationId="c-test-123"
          onSuccess={props.onSuccess || vi.fn()}
          onCancel={props.onCancel || vi.fn()}
        />
      </QueryClientProvider>
    );
  };

  it('renders form elements properly', () => {
    renderComponent();
    expect(
      screen.getByText(/Resume Diagnosa & Resep Obat Elektronik/i)
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(/Tuliskan anamnesis singkat/i)
    ).toBeInTheDocument();
  });

  it('submits medical summary and prescription successfully', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { success: true },
    } as never);

    const onSuccess = vi.fn();
    renderComponent({ onSuccess });

    const summaryInput = screen.getByPlaceholderText(/Tuliskan anamnesis singkat/i);
    await userEvent.type(summaryInput, 'Pasien mengalami demam dan batuk 3 hari');

    const drugNameInput = screen.getByPlaceholderText(/Nama obat & sediaan/i);
    await userEvent.type(drugNameInput, 'Amoxicillin 500mg');

    const dosageInput = screen.getByPlaceholderText(/Dosis/i);
    await userEvent.type(dosageInput, '3x1 tablet sesudah makan');

    const submitBtn = screen.getByRole('button', { name: /Kirim Resume & Resep/i });
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/consultations/c-test-123/summary',
        expect.objectContaining({
          medical_summary: 'Pasien mengalami demam dan batuk 3 hari',
          prescription_data: {
            medicines: [
              {
                name: 'Amoxicillin 500mg',
                dosage: '3x1 tablet sesudah makan',
                quantity: 1,
              },
            ],
          },
        })
      );
    });

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });
});
