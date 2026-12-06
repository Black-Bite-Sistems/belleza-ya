import express from 'express';
import type { ApiHealthResponse } from '@belleza-ya/shared';
import type { ApiRuntimeConfig } from '../../config/env.js';
import { MemoryStore } from '../../infrastructure/memory-store.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import { createCorsMiddleware } from './http-helpers.js';
import { createBarberRouter } from './routes-barber.js';
import { createPublicRouter } from './routes-public.js';
import {
  applySecurityHeaders,
  blockScannerAgents,
  createIpRateLimiter,
  rejectHoneypotPayload,
} from './security.js';

export function createApiApp(
  config: ApiRuntimeConfig,
  store: IBarberStore = new MemoryStore(config.defaultLoyaltyThreshold),
): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(createCorsMiddleware(config.corsOrigin));
  app.use(express.json({ limit: '128kb' }));
  app.use(applySecurityHeaders);
  app.use(blockScannerAgents);
  app.use(createIpRateLimiter(config.rateLimitWindowMs, config.rateLimitMaxMutations));
  app.use(rejectHoneypotPayload);

  app.get('/api/health', (_req, res) => {
    const payload: ApiHealthResponse = {
      status: 'ok',
      service: 'belleza-ya-api',
      environment: config.nodeEnv,
      timestampIso: new Date().toISOString(),
    };
    res.status(200).json(payload);
  });

  app.post('/api/v1/appointments/preview', (req, res) => {
    res.status(202).json({
      accepted: true,
      message: 'Appointment intake ready for persistence layer binding',
      receivedKeys: Object.keys((req.body as Record<string, unknown>) ?? {}),
    });
  });

  app.use(createPublicRouter(store));
  app.use(createBarberRouter(store, config.jwtSecret, config.jwtTtlSeconds));

  return app;
}
