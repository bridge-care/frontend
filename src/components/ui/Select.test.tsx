import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Select } from './Select';

describe('Select Component', () => {
  it('renders options, placeholder, and supports selecting an option', async () => {
    const handleChange = vi.fn();
    render(
      <Select
        id="role-select"
        label="Peran Medis"
        required
        placeholder="Pilih peran"
        defaultValue=""
        onChange={handleChange}
        options={[
          { value: 'DOCTOR', label: 'Dokter' },
          { value: 'NURSE', label: 'Perawat' },
        ]}
      />
    );

    const select = screen.getByLabelText(/peran medis/i);
    await userEvent.selectOptions(select, 'NURSE');
    expect(select).toHaveValue('NURSE');
    expect(handleChange).toHaveBeenCalled();
  });

  it('renders error text and marks aria-invalid', () => {
    render(
      <Select
        id="err-select"
        label="Kategori"
        error="Kategori wajib dipilih"
        options={[{ value: 'A', label: 'A' }]}
      />
    );
    const select = screen.getByLabelText(/kategori/i);
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Kategori wajib dipilih')).toBeInTheDocument();
  });
});
