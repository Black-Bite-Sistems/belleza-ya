import {
  CatalogItemType,
  UserRole,
  type AppointmentDto,
  type AuthSessionDto,
  type BarberRosterDto,
  type LoyaltyState,
  type StaffBlockDto,
  type TenantPublicSummary,
  type TimeSlotDto,
} from '@belleza-ya/shared';
import type {
  BarberWorkspaceData,
  BookingInput,
  BookingReceipt,
  ChairBlockInput,
  CheckoutInput,
  LoginInput,
  RosterUpdateInput,
  StatusUpdateInput,
  TenantBootstrapData,
} from '../types/app.js';
import { addMinutesIso, getTodayDateKey, normalizePhone, toLocalDateKey, toLocalIso } from './format.js';
import { computeDailyCashSummary } from './preview-ledger.js';
import { applyBookingMutation, applyCheckoutMutation } from './preview-mutations.js';
import { buildInitialPreviewState, type PreviewState } from './preview-seed.js';
import { computeAvailableSlots } from './slots.js';

const STORAGE_KEY = 'belleza_ya_preview_v1';
const listeners = new Set<() => void>();

function loadState(): PreviewState {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PreviewState;
  } catch { /* ignore storage restrictions */ }
  return buildInitialPreviewState();
}

let state: PreviewState = typeof window !== 'undefined' ? loadState() : buildInitialPreviewState();

function commit(next: PreviewState): void {
  state = next;
  try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach((fn) => fn());
}

