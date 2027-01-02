import { expect, test } from '@playwright/test';
import {
  apiLogin,
  BACKEND_BASE_URL,
  loginViaUi,
  SEED_USER_PASSWORD,
  settleMidtransOrder,
} from './helpers/apiHelpers';

test.describe('Telekonsultasi WebSocket, Penutupan Kode 1000, dan Resep Obat', () => {
  test('dua konteks pasien dan dokter bertukar pesan langsung, dokter akhiri sesi tanpa reconnect loop, lalu kirim resep', async ({
    browser,
    request,
  }) => {
    const patientAuth = await apiLogin(
      request,
      'sarah.santoso@bridgecare.id',
      SEED_USER_PASSWORD
    );
    const doctorAuth = await apiLogin(
      request,
      'doctor.handoko@bridgecare.id',
      SEED_USER_PASSWORD
    );

    const scheduleSetupRes = await request.put(
      `${BACKEND_BASE_URL}/api/v1/doctors/me/schedules`,
      {
        headers: { Authorization: `Bearer ${doctorAuth.accessToken}` },
        data: {
          schedules: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
            day_of_week: day,
            start_time: '00:00',
            end_time: '23:59',
            max_quota: 20,
            is_active: true,
          })),
        },
      }
    );
    expect(scheduleSetupRes.ok()).toBeTruthy();

    try {
      const patientContext = await browser.newContext({
        permissions: ['camera', 'microphone'],
      });
      const doctorContext = await browser.newContext({
        permissions: ['camera', 'microphone'],
      });
      const patientPage = await patientContext.newPage();
      const doctorPage = await doctorContext.newPage();

      const patientWsUrls: string[] = [];
      let patientTicketCalls = 0;
      patientPage.on('websocket', (ws) => {
        if (ws.url().includes('/ws/consultations')) {
          patientWsUrls.push(ws.url());
        }
      });
      patientPage.on('request', (req) => {
        if (req.url().includes('/ws-ticket')) {
          patientTicketCalls += 1;
        }
      });

      await loginViaUi(patientPage, 'sarah.santoso@bridgecare.id', SEED_USER_PASSWORD);
      await patientPage.goto('/consultation');
      await expect(patientPage.getByText(/Dr\. Handoko/i).first()).toBeVisible();

      const createPromise = patientPage.waitForResponse(
        (res) =>
          res.url().includes('/api/v1/consultations') && res.request().method() === 'POST'
      );
      await patientPage
        .getByRole('button', { name: /^Konsultasi$/i })
        .first()
        .click();
      const createRes = await createPromise;
      expect(createRes.status()).toBe(201);
      const createBody = (await createRes.json()) as {
        data: {
          consultation_id: string;
          price: number | string;
          payment_details: { order_id: string; gross_amount?: number | string };
        };
      };
      const consultationId = createBody.data.consultation_id;

      await settleMidtransOrder(
        request,
        createBody.data.payment_details.order_id,
        createBody.data.payment_details.gross_amount ?? createBody.data.price,
        patientAuth.accessToken
      );

      await patientPage.goto(`/consultation/${consultationId}/room`);
      await loginViaUi(doctorPage, 'doctor.handoko@bridgecare.id', SEED_USER_PASSWORD);
      await doctorPage.goto(`/consultation/${consultationId}/room`);

      await expect(
        doctorPage.getByRole('button', { name: /Akhiri Konsultasi/i })
      ).toBeVisible();
      expect(patientWsUrls.length).toBeGreaterThanOrEqual(1);
      for (const url of patientWsUrls) {
        expect(url).toContain('ticket=');
        expect(url).not.toContain('token=');
        expect(url).not.toContain('access_token=');
      }

      await patientPage
        .getByLabel('Tulis pesan klinis')
        .fill('Selamat siang Dok, saya demam');
      await patientPage.getByRole('button', { name: 'Kirim pesan' }).click();
      await expect(doctorPage.getByText('Selamat siang Dok, saya demam')).toBeVisible();

      await doctorPage
        .getByLabel('Tulis pesan klinis')
        .fill('Baik Ibu Sarah, sejak kapan demamnya?');
      await doctorPage.getByRole('button', { name: 'Kirim pesan' }).click();
      await expect(
        patientPage.getByText('Baik Ibu Sarah, sejak kapan demamnya?')
      ).toBeVisible();

      const ticketsBeforeEnd = patientTicketCalls;
      await doctorPage.getByRole('button', { name: /Akhiri Konsultasi/i }).click();
      await expect(
        patientPage.getByText(/Sesi Telekonsultasi Berakhir/i).first()
      ).toBeVisible();

      await patientPage.waitForTimeout(2500);
      expect(patientTicketCalls).toBe(ticketsBeforeEnd);

      await doctorPage.goto(`/consultation/${consultationId}/prescription`);
      await doctorPage
        .locator('#consultation-medical-summary')
        .fill('Observasi febris hari ke-2, anjuran cairan cukup dan antipiretik.');
      await doctorPage.getByLabel('Nama obat 1').fill('Paracetamol 500mg');
      await doctorPage.getByLabel('Dosis obat 1').fill('3x1 sesudah makan');
      await doctorPage.getByRole('button', { name: /Kirim Resume & Resep/i }).click();
      await doctorPage.waitForURL(`**/consultation/${consultationId}/summary`);

      await patientPage.goto(`/consultation/${consultationId}/summary`);
      await expect(patientPage.getByText(/Observasi febris hari ke-2/i)).toBeVisible();
      await expect(patientPage.getByText(/Paracetamol 500mg/i)).toBeVisible();

      await doctorContext.close();
      await patientContext.close();
    } finally {
      await request.put(`${BACKEND_BASE_URL}/api/v1/doctors/me/schedules`, {
        headers: { Authorization: `Bearer ${doctorAuth.accessToken}` },
        data: {
          schedules: [1, 2, 3, 4, 5].map((day) => ({
            day_of_week: day,
            start_time: '09:00',
            end_time: '17:00',
            max_quota: 10,
            is_active: true,
          })),
        },
      });
    }
  });
});
