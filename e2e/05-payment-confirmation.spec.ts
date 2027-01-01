import { expect, test } from '@playwright/test';

const patient = {
  id: '00000000-0000-4000-8000-000000000001',
  role: 'PATIENT',
  full_name: 'Pasien Uji',
  is_verified: true,
};
const requestId = '00000000-0000-4000-8000-000000000002';
const orderId = 'ORDER-AMB-E2E';
const payment = () => ({
  id: 'payment-1',
  order_id: orderId,
  ambulance_request_id: requestId,
  gross_amount: '185000',
  service_type: 'AMBULANCE',
  patient_id: patient.id,
  transaction_status: 'pending',
  target_status: 'ARRIVED_HOSPITAL',
  payment_token: 'mock-token',
  expiry_time: new Date(Date.now() + 86_400_000).toISOString(),
  created_at: new Date().toISOString(),
});

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/auth/refresh', (route) =>
    route.fulfill({ json: { success: true, data: { access_token: 'mock-token' } } })
  );
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ json: { success: true, data: patient } })
  );
  await page.addInitScript(() => {
    window.snap = { pay: (_token, callbacks) => callbacks?.onSuccess?.({}) };
  });
});

for (const target of ['COMPLETED', 'REQUIRES_REFUND']) {
  test(`pembayaran menunggu keputusan server: ${target}`, async ({ page }) => {
    let detail = payment();
    let finalReads = 0;
    await page.route('**/api/v1/payments?*', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: new URL(route.request().url()).searchParams.has('service_type')
            ? []
            : [detail],
          meta: { page: 1, total_records: 1, total_pages: 1 },
        },
      })
    );
    await page.route(`**/api/v1/payments/${orderId}`, (route) => {
      if (detail.target_status === target) finalReads += 1;
      return route.fulfill({ json: { success: true, data: detail } });
    });
    await page.goto('/billing');
    await page.getByRole('button', { name: 'Bayar Sekarang' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Bayar via Midtrans Snap' }).click();
    await expect(dialog.getByRole('status')).toHaveText(
      'Pembayaran diterima. Pesanan sedang dikonfirmasi.'
    );
    await expect(
      dialog.getByRole('button', { name: 'Bayar via Midtrans Snap' })
    ).toHaveCount(0);
    if (target === 'COMPLETED') {
      await page.reload();
      await expect(
        page.getByRole('button', { name: 'Lihat Status Pembayaran' })
      ).toBeVisible();
      await expect(page.getByRole('button', { name: 'Bayar Sekarang' })).toHaveCount(0);
    } else {
      await dialog.getByRole('button', { name: 'Tutup Dialog' }).click();
      await page.getByLabel('Filter jenis layanan').selectOption('BOOKING');
      await expect(page.getByText(orderId, { exact: true })).toHaveCount(0);
    }
    detail = { ...detail, transaction_status: 'settlement', target_status: target };
    await expect.poll(() => finalReads).toBeGreaterThan(0);
    if (target === 'REQUIRES_REFUND')
      await page.getByLabel('Filter jenis layanan').selectOption('');
    await expect(page.getByRole('table').getByRole('status')).toContainText(
      target === 'COMPLETED' ? 'Pesanan terkonfirmasi' : 'Dana akan dikembalikan.'
    );
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.keys(sessionStorage).some((key) => key.startsWith('bridgecare:payment:'))
        )
      )
      .toBe(false);
  });
}

test('tagihan ambulans menyusul setelah pasien tiba di rumah sakit', async ({ page }) => {
  let first = true;
  await page.route(`**/api/v1/ambulance/requests/${requestId}`, (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          request_id: requestId,
          request_code: 'AMB-E2E',
          status: 'ARRIVED_HOSPITAL',
          pickup_address: 'Jl. Thamrin',
          pickup_latitude: -6.2088,
          pickup_longitude: 106.8456,
          total_fare: '185000',
        },
      },
    })
  );
  await page.route('**/api/v1/**/ws-ticket', (route) => route.fulfill({ status: 403 }));
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.abort());
  await page.route(`**/api/v1/payments/${orderId}`, (route) => {
    if (first) {
      first = false;
      return route.fulfill({
        status: 404,
        json: { success: false, error: { message: 'Not found' } },
      });
    }
    return route.fulfill({ json: { success: true, data: payment() } });
  });
  await page.goto(`/ambulance/tracking/${requestId}`);
  await expect(page.getByText('Tagihan ambulans sedang disiapkan.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bayar Tagihan Ambulans' })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText('Tagihan ambulans sedang disiapkan.')).toHaveCount(0);
});
