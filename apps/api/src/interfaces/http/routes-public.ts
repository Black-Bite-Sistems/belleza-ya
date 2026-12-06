import { Router } from 'express';
import type { PaymentMethod } from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import {
  handleRouteError,
  readBodyRecord,
  readRouteParam,
  readString,
  resolveQueryDate,
} from './http-helpers.js';

export function createPublicRouter(store: IBarberStore): Router {
  const router = Router();

  router.get('/api/v1/tenants', async (_req, res) => {
    try {
      const tenants = await store.listTenants();
      res.status(200).json({ tenants });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/tenants/:slug', async (req, res) => {
    try {
      const slug = readRouteParam(req, 'slug');
      const date = resolveQueryDate(req.query.date);
      const details = await store.getTenantDetails(slug, date);
      res.status(200).json(details);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/tenants/:slug/slots', async (req, res) => {
    try {
      const tenantSlug = readRouteParam(req, 'slug');
      const date = resolveQueryDate(req.query.date);
      const staffId = typeof req.query.staffId === 'string' ? req.query.staffId.trim() : '';
      const serviceId = typeof req.query.serviceId === 'string' ? req.query.serviceId.trim() : '';
      if (!staffId || !serviceId) {
        throw new StoreError(400, 'staffId and serviceId query parameters are required');
      }
      const data = await store.getAvailableSlots({ tenantSlug, date, staffId, serviceId });
      res.status(200).json(data);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/tenants/:slug/loyalty', async (req, res) => {
    try {
      const tenantSlug = readRouteParam(req, 'slug');
      const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
      if (!phone) {
        throw new StoreError(400, 'phone query parameter is required');
      }
      const loyalty = await store.getLoyaltyByPhone(tenantSlug, phone);
      res.status(200).json(loyalty);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/tenants/:slug/appointments', async (req, res) => {
    try {
      const tenantSlug = readRouteParam(req, 'slug');
      const body = readBodyRecord(req);
      const staffId = readString(body, 'staffId');
      const serviceId = readString(body, 'serviceId');
      const customerName = readString(body, 'customerName');
      const customerPhone = readString(body, 'customerPhone');
      const startIso = readString(body, 'startIso');
      const paymentMethod = readString(body, 'paymentMethod') as PaymentMethod | null;

      if (!staffId || !serviceId || !customerName || !customerPhone || !startIso || !paymentMethod) {
        throw new StoreError(400, 'Missing required appointment fields');
      }
      const rawIdem = req.get('x-idempotency-key')?.trim() ?? null;
      if (rawIdem && rawIdem.length > 128) {
        throw new StoreError(400, 'X-Idempotency-Key exceeds 128 characters');
      }

      const result = await store.bookAppointment({
        tenantSlug,
        staffId,
        serviceId,
        customerName,
        customerPhone,
        startIso,
        paymentMethod,
        consentAccepted: body.consentAccepted === true,
        policyVersion: readString(body, 'policyVersion') ?? '2026-v1',
        acceptedIp: req.ip || '127.0.0.1',
        idempotencyKey: rawIdem && rawIdem.length > 0 ? rawIdem : null,
      });

      res.status(result.statusCode).json({
        appointment: result.appointment,
        loyalty: result.loyalty,
        idempotentReplay: result.idempotentReplay,
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  return router;
}
