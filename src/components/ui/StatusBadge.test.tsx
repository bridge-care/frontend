import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge Component', () => {
  it('renders confirmed status with indonesian label', () => {
    render(<StatusBadge status="CONFIRMED" />);
    expect(screen.getByText('Terkonfirmasi')).toBeInTheDocument();
  });

  it('renders custom label when provided', () => {
    render(<StatusBadge status="IN_TRANSIT" customLabel="Menuju Lokasi" />);
    expect(screen.getByText('Menuju Lokasi')).toBeInTheDocument();
  });

  it('applies red styling for requires refund status', () => {
    render(<StatusBadge status="REQUIRES_REFUND" />);
    const badge = screen.getByText('Perlu Pengembalian Dana');
    expect(badge.className).toContain('text-red-800');
  });
});
