import { CatalogItemType, UserRole, type LoyaltyState } from '@belleza-ya/shared';
import { computeDailyCashSummary } from '../domain/cash-settlement.js';
import { StoreError } from '../domain/errors.js';
import { isValidDateString, toCoDateString } from '../domain/slots.js';
import {
  requireTenantById,
  resolveRoster,
  toAppointmentDto,
  toBarberRosterDto,
  toCatalogItemDto,
  type MemoryState,
} from './memory-state.js';
import type { BarberDashboardDto } from './store-port.js';

export function getBarberDashboardOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly actorUserId: string; readonly actorRole: UserRole; readonly date: string },
): BarberDashboardDto {
  if (!isValidDateString(params.date)) {
    throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  }
  const tenant = requireTenantById(state, params.tenantId);
  const isOwner = params.actorRole === UserRole.OWNER;

  const visibleStaff = state.staff.filter(
    (s) => s.tenantId === tenant.id && s.isActive && (isOwner || s.id === params.actorUserId),
  );
  const barbers = visibleStaff.map((s) =>
    toBarberRosterDto(s, params.date, resolveRoster(state, s, params.date)),
  );
  const blocks = state.blocks.filter(
    (b) =>
      b.tenantId === tenant.id &&
      toCoDateString(b.startIso) === params.date &&
      (isOwner || b.staffId === params.actorUserId),
  );
  const appointments = state.appointments
    .filter(
      (a) =>
        a.tenantId === tenant.id &&
        toCoDateString(a.startIso) === params.date &&
        (isOwner || a.staffId === params.actorUserId),
    )
    .map((a) => toAppointmentDto(state, a));

  const items = state.catalog.filter((c) => c.tenantId === tenant.id);
  const services = items.filter((i) => i.itemType === CatalogItemType.SERVICE).map(toCatalogItemDto);
  const products = items.filter((i) => i.itemType === CatalogItemType.PRODUCT).map(toCatalogItemDto);
  const lowStockProducts = isOwner ? products.filter((p) => p.lowStockAlert) : [];
  const scopedInvoices = state.invoices.filter((inv) =>
    isOwner ? true : inv.staffId === params.actorUserId,
  );
  const loyaltyByPhone: Record<string, LoyaltyState> = {};
  for (const cust of state.customers.values()) {
    if (cust.tenantId === tenant.id) {
      loyaltyByPhone[`${tenant.id}:${cust.phone}`] = {
        stampsCount: cust.stampsCount,
        stampsThreshold: tenant.loyaltyThreshold,
        hasFreeReward: cust.hasFreeReward,
      };
    }
  }

  return {
    date: params.date,
    tenant,
    barbers,
    blocks,
    appointments,
    services,
    products,
    lowStockProducts,
    cashSummary: computeDailyCashSummary(params.date, visibleStaff, scopedInvoices),
    loyaltyByPhone,
  };
}
