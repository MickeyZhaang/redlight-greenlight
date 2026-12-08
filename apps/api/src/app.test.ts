import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApiServer } from './app.js';

describe('API', () => {
  let server: Server | undefined;

  afterEach(async () => {
    if (!server) return;
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('reports its health', async () => {
    server = createApiServer();
    await new Promise<void>((resolve) =>
      server?.listen(0, '127.0.0.1', resolve),
    );

    const address = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });

  it('returns JSON for unknown routes', async () => {
    server = createApiServer();
    await new Promise<void>((resolve) =>
      server?.listen(0, '127.0.0.1', resolve),
    );

    const address = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${address.port}/unknown`);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Not found' });
  });
});
