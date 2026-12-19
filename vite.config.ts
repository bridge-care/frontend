import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function readServerKeyFromBackendEnv(): string {
  const fromEnv = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  const backendEnvPath = path.resolve(import.meta.dirname, '../backend/.env');
  if (!fs.existsSync(backendEnvPath)) {
    return '';
  }
  const lines = fs.readFileSync(backendEnvPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    if (key === 'MIDTRANS_SERVER_KEY') {
      return line.slice(eqIndex + 1).trim();
    }
  }
  return '';
}

function midtransDevWebhookPlugin(proxyTarget: string): Plugin {
  return {
    name: 'bridgecare-dev-midtrans-webhook',
    configureServer(server) {
      server.middlewares.use('/__dev/midtrans-webhook', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
            })
          );
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;
        req.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes <= 65536) {
            chunks.push(chunk);
          }
        });

        req.on('end', async () => {
          try {
            const rawBody = Buffer.concat(chunks).toString('utf8');
            const body = JSON.parse(rawBody || '{}') as Record<string, unknown>;
            const serverKey = readServerKeyFromBackendEnv();
            if (!serverKey) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'MISSING_SERVER_KEY',
                    message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi pada backend/.env',
                  },
                })
              );
              return;
            }

            const orderId = String(body.order_id ?? '');
            const statusCode = String(body.status_code ?? '');
            const grossAmount = String(body.gross_amount ?? '');
            const signatureKey = crypto
              .createHash('sha512')
              .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
              .digest('hex');

            const upstream = await fetch(
              `${proxyTarget}/api/v1/payments/midtrans-webhook`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Request-ID': String(
                    req.headers['x-request-id'] || crypto.randomUUID()
                  ),
                },
                body: JSON.stringify({
                  ...body,
                  signature_key: signatureKey,
                }),
              }
            );

            const responseText = await upstream.text();
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(responseText);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                success: false,
                error: {
                  code: 'DEV_WEBHOOK_PROXY_ERROR',
                  message:
                    err instanceof Error
                      ? err.message
                      : 'Gagal meneruskan simulasi webhook',
                },
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const host = process.env.VITE_DEV_HOST || env.VITE_DEV_HOST || '127.0.0.1';
  const port = Number(process.env.VITE_DEV_PORT || env.VITE_DEV_PORT) || 28481;
  const hmrClientPort =
    Number(process.env.VITE_HMR_CLIENT_PORT || env.VITE_HMR_CLIENT_PORT) || port;
  const proxyTarget =
    process.env.VITE_PROXY_TARGET || env.VITE_PROXY_TARGET || 'http://127.0.0.1:28480';

  return {
    plugins: [react(), tailwindcss(), midtransDevWebhookPlugin(proxyTarget)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      host,
      port,
      strictPort: true,
      watch: {
        usePolling: true,
      },
      hmr: {
        clientPort: hmrClientPort,
      },
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/ws': {
          target: proxyTarget,
          ws: true,
          changeOrigin: true,
        },
        '/uploads': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/swagger': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
