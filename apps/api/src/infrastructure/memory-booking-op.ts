import { randomUUID } from 'node:crypto';
import {
  AppointmentStatus,
  CatalogItemType,
  PaymentMethod,
  PaymentStatus,
  type LoyaltyState,
} from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { formatMsAsCoIso, parseCoDateTimeToMs, toCoDateString } from '../domain/slots.js';
import {
  hasScheduleOverlap,
  normalizePhone,
  requireTenantBySlug,
  resolveRoster,
  toAppointmentDto,
  type AppointmentRecord,
  type CustomerRecord,
  type MemoryState,
} from './memory-state.js';
import type { BookAppointmentInput, BookAppointmentResult } from './store-port.js';

const VALID_PAYMENT_METHODS = new Set<string>(Object.values(PaymentMethod));

export function bookAppointmentOp(
  state: MemoryState,
  input: BookAppointmentInput,
): BookAppointmentResult {
  if (input.consentAccepted !== true) {
    throw new StoreError(400, 'Ley 1581 data treatment consent must be accepted');
  }
  const customerName = input.customerName.trim();
  const phone = normalizePhone(input.customerPhone);
  if (customerName.length < 2 || phone.length < 7) {
    throw new StoreError(400, 'Valid customerName and customerPhone are required');
  }
  if (!VALID_PAYMENT_METHODS.has(input.paymentMethod)) {
    throw new StoreError(400, 'Invalid payment method');
  }
  const startMs = Date.parse(input.startIso);
  if (!Number.isFinite(startMs)) {
    throw new StoreError(400, 'Invalid startIso timestamp');
  }

  const tenant = requireTenantBySlug(state, input.tenantSlug);
  const idemComposite = input.idempotencyKey ? `${tenant.id}:${input.idempotencyKey}` : null;
  if (idemComposite) {
    const cached = state.idempotencyKeys.get(idemComposite);
    if (cached) return { ...cached, idempotentReplay: true };
  }
  if (input.paymentMethod === PaymentMethod.WOMPI && !tenant.acceptsWompi) {
    throw new StoreError(400, 'Wompi checkout is not enabled for this barbershop');
  }

  const staff = state.staff.find((s) => s.tenantId === tenant.id && s.id === input.staffId && s.isActive);
  if (!staff) throw new StoreError(404, 'Barber not found for this barbershop');

  const service = state.catalog.find(
    (c) =>
      c.tenantId === tenant.id &&
      c.id === input.serviceId &&
      c.itemType === CatalogItemType.SERVICE &&
      c.durationMinutes !== null,
  );
  if (!service || service.durationMinutes === null) {
    throw new StoreError(404, 'Service not found for this barbershop');
  }

  const workDate = toCoDateString(startMs);
  const roster = resolveRoster(state, staff, workDate);
  if (!staff.canAcceptAppointments || !roster.isWorkingToday) {
    throw new StoreError(400, 'Selected barber is not accepting appointments for this date');
  }

  const endMs = startMs + service.durationMinutes * 60_000;
  const shiftStartMs = parseCoDateTimeToMs(workDate, roster.shiftStart);
  const shiftEndMs = parseCoDateTimeToMs(workDate, roster.shiftEnd);
  if (startMs < shiftStartMs || endMs > shiftEndMs) {
    throw new StoreError(400, 'Requested slot falls outside barber shift hours');
  }
  if (hasScheduleOverlap(state, tenant.id, staff.id, startMs, endMs)) {
    throw new StoreError(409, 'Requested time slot overlaps an existing booking or block');
  }

  const customerKey = `${tenant.id}:${phone}`;
  let customer: CustomerRecord | undefined = state.customers.get(customerKey);
  if (!customer) {
    customer = {
      id: randomUUID(),
      tenantId: tenant.id,
      fullName: customerName,
      phone,
      stampsCount: 0,
      hasFreeReward: false,
    };
    state.customers.set(customerKey, customer);
  }

  state.consentLogs.push({
    id: randomUUID(),
    tenantId: tenant.id,
    customerId: customer.id,
    policyVersion: input.policyVersion,
    acceptedIp: input.acceptedIp,
    acceptedAtIso: new Date().toISOString(),
  });

  const record: AppointmentRecord = {
    id: randomUUID(),
    tenantId: tenant.id,
    staffId: staff.id,
    customerId: customer.id,
    customerName: customer.fullName,
    customerPhone: customer.phone,
    serviceId: service.id,
    startIso: formatMsAsCoIso(startMs),
    endIso: formatMsAsCoIso(endMs),
    status:
      input.paymentMethod === PaymentMethod.WOMPI
        ? AppointmentStatus.PENDING
        : AppointmentStatus.CONFIRMED,
    paymentMethod: input.paymentMethod,
    paymentStatus: PaymentStatus.PENDING,
    servicePriceCents: service.salePriceCents,
    extrasTotalCents: 0,
    tipCents: 0,
    totalCents: service.salePriceCents,
    freeRewardApplied: false,
  };
  state.appointments.push(record);

  const loyalty: LoyaltyState = {
    stampsCount: customer.stampsCount,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: customer.hasFreeReward,
  };
  const result: BookAppointmentResult = {
    statusCode: 201,
    appointment: toAppointmentDto(state, record),
    loyalty,
    idempotentReplay: false,
  };
  if (idemComposite) {
    state.idempotencyKeys.set(idemComposite, result);
  }
  return result;
}
