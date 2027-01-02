import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const BACKEND_BASE_URL = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:28488';

const seedPassword = process.env.PLAYWRIGHT_USER_PASSWORD;
if (!seedPassword?.trim()) {
  throw new Error(
    'PLAYWRIGHT_USER_PASSWORD wajib diisi dengan USER_DEFAULT_PASSWORD yang dipakai saat seed identity.'
  );
}
export const SEED_USER_PASSWORD = seedPassword;

function readMidtransServerKey(): string {
  const fromEnv = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (fromEnv) return fromEnv;
  const backendEnvPath = path.resolve(import.meta.dirname, '../../../backend/.env');
  if (!fs.existsSync(backendEnvPath)) {
    throw new Error('MIDTRANS_SERVER_KEY tidak ditemukan pada env atau backend/.env');
  }
  const lines = fs.readFileSync(backendEnvPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    if (line.slice(0, eq).trim() === 'MIDTRANS_SERVER_KEY') {
      return line
        .slice(eq + 1)
        .trim()
        .replace(/^["']|["']$/g, '');
    }
  }
  throw new Error('MIDTRANS_SERVER_KEY kosong pada backend/.env');
}

export async function apiLogin(
  request: APIRequestContext,
  email: string,
  password: string
): Promise<{
  accessToken: string;
  user: {
    id: string;
    provider_id?: string | null;
    email: string;
    role: string;
    full_name: string;
  };
}> {
  const res = await request.post(`${BACKEND_BASE_URL}/api/v1/auth/login`, {
    data: { email, password },
  });
  expect(res.ok(), `Login API gagal untuk ${email}: ${res.status()}`).toBeTruthy();
  const body = (await res.json()) as {
    data: {
      access_token: string;
      user: {
        id: string;
        provider_id?: string | null;
        email: string;
        role: string;
        full_name: string;
      };
    };
  };
  return { accessToken: body.data.access_token, user: body.data.user };
}

export async function loginViaUi(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto('/auth/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Masuk Sekarang' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/login'));
}

export async function settleMidtransOrder(
  request: APIRequestContext,
  orderId: string,
  grossAmount?: string | number,
  patientToken?: string
): Promise<void> {
  let amountStr =
    grossAmount !== undefined && grossAmount !== null ? String(grossAmount) : '';
  if (!amountStr && patientToken) {
    const detailRes = await request.get(
      `${BACKEND_BASE_URL}/api/v1/payments/${encodeURIComponent(orderId)}`,
      { headers: { Authorization: `Bearer ${patientToken}` } }
    );
    expect(detailRes.ok()).toBeTruthy();
    const detailBody = (await detailRes.json()) as {
      data: { gross_amount: string | number };
    };
    amountStr = String(detailBody.data.gross_amount);
  }
  if (!amountStr) {
    throw new Error(`gross_amount wajib tersedia untuk order ${orderId}`);
  }

  const serverKey = readMidtransServerKey();
  const statusCode = '200';
  const signatureKey = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${amountStr}${serverKey}`)
    .digest('hex');

  const webhookRes = await request.post(
    `${BACKEND_BASE_URL}/api/v1/payments/webhooks/midtrans`,
    {
      data: {
        order_id: orderId,
        transaction_id: `e2e-tx-${crypto.randomUUID()}`,
        gross_amount: amountStr,
        currency: 'IDR',
        payment_type: 'qris',
        transaction_time: new Date().toISOString().replace('T', ' ').slice(0, 19),
        transaction_status: 'settlement',
        status_code: statusCode,
        signature_key: signatureKey,
      },
    }
  );
  expect(
    webhookRes.ok(),
    `Webhook Midtrans gagal (${webhookRes.status()}): ${await webhookRes.text()}`
  ).toBeTruthy();
}
