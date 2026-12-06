import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { loadApiConfig } from '../src/config/env.js';
import { createApiApp } from '../src/interfaces/http/app.js';

describe('API anti-bot & security middleware', () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    const app = createApiApp(
      loadApiConfig({
        NODE_ENV: 'test',
        RATE_LIMIT_WINDOW_MS: '60000',
        RATE_LIMIT_MAX_MUTATIONS: '5',
      }),
    );
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('returns health payload with defensive security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
  });

  it('aborts honeypot submissions with 400 Bad Request', async () => {
    const res = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'BellezaYa-TestClient/1.0',
      },
      body: JSON.stringify({
        customerPhone: '3001234567',
        _hp_website: 'http://spam-bot.invalid',
      }),
    });
    assert.equal(res.status, 400);
  });

  it('blocks known vulnerability scanner User-Agent with 403 Forbidden', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { 'User-Agent': 'sqlmap/1.8' },
    });
    assert.equal(res.status, 403);
  });
});
