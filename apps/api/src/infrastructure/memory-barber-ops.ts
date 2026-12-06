import { randomUUID } from 'node:crypto';
import {
  ScheduleBlockReason,
  UserRole,
  type AuthSessionUser,
  type BarberRosterDto,
  type StaffBlockDto,
} from '@belleza-ya/shared';
import { verifyPassword } from '../domain/auth.js';
import { StoreError } from '../domain/errors.js';
import {
  formatMsAsCoIso,
  isValidDateString,
  isValidTimeString,
  parseCoDateTimeToMs,
} from '../domain/slots.js';
import {
  hasScheduleOverlap,
  toBarberRosterDto,
  type MemoryState,
} from './memory-state.js';
import type {
  AuthenticateStaffInput,
  CreateBlockInput,
  UpdateRosterInput,
} from './store-port.js';
export { getBarberDashboardOp } from './memory-dashboard-op.js';
export { completeAppointmentOp, updateAppointmentStatusOp } from './memory-checkout-op.js';

const VALID_BLOCK_REASONS = new Set<string>(Object.values(ScheduleBlockReason));

export function authenticateStaffOp(
  state: MemoryState,
  input: AuthenticateStaffInput,
): AuthSessionUser | null {
  const tenant = state.tenants.find((t) => t.slug === input.tenantSlug);
  if (!tenant) return null;
  const email = input.email.trim().toLowerCase();
  const user = state.staff.find(
    (s) => s.tenantId === tenant.id && s.email.toLowerCase() === email && s.isActive,
  );
  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    return null;
  }
  return {
    id: user.id,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    businessName: tenant.businessName,
    fullName: user.fullName,
    role: user.role,
    canAcceptAppointments: user.canAcceptAppointments,
  };
}

export function updateRosterOp(state: MemoryState, input: UpdateRosterInput): BarberRosterDto {
  if (!isValidDateString(input.workDate)) {
    throw new StoreError(400, 'Invalid workDate, expected YYYY-MM-DD');
  }
  if (!isValidTimeString(input.shiftStart) || !isValidTimeString(input.shiftEnd)) {
    throw new StoreError(400, 'Invalid shiftStart or shiftEnd format');
  }
  if (parseCoDateTimeToMs(input.workDate, input.shiftEnd) <= parseCoDateTimeToMs(input.workDate, input.shiftStart)) {
    throw new StoreError(400, 'shiftEnd must be after shiftStart');
  }
  const staff = state.staff.find(
    (s) => s.tenantId === input.tenantId && s.id === input.staffId && s.isActive,
  );
  if (!staff) throw new StoreError(404, 'Barber not found in this barbershop');

  if (typeof input.canAcceptAppointments === 'boolean') {
    staff.canAcceptAppointments = input.canAcceptAppointments;
  }
  const nextRoster = {
    isWorkingToday: input.isWorkingToday,
    shiftStart: input.shiftStart.slice(0, 5),
    shiftEnd: input.shiftEnd.slice(0, 5),
  };
  state.rosters.set(`${input.tenantId}:${staff.id}:${input.workDate}`, nextRoster);
  return toBarberRosterDto(staff, input.workDate, nextRoster);
}

export function createBlockOp(state: MemoryState, input: CreateBlockInput): StaffBlockDto {
  if (input.actorRole !== UserRole.OWNER && input.staffId !== input.actorUserId) {
    throw new StoreError(403, 'Staff members can only block their own chair');
  }
  if (!VALID_BLOCK_REASONS.has(input.reason)) {
    throw new StoreError(400, 'Invalid block reason');
  }
  const staff = state.staff.find(
    (s) => s.tenantId === input.tenantId && s.id === input.staffId && s.isActive,
  );
  if (!staff) throw new StoreError(404, 'Barber not found in this barbershop');

  const startMs = Date.parse(input.startIso);
  const endMs = Date.parse(input.endIso);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    throw new StoreError(400, 'Block endIso must be after startIso');
  }
  if (hasScheduleOverlap(state, input.tenantId, staff.id, startMs, endMs)) {
    throw new StoreError(409, 'Block overlaps an existing appointment or block');
  }
  const block: StaffBlockDto = {
    id: randomUUID(),
    tenantId: input.tenantId,
    staffId: staff.id,
    startIso: formatMsAsCoIso(startMs),
    endIso: formatMsAsCoIso(endMs),
    reason: input.reason,
    notes: input.notes.trim().slice(0, 160),
  };
  state.blocks.push(block);
  return block;
}

export function deleteBlockOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly actorUserId: string; readonly actorRole: UserRole; readonly blockId: string },
): { readonly deleted: true; readonly id: string } {
  const idx = state.blocks.findIndex(
    (b) => b.id === params.blockId && b.tenantId === params.tenantId,
  );
  if (idx === -1) throw new StoreError(404, 'Block not found');
  const block = state.blocks[idx];
  if (!block) throw new StoreError(404, 'Block not found');
  if (params.actorRole !== UserRole.OWNER && block.staffId !== params.actorUserId) {
    throw new StoreError(403, 'Staff members can only remove their own chair blocks');
  }
  state.blocks.splice(idx, 1);
  return { deleted: true, id: block.id };
}
