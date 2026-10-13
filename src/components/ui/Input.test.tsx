import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { Input } from './Input';

describe('Input Component', () => {
  it('renders input with label and placeholder', () => {
    render(<Input id="nama" label="Nama Pasien" placeholder="Masukkan nama" />);
    expect(screen.getByLabelText(/nama pasien/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/masukkan nama/i)).toBeInTheDocument();
  });

  it('renders error message', () => {
    render(<Input id="email" label="Email" error="Format email tidak valid" />);
    expect(screen.getByText(/format email tidak valid/i)).toBeInTheDocument();
  });

  it('accepts typing input value', async () => {
    render(<Input id="telepon" label="Telepon" />);
    const input = screen.getByLabelText(/telepon/i);
    await userEvent.type(input, '08123456789');
    expect(input).toHaveValue('08123456789');
  });
});
