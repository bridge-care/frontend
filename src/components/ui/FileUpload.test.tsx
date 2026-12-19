import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FileUpload } from './FileUpload';
import { apiClient } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
  ApiError: class ApiError extends Error {
    statusCode = 400;
  },
}));

describe('FileUpload Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects disallowed file extensions', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { container } = render(<FileUpload label="Unggah STR" autoUpload={false} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(['abc'], 'script.exe', {
      type: 'application/octet-stream',
    });

    await user.upload(input, badFile);
    expect(screen.getByText(/format berkas tidak diizinkan/i)).toBeInTheDocument();

    const spoofedFile = new File(['<html>'], 'str.pdf', { type: 'text/html' });
    await user.upload(input, spoofedFile);
    expect(screen.getByText(/format berkas tidak diizinkan/i)).toBeInTheDocument();
  });

  it('uploads valid PDF document when autoUpload is enabled', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      id: 'f-1',
      filename: 'str.pdf',
      mime_type: 'application/pdf',
      size_bytes: 128,
      url: '/uploads/str.pdf',
    });
    const onUploadSuccess = vi.fn();

    const { container } = render(
      <FileUpload label="Unggah STR" autoUpload onUploadSuccess={onUploadSuccess} />
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const validFile = new File(['%PDF-1.4'], 'str.pdf', { type: 'application/pdf' });

    await userEvent.upload(input, validFile);

    await waitFor(() => {
      expect(onUploadSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ url: '/uploads/str.pdf' })
      );
    });
    expect(screen.getByText('Berhasil')).toBeInTheDocument();
  });

  it('allows clearing selected file', async () => {
    const onClear = vi.fn();
    const { container } = render(
      <FileUpload label="Unggah SIP" autoUpload={false} onClear={onClear} />
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const validFile = new File(['img'], 'sip.png', { type: 'image/png' });

    await userEvent.upload(input, validFile);
    expect(screen.getByText('sip.png')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /hapus berkas/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('sip.png')).not.toBeInTheDocument();
  });

  it('handles drag over, leave, drop, and keyboard activation', async () => {
    const onFileSelect = vi.fn();
    render(
      <FileUpload label="Drop STR" autoUpload={false} onFileSelect={onFileSelect} />
    );
    const dropzone = screen.getByRole('button', { name: 'Drop STR' });
    fireEvent.dragOver(dropzone);
    fireEvent.dragLeave(dropzone);
    fireEvent.keyDown(dropzone, { key: 'Enter' });

    const droppedFile = new File(['img'], 'drop.png', { type: 'image/png' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [droppedFile] } });
    await waitFor(() => {
      expect(onFileSelect).toHaveBeenCalledWith(droppedFile);
    });
  });
});
