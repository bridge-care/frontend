import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { DatePicker } from './DatePicker';

describe('DatePicker Component', () => {
  it('renders date input and handles value change', () => {
    const handleChange = vi.fn();
    render(
      <DatePicker
        id="visit-date"
        label="Tanggal Kunjungan"
        value="2026-12-20"
        onChange={handleChange}
      />
    );

    const input = screen.getByLabelText(/tanggal kunjungan/i);
    fireEvent.change(input, { target: { value: '2026-12-21' } });
    expect(handleChange).toHaveBeenCalled();
  });

  it('displays helper text or error message', () => {
    render(<DatePicker id="dob" label="Tanggal Lahir" error="Tanggal tidak valid" />);
    expect(screen.getByLabelText(/tanggal lahir/i)).toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(screen.getByText('Tanggal tidak valid')).toBeInTheDocument();
  });
});
