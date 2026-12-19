import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DevWebhookSimulator } from './DevWebhookSimulator';

describe('DevWebhookSimulator', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mengirim simulasi settlement sukses serta menangani HTTP 500 dan gagal jaringan', async () => {
    const user = userEvent.setup();
    const onSimulateStart = vi.fn();
    const onSimulateSuccess = vi.fn();
    const onSimulateError = vi.fn();
    const onSimulateEnd = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ success: true }),
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () =>
          Promise.resolve({
            error: { message: 'Server key belum diisi' },
            meta: { request_id: 'req-wh-500' },
          }),
        headers: new Headers(),
      })
      .mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <DevWebhookSimulator
        orderId="ORDER-1"
        grossAmount={150000}
        isProcessing={false}
        onSimulateStart={onSimulateStart}
        onSimulateSuccess={onSimulateSuccess}
        onSimulateError={onSimulateError}
        onSimulateEnd={onSimulateEnd}
      />
    );

    await user.click(screen.getByRole('button', { name: /Kirim Webhook Lunas/i }));
    await waitFor(() => {
      expect(onSimulateSuccess).toHaveBeenCalledWith('CONFIRMED');
    });

    await user.click(screen.getByRole('button', { name: /Kirim Webhook Expire/i }));
    await waitFor(() => {
      expect(onSimulateError).toHaveBeenCalledWith(
        'Server key belum diisi',
        'req-wh-500'
      );
    });

    await user.click(screen.getByRole('button', { name: /Kirim Webhook Lunas/i }));
    await waitFor(() => {
      expect(onSimulateError).toHaveBeenCalledWith(
        'Gagal menghubungi middleware simulasi callback lokal.'
      );
    });
  });
});
