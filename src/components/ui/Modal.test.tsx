import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal Component', () => {
  it('does not render when isOpen is false', () => {
    render(
      <Modal isOpen={false} onClose={() => {}} title="Konfirmasi">
        <p>Konten modal</p>
      </Modal>
    );
    expect(screen.queryByText('Konfirmasi')).not.toBeInTheDocument();
  });

  it('renders title and children when isOpen is true', () => {
    render(
      <Modal isOpen={true} onClose={() => {}} title="Konfirmasi Pesanan">
        <p>Apakah rincian sudah sesuai?</p>
      </Modal>
    );
    expect(screen.getByText('Konfirmasi Pesanan')).toBeInTheDocument();
    expect(screen.getByText('Apakah rincian sudah sesuai?')).toBeInTheDocument();
  });

  it('triggers onClose when close button is clicked', async () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Detail Kunjungan">
        <p>Data paramedis</p>
      </Modal>
    );
    await userEvent.click(screen.getByRole('button', { name: /tutup modal/i }));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