export function subscribePreview(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function resetPreviewState(): void {
  commit(buildInitialPreviewState());
}

function getRosterForDate(tenantId: string, workDate: string): BarberRosterDto[] {
  return state.staff
    .filter((s) => s.tenantId === tenantId)
    .map((s) => {
      const ov = state.rosterOverrides[`${tenantId}:${workDate}:${s.id}`];
      return {
        id: s.id,
        tenantId: s.tenantId,
        fullName: s.fullName,
        role: s.role,
        canAcceptAppointments: s.canAcceptAppointments,
        serviceCommissionBps: s.serviceCommissionBps,
        productCommissionBps: s.productCommissionBps,
        workDate,
        isWorkingToday: ov ? ov.isWorkingToday : s.canAcceptAppointments,
        shiftStart: ov ? ov.shiftStart : s.shiftStart,
        shiftEnd: ov ? ov.shiftEnd : s.shiftEnd,
      };
    });
}

export const previewStore = {
  listTenants: (): readonly TenantPublicSummary[] => state.tenants,
  getTenantBootstrap(slug: string, workDate: string): TenantBootstrapData {
    const tenant = state.tenants.find((t) => t.slug === slug) ?? state.tenants[0];
    if (!tenant) throw new Error('No hay barberías configuradas.');
    const items = state.catalog.filter((c) => c.tenantId === tenant.id);
    return {
      tenant,
      services: items.filter((c) => c.itemType === CatalogItemType.SERVICE),
      products: items.filter((c) => c.itemType === CatalogItemType.PRODUCT),
      roster: getRosterForDate(tenant.id, workDate),
    };
  },
  getSlots(tenantId: string, staffId: string, workDate: string, durationMinutes: number): readonly TimeSlotDto[] {
    const roster = getRosterForDate(tenantId, workDate).find((r) => r.id === staffId);
    if (!roster) return [];
    const dayAppts = state.appointments.filter((a) => a.tenantId === tenantId && toLocalDateKey(new Date(a.startIso)) === workDate);
    const dayBlocks = state.blocks.filter((b) => b.tenantId === tenantId && toLocalDateKey(new Date(b.startIso)) === workDate);
    return computeAvailableSlots({ roster, workDate, durationMinutes, appointments: dayAppts, blocks: dayBlocks });
  },
  getLoyalty(tenantId: string, phone: string): LoyaltyState {
    const tenant = state.tenants.find((t) => t.id === tenantId);
    return state.loyalty[`${tenantId}:${normalizePhone(phone)}`] ?? {
      stampsCount: 0,
      stampsThreshold: tenant?.loyaltyThreshold ?? 5,
      hasFreeReward: false,
    };
  },
  createBooking(input: BookingInput): BookingReceipt {
    const { nextState, receipt } = applyBookingMutation(state, input);
    commit(nextState);
    return receipt;
  },
  login(input: LoginInput): AuthSessionDto {
    const tenant = state.tenants.find((t) => t.slug === input.tenantSlug);
    if (!tenant) throw new Error('Selecciona una barbería válida.');
    const user = state.staff.find((s) => s.tenantId === tenant.id && s.email.toLowerCase() === input.email.trim().toLowerCase());
    if (!user || user.password !== input.password) throw new Error('Correo o contraseña incorrectos.');
    return {
      token: `preview-${user.id}`,
      user: {
        id: user.id,
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        businessName: tenant.businessName,
        fullName: user.fullName,
        role: user.role,
        canAcceptAppointments: user.canAcceptAppointments,
      },
    };
  },
  getWorkspace(tenantId: string, staffFilterId?: string): BarberWorkspaceData {
    const today = getTodayDateKey();
    const tenant = state.tenants.find((t) => t.id === tenantId) ?? state.tenants[0];
    if (!tenant) throw new Error('Tenant no encontrado.');
    const roster = getRosterForDate(tenant.id, today);
    const dayAppts = state.appointments.filter((a) => a.tenantId === tenant.id && toLocalDateKey(new Date(a.startIso)) === today && (!staffFilterId || a.staffId === staffFilterId));
    const dayBlocks = state.blocks.filter((b) => b.tenantId === tenant.id && toLocalDateKey(new Date(b.startIso)) === today && (!staffFilterId || b.staffId === staffFilterId));
    const cashSummary = computeDailyCashSummary(today, roster, state.appointments.filter((a) => a.tenantId === tenant.id), state.extraCommissions);
    return {
      tenant,
      roster,
      products: state.catalog.filter((c) => c.tenantId === tenant.id && c.itemType === CatalogItemType.PRODUCT),
      appointments: dayAppts,
      blocks: dayBlocks,
      cashSummary,
      loyaltyByPhone: state.loyalty,
    };
  },
  updateDailyRoster(input: RosterUpdateInput): void {
    const nextStaff = state.staff.map((s) =>
      s.id !== input.staffId
        ? s
        : { ...s, canAcceptAppointments: input.canAcceptAppointments ?? (s.role === UserRole.OWNER ? input.isWorkingToday : s.canAcceptAppointments), shiftStart: input.shiftStart, shiftEnd: input.shiftEnd },
    );
    commit({
      ...state,
      staff: nextStaff,
      rosterOverrides: { ...state.rosterOverrides, [`${input.tenantId}:${input.workDate}:${input.staffId}`]: { isWorkingToday: input.isWorkingToday, shiftStart: input.shiftStart, shiftEnd: input.shiftEnd } },
    });
  },
  createChairBlock(input: ChairBlockInput): StaffBlockDto {
    const startIso = toLocalIso(input.workDate, input.startTime);
    const block: StaffBlockDto = { id: `blk-${Date.now().toString(36)}`, tenantId: input.tenantId, staffId: input.staffId, startIso, endIso: addMinutesIso(startIso, input.durationMinutes), reason: input.reason, notes: input.notes.trim() };
    commit({ ...state, blocks: [...state.blocks, block] });
    return block;
  },
  deleteChairBlock: (blockId: string): void => commit({ ...state, blocks: state.blocks.filter((b) => b.id !== blockId) }),
  updateAppointmentStatus: (input: StatusUpdateInput): void =>
    commit({ ...state, appointments: state.appointments.map((a) => (a.id === input.appointmentId ? { ...a, status: input.status } : a)) }),
  checkoutAppointment(input: CheckoutInput): AppointmentDto {
    const { nextState, appointment } = applyCheckoutMutation(state, input);
    commit(nextState);
    return appointment;
  },
};
