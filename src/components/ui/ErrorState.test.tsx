import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ErrorState } from './ErrorState';

describe('ErrorState Component', () => {
  it('renders error description, correlation ID, and retry button', async () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Gagal Memuat Katalog"
        description="Terjadi kendala saat mengambil data."
        requestId="abcdef12-3456-7890"
        onRetry={onRetry}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Gagal Memuat Katalog')).toBeInTheDocument();
    expect(screen.getByText(/ID Korelasi: abcdef12/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
