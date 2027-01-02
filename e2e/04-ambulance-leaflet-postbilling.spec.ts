import { expect, test } from '@playwright/test';
import {
  apiLogin,
  BACKEND_BASE_URL,
  loginViaUi,
  SEED_USER_PASSWORD,
  settleMidtransOrder,
} from './helpers/apiHelpers';

test.describe('Panggilan Ambulans, Peta Leaflet, Telemetri GPS, dan Tagihan', () => {
  test('pasien memanggil ambulans dalam poligon DKI, pengemudi memperbarui lokasi hingga tiba di RS, lalu lunasi tagihan', async ({
    browser,
    request,
  }) => {
    const adminAuth = await apiLogin(request, 'admin@bridgecare.id', SEED_USER_PASSWORD);
    const fleetsRes = await request.get(`${BACKEND_BASE_URL}/api/v1/admin/fleets`, {
      headers: { Authorization: `Bearer ${adminAuth.accessToken}` },
    });
    expect(fleetsRes.ok()).toBeTruthy();
    const fleetsJson = (await fleetsRes.json()) as {
      data: Array<{
        id: string;
        vehicle_plate_number: string;
        driver_id: string;
        operational_status: string;
      }>;
    };
    const busyFleets = fleetsJson.data.filter(
      (f) => f.operational_status !== 'AVAILABLE'
    );
    for (const f of busyFleets) {
      await request.put(`${BACKEND_BASE_URL}/api/v1/admin/fleets/${f.id}`, {
        headers: { Authorization: `Bearer ${adminAuth.accessToken}` },
        data: { operational_status: 'AVAILABLE' },
      });
    }

    const patientAuth = await apiLogin(
      request,
      'sarah.santoso@bridgecare.id',
      SEED_USER_PASSWORD
    );
    const patientContext = await browser.newContext({
      geolocation: { latitude: -6.2088, longitude: 106.8456 },
      permissions: ['geolocation'],
    });
    const patientPage = await patientContext.newPage();

    await loginViaUi(patientPage, 'sarah.santoso@bridgecare.id', SEED_USER_PASSWORD);
    await patientPage.goto('/ambulance/request');
    await expect(patientPage.locator('.leaflet-container')).toBeVisible();

    await patientPage
      .locator('#ambulance-pickup-address')
      .fill('Jl. Thamrin No. 1, Jakarta Pusat');

    const dispatchPromise = patientPage.waitForResponse(
      (res) =>
        res.url().includes('/api/v1/ambulance/requests') &&
        res.request().method() === 'POST'
    );
    await patientPage.getByRole('button', { name: /Panggil Ambulans Darurat/i }).click();
    const dispatchRes = await dispatchPromise;
    expect(dispatchRes.status()).toBe(201);
    const dispatchBody = (await dispatchRes.json()) as {
      data: {
        request_id: string;
        request_code: string;
        assigned_fleet?: { vehicle_plate_number?: string };
      };
    };

    await patientPage.waitForURL(`**/ambulance/tracking/${dispatchBody.data.request_id}`);
    await expect(patientPage.locator('.leaflet-container')).toBeVisible();
    await expect(
      patientPage.getByText(new RegExp(dispatchBody.data.request_code))
    ).toBeVisible();

    const assignedPlate = dispatchBody.data.assigned_fleet?.vehicle_plate_number || '';
    const driverEmail = assignedPlate.includes('3344')
      ? 'driver.budi@bridgecare.id'
      : 'driver.agus@bridgecare.id';

    const driverContext = await browser.newContext();
    const driverPage = await driverContext.newPage();
    await loginViaUi(driverPage, driverEmail, SEED_USER_PASSWORD);
    await driverPage.goto('/ambulance/driver');
    await expect(driverPage.getByText(dispatchBody.data.request_code)).toBeVisible();

    await driverPage.getByRole('button', { name: /Kirim Titik GPS Simulasi/i }).click();
    await expect(driverPage.getByText(/Telemetri terakhir terkirim/i)).toBeVisible();

    await driverPage.getByRole('button', { name: /Berangkat Menuju Pasien/i }).click();
    await driverPage.getByRole('button', { name: /Tiba di Lokasi Jemput/i }).click();
    await driverPage.getByRole('button', { name: /Bawa Pasien ke RS/i }).click();
    const arrivalPromise = driverPage.waitForResponse(
      (res) =>
        new URL(res.url()).pathname ===
          `/api/v1/ambulance/requests/${dispatchBody.data.request_id}/status` &&
        res.request().method() === 'PATCH' &&
        res.request().postDataJSON().status === 'ARRIVED_HOSPITAL'
    );
    await driverPage.getByRole('button', { name: /Tiba di Rumah Sakit/i }).click();
    const arrivalRes = await arrivalPromise;
    expect(arrivalRes.ok()).toBeTruthy();
    const arrivalBody = (await arrivalRes.json()) as {
      data: { request_id: string; payment_details?: { order_id: string } };
    };
    expect(arrivalBody.data.request_id).toBe(dispatchBody.data.request_id);
    const orderId = arrivalBody.data.payment_details?.order_id ?? '';
    expect(orderId).toMatch(/^ORDER-AMB-[A-Z0-9-]+$/i);

    await expect(
      driverPage.getByText(/Tagihan Pasca-Layanan Diterbitkan/i)
    ).toBeVisible();

    await expect(
      patientPage.getByText(/Tiba di Rumah Sakit|ARRIVED_HOSPITAL|Rp /i).first()
    ).toBeVisible();

    await patientPage.goto('/billing');
    const orderRow = patientPage.getByRole('row').filter({
      has: patientPage.getByText(orderId, { exact: true }),
    });
    await expect(orderRow).toBeVisible();

    await settleMidtransOrder(request, orderId, undefined, patientAuth.accessToken);
    await patientPage.reload();
    await expect(orderRow.getByText('Pesanan terkonfirmasi')).toBeVisible();

    await driverContext.close();
    await patientContext.close();
  });
});
