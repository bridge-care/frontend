import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { Textarea } from './Textarea';

describe('Textarea Component', () => {
  it('renders label, character count, and accepts text input', async () => {
    render(
      <Textarea
        id="notes"
        label="Catatan Klinis"
        placeholder="Tuliskan catatan"
        showCharCount
        maxLength={200}
      />
    );

    const area = screen.getByLabelText(/catatan klinis/i);
    await userEvent.type(area, 'Keluhan demam');
    expect(area).toHaveValue('Keluhan demam');
  });

  it('renders error state', () => {
    render(<Textarea id="notes-err" label="Catatan" error="Wajib diisi" />);
    const area = screen.getByLabelText(/catatan/i);
    expect(area).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Wajib diisi')).toBeInTheDocument();
  });
});
