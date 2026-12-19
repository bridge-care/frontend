import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function CrashComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Komponen gagal dimuat');
  }
  return <div>Konten Normal</div>;
}

describe('ErrorBoundary Component', () => {
  it('renders fallback error UI when child throws and recovers on reset', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    const { rerender } = render(
      <ErrorBoundary>
        <CrashComponent shouldThrow={shouldThrow} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Terjadi Kesalahan Aplikasi')).toBeInTheDocument();
    expect(screen.getByText('Komponen gagal dimuat')).toBeInTheDocument();

    shouldThrow = false;
    rerender(
      <ErrorBoundary>
        <CrashComponent shouldThrow={shouldThrow} />
      </ErrorBoundary>
    );

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));
    expect(screen.getByText('Konten Normal')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
