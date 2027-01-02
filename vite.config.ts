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

function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return normalized === '127.0.0.1' || normalized === 'localhost' || normalized === '::1';
}

function isAllowedDevOrigin(
  origin: string | undefined,
  host: string,
  port: number
): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const allowedHosts = new Set(['127.0.0.1', 'localhost', host.trim().toLowerCase()]);
    const originPort = parsed.port || (parsed.protocol === 'https:' ? '443' : '80');
    return allowedHosts.has(parsed.hostname.toLowerCase()) && originPort === String(port);
  } catch {
    return false;
  }
}

function midtransDevWebhookPlugin(
  proxyTarget: string,
  devHost: string,
  devPort: number
): Plugin {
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

        const contentType = String(req.headers['content-type'] ?? '').toLowerCase();
        if (!contentType.startsWith('application/json')) {
          res.statusCode = 415;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: {
                code: 'UNSUPPORTED_MEDIA_TYPE',
                message: 'Content-Type wajib application/json',
              },
            })
          );
          return;
        }

        if (!isAllowedDevOrigin(req.headers.origin, devHost, devPort)) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: { code: 'FORBIDDEN_ORIGIN', message: 'Origin tidak diizinkan' },
            })
          );
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let payloadTooLarge = false;
        req.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > 65536) {
            payloadTooLarge = true;
            chunks.length = 0;
            return;
          }
          chunks.push(chunk);
        });

        req.on('end', async () => {
          if (payloadTooLarge) {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                success: false,
                error: {
                  code: 'PAYLOAD_TOO_LARGE',
                  message: 'Ukuran payload melebihi 64KB',
                },
              })
            );
            return;
          }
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
            if (!serverKey.startsWith('SB-Mid-server-')) {
              res.statusCode = 403;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'SANDBOX_KEY_REQUIRED',
                    message: 'Simulator hanya mengizinkan kunci sandbox SB-Mid-server-',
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

function devContentSecurityPolicyPlugin(): Plugin {
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com https://app.midtrans.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https://*.tile.openstreetmap.org",
    "connect-src 'self' ws: wss: https://app.sandbox.midtrans.com https://app.midtrans.com",
    "frame-src 'self' https://app.sandbox.midtrans.com https://app.midtrans.com",
    "frame-ancestors 'none'",
  ].join('; ');

  return {
    name: 'bridgecare-dev-csp',
    apply: 'serve',
    enforce: 'pre',
    configureServer(server): void {
      const proxyContexts = Object.keys(server.config.server.proxy ?? {}).map(
        (context) => (context.startsWith('^') ? new RegExp(context) : context)
      );
      server.middlewares.use((req, res, next): void => {
        const url = req.url ?? '';
        const proxied = proxyContexts.some((context) =>
          typeof context === 'string' ? url.startsWith(context) : context.test(url)
        );
        if (!proxied) res.setHeader('Content-Security-Policy', policy);
        next();
      });
    },
  };
}

export default defineConfig(({ isPreview, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const host = process.env.VITE_DEV_HOST || env.VITE_DEV_HOST || '127.0.0.1';
  const port = Number(process.env.VITE_DEV_PORT || env.VITE_DEV_PORT) || 28481;
  const hmrClientPort =
    Number(process.env.VITE_HMR_CLIENT_PORT || env.VITE_HMR_CLIENT_PORT) || port;
  const proxyTarget =
    process.env.VITE_PROXY_TARGET || env.VITE_PROXY_TARGET || 'http://127.0.0.1:28488';
  const webhookSimulatorEnabled =
    (process.env.ENABLE_DEV_WEBHOOK_SIMULATOR || env.ENABLE_DEV_WEBHOOK_SIMULATOR) ===
      'true' && isLoopbackHost(host);

  return {
    plugins: [
      ...(!isPreview ? [devContentSecurityPolicyPlugin()] : []),
      react(),
      tailwindcss(),
      ...(webhookSimulatorEnabled
        ? [midtransDevWebhookPlugin(proxyTarget, host, port)]
        : []),
    ],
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
        '/swagger': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
