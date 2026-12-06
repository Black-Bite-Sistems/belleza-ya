import {
  AppointmentStatus,
  CatalogItemType,
  type AppointmentDto,
  type BarberRosterDto,
  type CatalogItemDto,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { hashPassword } from '../domain/auth.js';
import { StoreError } from '../domain/errors.js';
import { rangesOverlap } from '../domain/slots.js';
import type {
  AppointmentRecord,
  CatalogRecord,
  MemoryState,
  RosterOverride,
  StaffRecord,
} from './memory-types.js';
import {
  LOW_STOCK_THRESHOLD,
  SEED_CATALOG,
  SEED_STAFF,
  SEED_TENANTS,
  resolveDemoSeedPassword,
} from './seed-data.js';

export type * from './memory-types.js';

export function createSeededMemoryState(defaultLoyaltyThreshold: number): MemoryState {
  const demoPasswordHash = hashPassword(resolveDemoSeedPassword());
  const tenants = SEED_TENANTS.map((t) => ({ ...t, loyaltyThreshold: defaultLoyaltyThreshold }));
  const staff: StaffRecord[] = SEED_STAFF.map((s) => ({
    ...s,
    passwordHash: demoPasswordHash,
    isActive: true,
  }));
  const catalog: CatalogRecord[] = SEED_CATALOG.map((c) => ({ ...c }));

  return {
    tenants,
    staff,
    catalog,
    rosters: new Map(),
    blocks: [],
    customers: new Map(),
    appointments: [],
    invoices: [],
    inventoryMovements: [],
    loyaltyLogCount: { count: 0 },
    consentLogs: [],
    idempotencyKeys: new Map(),
  };
}

export function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '').trim();
}

export function requireTenantBySlug(state: MemoryState, slug: string): TenantPublicSummary {
  const tenant = state.tenants.find((t) => t.slug === slug);
  if (!tenant) throw new StoreError(404, 'Barbershop not found');
  return tenant;
}

export function requireTenantById(state: MemoryState, tenantId: string): TenantPublicSummary {
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) throw new StoreError(404, 'Barbershop not found');
  return tenant;
}

export function resolveRoster(state: MemoryState, staff: StaffRecord, workDate: string): RosterOverride {
  return (
    state.rosters.get(`${staff.tenantId}:${staff.id}:${workDate}`) ?? {
      isWorkingToday: staff.defaultIsWorking,
      shiftStart: staff.defaultShiftStart,
      shiftEnd: staff.defaultShiftEnd,
    }
  );
}

export function toBarberRosterDto(staff: StaffRecord, workDate: string, roster: RosterOverride): BarberRosterDto {
  return {
    id: staff.id,
    tenantId: staff.tenantId,
    fullName: staff.fullName,
    role: staff.role,
    canAcceptAppointments: staff.canAcceptAppointments,
    serviceCommissionBps: staff.serviceCommissionBps,
    productCommissionBps: staff.productCommissionBps,
    workDate,
    isWorkingToday: roster.isWorkingToday,
    shiftStart: roster.shiftStart,
    shiftEnd: roster.shiftEnd,
  };
}

export function toCatalogItemDto(item: CatalogRecord): CatalogItemDto {
  return {
    id: item.id,
    tenantId: item.tenantId,
    itemType: item.itemType,
    name: item.name,
    durationMinutes: item.durationMinutes,
    salePriceCents: item.salePriceCents,
    stockQuantity: item.stockQuantity,
    lowStockAlert: item.itemType === CatalogItemType.PRODUCT && item.stockQuantity <= LOW_STOCK_THRESHOLD,
  };
}

export function toAppointmentDto(state: MemoryState, appt: AppointmentRecord): AppointmentDto {
  const barber = state.staff.find((s) => s.id === appt.staffId);
  const service = state.catalog.find((c) => c.id === appt.serviceId);
  return {
    id: appt.id,
    tenantId: appt.tenantId,
    staffId: appt.staffId,
    staffName: barber?.fullName ?? 'Barbero',
    customerName: appt.customerName,
    customerPhone: appt.customerPhone,
    serviceId: appt.serviceId,
    serviceName: service?.name ?? 'Servicio',
    startIso: appt.startIso,
    endIso: appt.endIso,
    status: appt.status,
    paymentMethod: appt.paymentMethod,
    paymentStatus: appt.paymentStatus,
    servicePriceCents: appt.servicePriceCents,
    extrasTotalCents: appt.extrasTotalCents,
    tipCents: appt.tipCents,
    totalCents: appt.totalCents,
    freeRewardApplied: appt.freeRewardApplied,
  };
}

export function hasScheduleOverlap(
  state: MemoryState,
  tenantId: string,
  staffId: string,
  startMs: number,
  endMs: number,
): boolean {
  const blockOverlap = state.blocks.some(
    (b) =>
      b.tenantId === tenantId &&
      b.staffId === staffId &&
      rangesOverlap(startMs, endMs, Date.parse(b.startIso), Date.parse(b.endIso)),
  );
  if (blockOverlap) return true;

  return state.appointments.some(
    (a) =>
      a.tenantId === tenantId &&
      a.staffId === staffId &&
      (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED) &&
      rangesOverlap(startMs, endMs, Date.parse(a.startIso), Date.parse(a.endIso)),
  );
}
