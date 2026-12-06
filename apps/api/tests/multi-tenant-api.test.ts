import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { PaymentMethod, ScheduleBlockReason, type AppointmentDto, type StaffBlockDto, type TenantPublicSummary } from '@belleza-ya/shared';
import type { AvailableSlotsResponseDto, BarberDashboardDto, CompleteAppointmentResult, LoyaltyLookupDto, TenantDetailsDto } from '../src/infrastructure/store-port.js';
import { apiJson, bookSlot, loginStaff, startTestServer, stopTestServer } from './api-test-helpers.js';

describe('Multi-tenant Belleza-Ya API integration', () => {
  let server: Server;
  let baseUrl: string;
  const workDate = '2026-12-07';

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    baseUrl = started.baseUrl;
  });

  after(async () => stopTestServer(server));

  it('handles CORS preflight and enforces tenant isolation + owner-barber toggle', async () => {
    const preflight = await fetch(`${baseUrl}/api/v1/tenants`, { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } });
    assert.equal(preflight.status, 204);
    assert.match(preflight.headers.get('access-control-allow-headers') ?? '', /X-Idempotency-Key/);

    const list = await apiJson<{ tenants: TenantPublicSummary[] }>(baseUrl, '/api/v1/tenants');
    assert.equal(list.body.tenants.length, 2);

    const esquina = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${workDate}`);
    const corteReal = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/studio-corte-real?date=${workDate}`);
    assert.equal(esquina.body.barbers.length, 3);
    assert.equal(corteReal.body.barbers.length, 1);
    assert.equal(corteReal.body.barbers[0]?.fullName, 'Sofía');

    const sofia = corteReal.body.barbers[0]!;
    const crossTenant = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: sofia.id, serviceId: esquina.body.services[0]!.id, customerName: 'Cliente Demo',
      customerPhone: '3005551122', startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
    });
    assert.equal(crossTenant.status, 404);

    const wompiDisallowed = await bookSlot(baseUrl, 'studio-corte-real', {
      staffId: sofia.id, serviceId: corteReal.body.services[0]!.id, customerName: 'Cliente Demo',
      customerPhone: '3005551122', startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.WOMPI,
    });
    assert.equal(wompiDisallowed.status, 400);

    const mateoAuth = await loginStaff(baseUrl, 'studio-corte-real', 'mateo@cortereal.co');
    const toggleMateo = await apiJson(baseUrl, '/api/v1/barber/roster', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${mateoAuth.token}` },
      body: JSON.stringify({
        staffId: mateoAuth.user.id, workDate, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '18:00', canAcceptAppointments: true,
      }),
    });
    assert.equal(toggleMateo.status, 200);
    const corteRealUpdated = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/studio-corte-real?date=${workDate}`);
    assert.equal(corteRealUpdated.body.barbers.some((b) => b.fullName === 'Mateo'), true);
    const mateoBook = await bookSlot(baseUrl, 'studio-corte-real', {
      staffId: mateoAuth.user.id, serviceId: corteReal.body.services[0]!.id, customerName: 'Luis',
      customerPhone: '3005551199', startIso: `${workDate}T09:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
    });
    assert.equal(mateoBook.status, 201);
  });

  it('enforces staff 403 boundaries, Ley 1581 consent, honeypot, 409 conflicts, and idempotency', async () => {
    const esquina = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${workDate}`);
    const andres = esquina.body.barbers.find((b) => b.fullName === 'Andrés')!;
    const camilo = esquina.body.barbers.find((b) => b.fullName === 'Camilo')!;
    const service = esquina.body.services[0]!;
    const camiloAuth = await loginStaff(baseUrl, 'barberia-la-esquina', 'camilo@laesquina.co');

    assert.equal((await apiJson(baseUrl, `/api/v1/barber/dashboard?date=${workDate}`)).status, 401);
    assert.equal((await apiJson(baseUrl, '/api/v1/barber/roster', {
      method: 'PUT', headers: { Authorization: `Bearer ${camiloAuth.token}` },
      body: JSON.stringify({ staffId: camilo.id, workDate, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00' }),
    })).status, 403);
    assert.equal((await apiJson(baseUrl, '/api/v1/barber/blocks', {
      method: 'POST', headers: { Authorization: `Bearer ${camiloAuth.token}` },
      body: JSON.stringify({ staffId: andres.id, startIso: `${workDate}T12:00:00-05:00`, endIso: `${workDate}T13:00:00-05:00`, reason: ScheduleBlockReason.LUNCH }),
    })).status, 403);

    const noConsent = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: camilo.id, serviceId: service.id, customerName: 'Juan', customerPhone: '3104445566',
      startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH, consentAccepted: false,
    });
    assert.equal(noConsent.status, 400);
    const honeypot = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: camilo.id, serviceId: service.id, customerName: 'Bot', customerPhone: '3104445566',
      startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH, honeypot: 'http://spam.invalid',
    });
    assert.equal(honeypot.status, 400);

    const first = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: camilo.id, serviceId: service.id, customerName: 'Juan Pérez', customerPhone: '3104445566',
      startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH, idempotencyKey: 'key-abc-1',
    });
    const replay = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: camilo.id, serviceId: service.id, customerName: 'Juan Pérez', customerPhone: '3104445566',
      startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH, idempotencyKey: 'key-abc-1',
    });
    assert.equal(first.status, 201);
    assert.equal(replay.body.idempotentReplay, true);
    assert.equal(replay.body.appointment.id, first.body.appointment.id);
    assert.equal((await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: camilo.id, serviceId: service.id, customerName: 'Otro', customerPhone: '3104449999',
      startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
    })).status, 409);

    const slotsRes = await apiJson<AvailableSlotsResponseDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina/slots?date=${workDate}&staffId=${camilo.id}&serviceId=${service.id}`);
    assert.equal(slotsRes.body.slots.find((s) => s.label === '10:00')?.available, false);

    const andresAuth = await loginStaff(baseUrl, 'barberia-la-esquina', 'andres@laesquina.co');
    const ownerBlock = await apiJson<StaffBlockDto>(baseUrl, '/api/v1/barber/blocks', {
      method: 'POST', headers: { Authorization: `Bearer ${andresAuth.token}` },
      body: JSON.stringify({ staffId: andres.id, startIso: `${workDate}T12:00:00-05:00`, endIso: `${workDate}T13:00:00-05:00`, reason: ScheduleBlockReason.LUNCH }),
    });
    assert.equal(ownerBlock.status, 201);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/blocks/${ownerBlock.body.id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${camiloAuth.token}` },
    })).status, 403);
  });

  it('completes checkout with Kardex stock deduction, personal Nequi settlement, and 5+1 loyalty redemption', async () => {
    const esquina = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${workDate}`);
    const andres = esquina.body.barbers.find((b) => b.fullName === 'Andrés')!;
    const corte = esquina.body.services.find((s) => s.name === 'Corte clásico')!;
    const pomada = esquina.body.products.find((p) => p.name === 'Pomada')!;
    const andresAuth = await loginStaff(baseUrl, 'barberia-la-esquina', 'andres@laesquina.co');
    const camiloAuth = await loginStaff(baseUrl, 'barberia-la-esquina', 'camilo@laesquina.co');
    const phone = '3207778899';

    const appts: AppointmentDto[] = [];
    for (const hhmm of ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']) {
      const res = await bookSlot(baseUrl, 'barberia-la-esquina', {
        staffId: andres.id, serviceId: corte.id, customerName: 'Carlos Fidelidad', customerPhone: phone,
        startIso: `${workDate}T${hhmm}:00-05:00`, paymentMethod: PaymentMethod.CASH,
      });
      assert.equal(res.status, 201);
      appts.push(res.body.appointment);
    }

    assert.equal((await apiJson(baseUrl, `/api/v1/barber/appointments/${appts[0]!.id}/complete`, {
      method: 'POST', headers: { Authorization: `Bearer ${camiloAuth.token}` }, body: JSON.stringify({}),
    })).status, 403);

    const firstComplete = await apiJson<CompleteAppointmentResult>(baseUrl, `/api/v1/barber/appointments/${appts[0]!.id}/complete`, {
      method: 'POST', headers: { Authorization: `Bearer ${andresAuth.token}` },
      body: JSON.stringify({ extraProductIds: [pomada.id], tipCents: 5_000_00, paymentMethod: PaymentMethod.NEQUI_STAFF, redeemFreeReward: false }),
    });
    assert.equal(firstComplete.body.loyalty.stampsCount, 1);
    assert.equal(firstComplete.body.lowStockAlerts[0]?.stockQuantity, 1);

    for (let i = 1; i < 5; i += 1) {
      assert.equal((await apiJson(baseUrl, `/api/v1/barber/appointments/${appts[i]!.id}/complete`, {
        method: 'POST', headers: { Authorization: `Bearer ${andresAuth.token}` }, body: JSON.stringify({ paymentMethod: PaymentMethod.CASH }),
      })).status, 200);
    }
    const sixthFree = await apiJson<CompleteAppointmentResult>(baseUrl, `/api/v1/barber/appointments/${appts[5]!.id}/complete`, {
      method: 'POST', headers: { Authorization: `Bearer ${andresAuth.token}` }, body: JSON.stringify({ redeemFreeReward: true }),
    });
    assert.equal(sixthFree.body.appointment.servicePriceCents, 0);
    assert.equal(sixthFree.body.appointment.freeRewardApplied, true);
    assert.equal(sixthFree.body.loyalty.stampsCount, 0);
    assert.equal((await apiJson<LoyaltyLookupDto>(baseUrl, `/api/v1/tenants/studio-corte-real/loyalty?phone=${phone}`)).body.stampsCount, 0);

    const ownerDash = await apiJson<BarberDashboardDto>(baseUrl, `/api/v1/barber/dashboard?date=${workDate}`, { headers: { Authorization: `Bearer ${andresAuth.token}` } });
    const staffDash = await apiJson<BarberDashboardDto>(baseUrl, `/api/v1/barber/dashboard?date=${workDate}`, { headers: { Authorization: `Bearer ${camiloAuth.token}` } });
    assert.equal(ownerDash.body.barbers.length, 3);
    assert.equal(staffDash.body.barbers.length, 1);
    assert.equal(staffDash.body.cashSummary.byBarber.length, 1);
    assert.equal(ownerDash.body.cashSummary.nequiStaffCents, 50_000_00);
    assert.equal(ownerDash.body.cashSummary.tipsCents, 5_000_00);
    assert.equal(ownerDash.body.lowStockProducts.some((p) => p.name === 'Pomada' && p.stockQuantity === 1), true);
    assert.equal(ownerDash.body.cashSummary.byBarber.find((b) => b.staffId === andres.id)?.netPayoutCents, 14_500_00);
    assert.equal(ownerDash.body.loyaltyByPhone[`${esquina.body.tenant.id}:${phone}`]?.stampsCount, 0);

    const extraBooking = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: andres.id, serviceId: corte.id, customerName: 'Status Check', customerPhone: '3008889900',
      startIso: `${workDate}T16:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
    });
    assert.equal(extraBooking.status, 201);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/appointments/${extraBooking.body.appointment.id}/status`, {
      method: 'PATCH', headers: { Authorization: `Bearer ${camiloAuth.token}` }, body: JSON.stringify({ status: 'cancelled' }),
    })).status, 403);
    const updatedStatus = await apiJson<AppointmentDto>(baseUrl, `/api/v1/barber/appointments/${extraBooking.body.appointment.id}/status`, {
      method: 'PATCH', headers: { Authorization: `Bearer ${andresAuth.token}` }, body: JSON.stringify({ status: 'confirmed' }),
    });
    assert.equal(updatedStatus.status, 200);
    assert.equal(updatedStatus.body.status, 'confirmed');
  });
});
