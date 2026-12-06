import { CatalogItemType } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { computeAvailableSlots, isValidDateString } from '../domain/slots.js';
import {
  normalizePhone,
  requireTenantBySlug,
  resolveRoster,
  toBarberRosterDto,
  toCatalogItemDto,
  type MemoryState,
} from './memory-state.js';
import type {
  AvailableSlotsResponseDto,
  LoyaltyLookupDto,
  TenantDetailsDto,
} from './store-port.js';
export { bookAppointmentOp } from './memory-booking-op.js';

export function getTenantDetailsOp(
  state: MemoryState,
  slug: string,
  date: string,
): TenantDetailsDto {
  if (!isValidDateString(date)) {
    throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  }
  const tenant = requireTenantBySlug(state, slug);
  const barbers = state.staff
    .filter((s) => s.tenantId === tenant.id && s.isActive && s.canAcceptAppointments)
    .flatMap((s) => {
      const roster = resolveRoster(state, s, date);
      return roster.isWorkingToday ? [toBarberRosterDto(s, date, roster)] : [];
    });

  const items = state.catalog.filter((c) => c.tenantId === tenant.id);
  return {
    tenant,
    barbers,
    services: items.filter((i) => i.itemType === CatalogItemType.SERVICE).map(toCatalogItemDto),
    products: items.filter((i) => i.itemType === CatalogItemType.PRODUCT).map(toCatalogItemDto),
  };
}

export function getAvailableSlotsOp(
  state: MemoryState,
  params: { readonly tenantSlug: string; readonly date: string; readonly staffId: string; readonly serviceId: string },
): AvailableSlotsResponseDto {
  if (!isValidDateString(params.date)) {
    throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  }
  const tenant = requireTenantBySlug(state, params.tenantSlug);
  const staff = state.staff.find((s) => s.tenantId === tenant.id && s.id === params.staffId && s.isActive);
  if (!staff) throw new StoreError(404, 'Barber not found for this barbershop');

  const service = state.catalog.find(
    (c) =>
      c.tenantId === tenant.id &&
      c.id === params.serviceId &&
      c.itemType === CatalogItemType.SERVICE &&
      c.durationMinutes !== null,
  );
  if (!service || service.durationMinutes === null) {
    throw new StoreError(404, 'Service not found for this barbershop');
  }

  const roster = resolveRoster(state, staff, params.date);
  const blocks = state.blocks.filter((b) => b.tenantId === tenant.id && b.staffId === staff.id);
  const appointments = state.appointments.filter((a) => a.tenantId === tenant.id && a.staffId === staff.id);

  return {
    date: params.date,
    staffId: staff.id,
    serviceId: service.id,
    durationMinutes: service.durationMinutes,
    slots: computeAvailableSlots({
      workDate: params.date,
      shiftStart: roster.shiftStart,
      shiftEnd: roster.shiftEnd,
      durationMinutes: service.durationMinutes,
      blocks,
      appointments,
      isWorking: staff.canAcceptAppointments && roster.isWorkingToday,
    }),
  };
}

export function getLoyaltyByPhoneOp(
  state: MemoryState,
  tenantSlug: string,
  rawPhone: string,
): LoyaltyLookupDto {
  const tenant = requireTenantBySlug(state, tenantSlug);
  const phone = normalizePhone(rawPhone);
  if (phone.length < 7) {
    throw new StoreError(400, 'A valid phone number is required');
  }
  const customer = state.customers.get(`${tenant.id}:${phone}`);
  return {
    phone,
    customerName: customer?.fullName ?? null,
    stampsCount: customer?.stampsCount ?? 0,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: customer?.hasFreeReward ?? false,
  };
}
