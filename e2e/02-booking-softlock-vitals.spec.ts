import { expect, test } from '@playwright/test';
import {
  apiLogin,
  BACKEND_BASE_URL,
  loginViaUi,
  SEED_USER_PASSWORD,
  settleMidtransOrder,
} from './helpers/apiHelpers';

test.describe('Reservasi Home Care, Soft-Lock 409, dan Tanda Vital', () => {
  test('pasien memesan slot, request konkuren memicu 409, pelunasan webhook, dan perawat selesaikan layanan', async ({
    page,
    request,
  }) => {
    const patientAuth = await apiLogin(
      request,
      'sarah.santoso@bridgecare.id',
      SEED_USER_PASSWORD
    );

    const dayOffset = 10 + (Math.floor(Date.now() / 1000) % 120);
    const futureDate = new Date(Date.now() + dayOffset * 86_400_000)
      .toISOString()
      .slice(0, 10);

    await loginViaUi(page, 'sarah.santoso@bridgecare.id', SEED_USER_PASSWORD);
    await page.goto('/booking');

    const nurseCard = page
      .locator('div.rounded-card', { hasText: /Ns\. Ratna Sari/i })
      .first();
    await nurseCard.getByRole('button', { name: /Pilih Mitra/i }).click();
    await page.locator('#booking-date-picker').fill(futureDate);
    await page.locator('#booking-duration-select').selectOption('60');

    const slotButton = page
      .locator('button:not([disabled])')
      .filter({ hasText: /\d{2}[.:]\d{2}/ })
      .first();
    await slotButton.waitFor({ state: 'visible' });
    await slotButton.click();

    await page.locator('#booking-address').fill('Jl. Sudirman Kav. 21, Jakarta Selatan');

    const bookingResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/bookings') && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: /Kunci Slot & Lanjut Pembayaran/i }).click();

    const bookingRes = await bookingResponsePromise;
    expect(bookingRes.status()).toBe(201);
    const bookingBody = (await bookingRes.json()) as {
      data: {
        booking_id: string;
        booking_code: string;
        total_amount: number | string;
        payment_details: { order_id: string; gross_amount?: number | string };
      };
    };
    const reqPayload = bookingRes.request().postDataJSON() as {
      healthcare_provider_id: string;
      service_id?: string | null;
      start_time: string;
      end_time: string;
      service_address: string;
      service_latitude: number;
      service_longitude: number;
    };

    const conflictRes = await request.post(`${BACKEND_BASE_URL}/api/v1/bookings`, {
      headers: {
        Authorization: `Bearer ${patientAuth.accessToken}`,
        'Content-Type': 'application/json',
      },
      data: reqPayload,
    });
    expect(conflictRes.status()).toBe(409);

    await settleMidtransOrder(
      request,
      bookingBody.data.payment_details.order_id,
      bookingBody.data.payment_details.gross_amount ?? bookingBody.data.total_amount,
      patientAuth.accessToken
    );

    await expect(
      page.getByRole('dialog').getByText('Pesanan terkonfirmasi')
    ).toBeVisible();

    await loginViaUi(page, 'nurse.ratna@bridgecare.id', SEED_USER_PASSWORD);
    await page.goto('/provider/orders');
    const orderRow = page.locator('tr', { hasText: bookingBody.data.booking_code });
    await expect(orderRow).toBeVisible();

    await orderRow.getByRole('button', { name: /^Berangkat$/i }).click();
    await orderRow.getByRole('button', { name: /^Mulai Layanan$/i }).click();
    await orderRow.getByRole('button', { name: /^Catat Tanda Vital$/i }).click();

    const dialog = page.getByRole('dialog');
    await dialog.locator('#vitals-bp').fill('118/76');
    await dialog.locator('#vitals-hr').fill('74');
    await dialog.locator('#vitals-temp').fill('36.5');
    await dialog.locator('#vitals-spo2').fill('99');
    await dialog
      .locator('textarea')
      .first()
      .fill('Perawatan luka steril selesai tanpa tanda infeksi.');
    await dialog.getByRole('button', { name: /Simpan Ringkasan/i }).click();
    await expect(dialog).toBeHidden();

    await orderRow.getByRole('button', { name: /^Selesaikan$/i }).click();
    await expect(orderRow.getByText(/Selesai/i)).toBeVisible();
  });
});
