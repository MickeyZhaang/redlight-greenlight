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

  async function request(path: string, init?: RequestInit) {
    server = createApiServer();
    await new Promise<void>((resolve) =>
      server?.listen(0, '127.0.0.1', resolve),
    );
    const address = server.address() as AddressInfo;
    return fetch(`http://127.0.0.1:${address.port}${path}`, init);
  }

  it('reports its health', async () => {
    const response = await request('/api/health');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });

  it('commits a valid color with a monotonically increasing version', async () => {
    const response = await request('/api/color', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'blue-1',
      },
      body: JSON.stringify({ color: 'blue' }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      color: 'blue',
      version: 1,
      requestId: 'blue-1',
      applied: true,
    });
  });

  it('returns the original result without applying a retried operation twice', async () => {
    server = createApiServer();
    await new Promise<void>((resolve) =>
      server?.listen(0, '127.0.0.1', resolve),
    );
    const address = server.address() as AddressInfo;
    const url = `http://127.0.0.1:${address.port}/api/color`;
    const init = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'green-1',
      },
      body: JSON.stringify({ color: 'green' }),
    };

    await fetch(url, init);
    const retry = await fetch(url, init);
    const state = await fetch(`http://127.0.0.1:${address.port}/api/color`);

    await expect(retry.json()).resolves.toEqual({
      color: 'green',
      version: 1,
      requestId: 'green-1',
      applied: false,
    });
    await expect(state.json()).resolves.toEqual({ color: 'green', version: 1 });
  });

  it('rejects unsupported colors', async () => {
    const response = await request('/api/color', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'invalid-1',
      },
      body: JSON.stringify({ color: 'purple' }),
    });

    expect(response.status).toBe(400);
  });
});
