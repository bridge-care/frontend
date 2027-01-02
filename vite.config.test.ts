import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { createServer, resolveConfig } from 'vite';

const cspHeader = 'Content-Security-Policy';
const backendCsp = "frame-ancestors 'none'";

it('mempertahankan CSP dev saat HTML divalidasi ulang dan memakai CSP API dari backend', async (): Promise<void> => {
  const upstream = createHttpServer((req, res): void => {
    if (req.url === '/api/v1/health') res.setHeader(cspHeader, backendCsp);
    res.end('OK');
  });
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  try {
    const { port: upstreamPort } = upstream.address() as AddressInfo;
    const dev = await createServer({
      server: {
        host: '127.0.0.1',
        port: 0,
        hmr: false,
        proxy: { '/api': { target: `http://127.0.0.1:${upstreamPort}` } },
      },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    try {
      await dev.listen();
      const { port } = dev.httpServer?.address() as AddressInfo;
      const origin = `http://127.0.0.1:${port}`;
      const headers = { Accept: 'text/html' };
      const first = await fetch(`${origin}/`, { headers });
      await first.text();
      expect(first.status).toBe(200);
      const csp = first.headers.get(cspHeader);
      expect(csp).toMatch(/(?:^|; )script-src [^;]*'unsafe-inline'/);
      const etag = first.headers.get('ETag') ?? '';
      expect(etag).not.toBe('');
      const cached = await fetch(`${origin}/`, {
        headers: { ...headers, 'If-None-Match': etag },
      });
      expect(cached.status).toBe(304);
      expect(cached.headers.get(cspHeader)).toBe(csp);

      const api = await fetch(`${origin}/api/v1/health`);
      expect(await api.text()).toBe('OK');
      expect(api.headers.get(cspHeader)).toBe(backendCsp);

      const apiWithoutCsp = await fetch(`${origin}/api/no-csp`);
      expect(await apiWithoutCsp.text()).toBe('OK');
      expect(apiWithoutCsp.headers.get(cspHeader)).toBeNull();
    } finally {
      await dev.close();
    }
  } finally {
    await new Promise<void>((resolve, reject) =>
      upstream.close((err) => (err ? reject(err) : resolve()))
    );
  }
});

it('tidak memasang CSP dev saat build atau preview', async (): Promise<void> => {
  const production = await resolveConfig({}, 'build', 'production', 'production');
  const preview = await resolveConfig({}, 'serve', 'production', 'production', true);

  for (const config of [production, preview]) {
    expect(config.plugins.map((plugin) => plugin.name)).not.toContain(
      'bridgecare-dev-csp'
    );
    expect(config.server.headers?.[cspHeader]).toBeUndefined();
    expect(config.preview.headers?.[cspHeader]).toBeUndefined();
  }
});
