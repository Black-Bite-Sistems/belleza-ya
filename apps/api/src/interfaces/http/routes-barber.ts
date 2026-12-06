import { Router } from 'express';
import { AppointmentStatus, ScheduleBlockReason, UserRole, type AuthSessionDto } from '@belleza-ya/shared';
import { signAuthToken } from '../../domain/auth.js';
import { StoreError } from '../../domain/errors.js';
import type { IBarberStore, UpdateRosterInput } from '../../infrastructure/store-port.js';
import { createRequireAuth, getAuthContext, requireRole } from './auth-middleware.js';
import {
  handleRouteError,
  parseCompletePayload,
  readBodyRecord,
  readRouteParam,
  readString,
  resolveQueryDate,
} from './http-helpers.js';

export function createBarberRouter(
  store: IBarberStore,
  jwtSecret: string,
  jwtTtlSeconds: number,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtSecret);

  router.post('/api/v1/auth/login', async (req, res) => {
    try {
      const body = readBodyRecord(req);
      const tenantSlug = readString(body, 'tenantSlug');
      const email = readString(body, 'email');
      const password = readString(body, 'password');
      if (!tenantSlug || !email || !password) {
        throw new StoreError(400, 'tenantSlug, email and password are required');
      }
      const user = await store.authenticateStaff({ tenantSlug, email, password });
      if (!user) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }
      const token = signAuthToken(
        {
          userId: user.id,
          tenantId: user.tenantId,
          tenantSlug: user.tenantSlug,
          role: user.role,
          canAcceptAppointments: user.canAcceptAppointments,
        },
        jwtSecret,
        jwtTtlSeconds,
      );
      const session: AuthSessionDto = { token, user };
      res.status(200).json(session);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/barber/dashboard', requireAuth, async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const date = resolveQueryDate(req.query.date);
      const dashboard = await store.getBarberDashboard({
        tenantId: auth.tenantId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        date,
      });
      res.status(200).json(dashboard);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.put('/api/v1/barber/roster', requireAuth, requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const body = readBodyRecord(req);
      const staffId = readString(body, 'staffId');
      const workDate = readString(body, 'workDate');
      const shiftStart = readString(body, 'shiftStart');
      const shiftEnd = readString(body, 'shiftEnd');
      if (!staffId || !workDate || !shiftStart || !shiftEnd || typeof body.isWorkingToday !== 'boolean') {
        throw new StoreError(400, 'staffId, workDate, isWorkingToday, shiftStart and shiftEnd are required');
      }
      const input: UpdateRosterInput = {
        tenantId: auth.tenantId,
        staffId,
        workDate,
        isWorkingToday: body.isWorkingToday,
        shiftStart,
        shiftEnd,
        ...(typeof body.canAcceptAppointments === 'boolean'
          ? { canAcceptAppointments: body.canAcceptAppointments }
          : {}),
      };
      const updated = await store.updateRoster(input);
      res.status(200).json(updated);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/barber/blocks', requireAuth, async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const body = readBodyRecord(req);
      const startIso = readString(body, 'startIso');
      const endIso = readString(body, 'endIso');
      const reason = readString(body, 'reason') as ScheduleBlockReason | null;
      if (!startIso || !endIso || !reason) {
        throw new StoreError(400, 'startIso, endIso and reason are required');
      }
      const block = await store.createBlock({
        tenantId: auth.tenantId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        staffId: readString(body, 'staffId') ?? auth.userId,
        startIso,
        endIso,
        reason,
        notes: typeof body.notes === 'string' ? body.notes : '',
      });
      res.status(201).json(block);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.delete('/api/v1/barber/blocks/:id', requireAuth, async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const blockId = readRouteParam(req, 'id');
      const result = await store.deleteBlock({
        tenantId: auth.tenantId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        blockId,
      });
      res.status(200).json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.patch('/api/v1/barber/appointments/:id/status', requireAuth, async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const appointmentId = readRouteParam(req, 'id');
      const status = readString(readBodyRecord(req), 'status') as AppointmentStatus | null;
      if (!status) throw new StoreError(400, 'status is required');
      const updated = await store.updateAppointmentStatus({
        tenantId: auth.tenantId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        appointmentId,
        status,
      });
      res.status(200).json(updated);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/barber/appointments/:id/complete', requireAuth, async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const appointmentId = readRouteParam(req, 'id');
      const parsed = parseCompletePayload(readBodyRecord(req));

      const result = await store.completeAppointment({
        tenantId: auth.tenantId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        appointmentId,
        ...parsed,
      });
      res.status(200).json(result);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  return router;
}
