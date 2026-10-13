import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Button } from './Button';

describe('Button Component', () => {
  it('renders button with label', () => {
    render(<Button>Simpan Data</Button>);
    expect(screen.getByRole('button', { name: /simpan data/i })).toBeInTheDocument();
  });

  it('handles click event', async () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Klik Saya</Button>);
    await userEvent.click(screen.getByRole('button', { name: /klik saya/i }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders disabled state when isLoading is true', () => {
    render(<Button isLoading>Memuat</Button>);
    const button = screen.getByRole('button', { name: /memuat/i });
    expect(button).toBeDisabled();
  });

  it('applies danger variant styling', () => {
    render(<Button variant="danger">Hapus</Button>);
    const button = screen.getByRole('button', { name: /hapus/i });
    expect(button.className).toContain('bg-status-danger');
  });
});
