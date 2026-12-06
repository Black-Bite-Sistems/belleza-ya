import type { NextFunction, Request, Response } from 'express';
import { PaymentMethod } from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import { toCoDateString } from '../../domain/slots.js';

const VALID_PAYMENT_METHODS = new Set<string>(Object.values(PaymentMethod));

function resolveAllowedOrigin(requestOrigin: string | undefined, configured: string): string {
  const trimmed = configured.trim();
  if (trimmed === '*') return '*';
  const allowed = trimmed.split(',').map((item) => item.trim()).filter(Boolean);
  if (requestOrigin && allowed.includes(requestOrigin)) {
    return requestOrigin;
  }
  return allowed[0] ?? 'http://localhost:5173';
}

export function createCorsMiddleware(corsOrigin: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestOrigin = req.get('origin');
    const allowedOrigin = resolveAllowedOrigin(requestOrigin, corsOrigin);
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    if (allowedOrigin !== '*') {
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Idempotency-Key');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  };
}

export function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof StoreError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error('[belleza-ya-api] unexpected route error:', err instanceof Error ? err.message : 'unknown');
  res.status(500).json({ error: 'Internal server error' });
}

export function resolveQueryDate(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return toCoDateString(Date.now());
}

export function readBodyRecord(req: Request): Record<string, unknown> {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new StoreError(400, 'JSON object request body is required');
  }
  return req.body as Record<string, unknown>;
}

export function readString(obj: Record<string, unknown>, key: string): string | null {
  const val = obj[key];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

export function readRouteParam(req: Request, key: string): string {
  const raw = req.params[key];
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new StoreError(400, `Missing route parameter: ${key}`);
  }
  return raw.trim();
}

export function parseCompletePayload(body: Record<string, unknown>): {
  readonly extraProductIds: readonly string[];
  readonly tipCents: number;
  readonly redeemFreeReward: boolean;
  readonly paymentMethod?: PaymentMethod;
} {
  const rawProducts = body.extraProductIds ?? [];
  if (!Array.isArray(rawProducts) || !rawProducts.every((p): p is string => typeof p === 'string')) {
    throw new StoreError(400, 'extraProductIds must be an array of product IDs');
  }
  const rawTip = body.tipCents ?? 0;
  if (typeof rawTip !== 'number' || !Number.isInteger(rawTip) || rawTip < 0) {
    throw new StoreError(400, 'tipCents must be a non-negative integer');
  }
  const rawRedeem = body.redeemFreeReward ?? false;
  if (typeof rawRedeem !== 'boolean') {
    throw new StoreError(400, 'redeemFreeReward must be a boolean');
  }
  const rawMethod = body.paymentMethod;
  if (rawMethod !== undefined && (typeof rawMethod !== 'string' || !VALID_PAYMENT_METHODS.has(rawMethod))) {
    throw new StoreError(400, 'Invalid paymentMethod');
  }
  return {
    extraProductIds: rawProducts,
    tipCents: rawTip,
    redeemFreeReward: rawRedeem,
    ...(typeof rawMethod === 'string' ? { paymentMethod: rawMethod as PaymentMethod } : {}),
  };
}
