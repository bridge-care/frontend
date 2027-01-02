import { expect, test } from '@playwright/test';
import { loginViaUi, SEED_USER_PASSWORD } from './helpers/apiHelpers';

test.describe('Autentikasi, Unggah STR/SIP, dan RoleGuard', () => {
  test('registrasi pasien, cek sesi memori, blokir RoleGuard, dan verifikasi nakes oleh admin', async ({
    page,
  }) => {
    const suffix = Date.now();
    const patientEmail = `e2e.patient.${suffix}@bridgecare.id`;
    const patientPhone = `0812${String(suffix).slice(-8)}`;
    const providerEmail = `e2e.nurse.${suffix}@bridgecare.id`;
    const providerPhone = `0813${String(suffix).slice(-8)}`;
    const providerStr = `STR-E2E-${suffix}`;
    const providerSip = `SIP-E2E-${suffix}`;

    await page.goto('/auth/register/patient');
    await page.locator('#patient-fullname').fill(`Pasien Uji ${suffix}`);
    await page.locator('#patient-phone').fill(patientPhone);
    await page.locator('#patient-email').fill(patientEmail);
    await page.locator('#patient-password').fill(SEED_USER_PASSWORD);
    await page.getByRole('button', { name: /Daftar Sebagai Pasien/i }).click();
    await page.waitForURL('**/auth/login');

    await loginViaUi(page, patientEmail, SEED_USER_PASSWORD);

    const storedKeys = await page.evaluate(() => ({
      accessToken: window.localStorage.getItem('access_token'),
      token: window.localStorage.getItem('token'),
    }));
    expect(storedKeys.accessToken).toBeNull();
    expect(storedKeys.token).toBeNull();

    await page.goto('/admin');
    await expect(page.getByText(/Akses Ditolak/i)).toBeVisible();

    await page.goto('/auth/register/provider');
    await page.locator('#provider-role').selectOption('NURSE');
    await page.locator('#provider-specialization').fill('Perawatan Luka E2E');
    await page.locator('#provider-fullname').fill(`Ns. Uji ${suffix}`);
    await page.locator('#provider-phone').fill(providerPhone);
    await page.locator('#provider-email').fill(providerEmail);
    await page.locator('#provider-password').fill(SEED_USER_PASSWORD);
    await page.locator('#provider-str').fill(providerStr);
    await page.locator('#provider-sip').fill(providerSip);

    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'str-e2e.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    });
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'sip-e2e.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    });

    await page.getByRole('button', { name: /Daftar Sebagai Tenaga Medis/i }).click();
    await page.waitForURL('**/profile');
    await expect(page.getByText(new RegExp(`Ns\\. Uji ${suffix}`))).toBeVisible();

    await loginViaUi(page, 'admin@bridgecare.id', SEED_USER_PASSWORD);
    await page.goto('/admin/providers');
    await expect(page.getByText(`Ns. Uji ${suffix}`)).toBeVisible();

    const row = page.locator('tr', { hasText: `Ns. Uji ${suffix}` });
    await row.getByRole('button', { name: /Tinjau Berkas/i }).click();
    await expect(page.getByRole('dialog').getByText(providerStr)).toBeVisible();
    await page.getByRole('button', { name: /Setujui & Verifikasi/i }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    await page.locator('#admin-provider-status-filter').selectOption('VERIFIED');
    await expect(page.getByText(`Ns. Uji ${suffix}`)).toBeVisible();
  });
});
