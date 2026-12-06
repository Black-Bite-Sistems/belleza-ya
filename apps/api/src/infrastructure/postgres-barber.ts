import type { Pool } from 'pg';
import {
  ScheduleBlockReason,
  UserRole,
  type AuthSessionUser,
  type BarberRosterDto,
  type StaffBlockDto,
} from '@belleza-ya/shared';
import { verifyPassword } from '../domain/auth.js';
import { StoreError } from '../domain/errors.js';
import { formatMsAsCoIso, isValidDateString, isValidTimeString, parseCoDateTimeToMs } from '../domain/slots.js';
import { mapRosterRow, withTenantTx, type StaffRow } from './postgres-helpers.js';
import { findTenantById, findTenantBySlug, queryStaffWithRoster } from './postgres-public.js';
import type { AuthenticateStaffInput, CreateBlockInput, UpdateRosterInput } from './store-port.js';
export { pgGetBarberDashboard } from './postgres-dashboard.js';

const VALID_BLOCK_REASONS = new Set<string>(Object.values(ScheduleBlockReason));

export async function pgAuthenticateStaff(pool: Pool, input: AuthenticateStaffInput): Promise<AuthSessionUser | null> {
  const tenant = await findTenantBySlug(pool, input.tenantSlug).catch(() => null);
  if (!tenant) return null;

  return withTenantTx(pool, tenant.id, async (client) => {
    const res = await client.query<StaffRow>(
      `SELECT id, tenant_id, full_name, email, password_hash, role, can_accept_appointments,
              service_commission_bps, product_commission_bps, is_active,
              NULL::boolean AS is_working, NULL::text AS shift_start, NULL::text AS shift_end
       FROM users WHERE tenant_id = $1 AND lower(email) = lower($2) AND is_active = TRUE`,
      [tenant.id, input.email.trim()],
    );
    const user = res.rows[0];
    if (!user || !verifyPassword(input.password, user.password_hash)) return null;
    return {
      id: user.id,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      businessName: tenant.businessName,
      fullName: user.full_name,
      role: user.role,
      canAcceptAppointments: user.can_accept_appointments,
    };
  });
}

export async function pgUpdateRoster(pool: Pool, input: UpdateRosterInput): Promise<BarberRosterDto> {
  if (!isValidDateString(input.workDate)) throw new StoreError(400, 'Invalid workDate, expected YYYY-MM-DD');
  if (!isValidTimeString(input.shiftStart) || !isValidTimeString(input.shiftEnd)) {
    throw new StoreError(400, 'Invalid shift format');
  }
  if (parseCoDateTimeToMs(input.workDate, input.shiftEnd) <= parseCoDateTimeToMs(input.workDate, input.shiftStart)) {
    throw new StoreError(400, 'shiftEnd must be after shiftStart');
  }
  const tenant = await findTenantById(pool, input.tenantId);

  return withTenantTx(pool, tenant.id, async (client) => {
    if (typeof input.canAcceptAppointments === 'boolean') {
      const upd = await client.query(
        `UPDATE users SET can_accept_appointments = $3 WHERE tenant_id = $1 AND id = $2 AND is_active = TRUE`,
        [tenant.id, input.staffId, input.canAcceptAppointments],
      );
      if (upd.rowCount === 0) throw new StoreError(404, 'Barber not found in this barbershop');
    }
    await client.query(
      `INSERT INTO staff_daily_rosters (tenant_id, staff_id, work_date, is_working, shift_start, shift_end)
       VALUES ($1, $2, $3::date, $4, $5::time, $6::time)
       ON CONFLICT (tenant_id, staff_id, work_date)
       DO UPDATE SET is_working = EXCLUDED.is_working, shift_start = EXCLUDED.shift_start, shift_end = EXCLUDED.shift_end, updated_at = NOW()`,
      [tenant.id, input.staffId, input.workDate, input.isWorkingToday, input.shiftStart.slice(0, 5), input.shiftEnd.slice(0, 5)],
    );
    const staffRows = await queryStaffWithRoster(client, tenant.id, input.workDate);
    const updated = staffRows.find((s) => s.id === input.staffId);
    if (!updated) throw new StoreError(404, 'Barber not found in this barbershop');
    return mapRosterRow(updated, tenant, input.workDate);
  });
}

export async function pgCreateBlock(pool: Pool, input: CreateBlockInput): Promise<StaffBlockDto> {
  if (input.actorRole !== UserRole.OWNER && input.staffId !== input.actorUserId) {
    throw new StoreError(403, 'Staff members can only block their own chair');
  }
  if (!VALID_BLOCK_REASONS.has(input.reason)) throw new StoreError(400, 'Invalid block reason');
  const startMs = Date.parse(input.startIso);
  const endMs = Date.parse(input.endIso);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    throw new StoreError(400, 'Block endIso must be after startIso');
  }
  const startIso = formatMsAsCoIso(startMs);
  const endIso = formatMsAsCoIso(endMs);

  return withTenantTx(pool, input.tenantId, async (client) => {
    const userRes = await client.query(`SELECT 1 FROM users WHERE tenant_id = $1 AND id = $2 AND is_active = TRUE`, [input.tenantId, input.staffId]);
    if (userRes.rowCount === 0) throw new StoreError(404, 'Barber not found in this barbershop');

    const apptConflict = await client.query(
      `SELECT 1 FROM appointments WHERE tenant_id = $1 AND staff_id = $2 AND status IN ('pending', 'confirmed')
       AND slot_range && tsrange(($3::timestamptz AT TIME ZONE 'America/Bogota'), ($4::timestamptz AT TIME ZONE 'America/Bogota'), '[)')`,
      [input.tenantId, input.staffId, startIso, endIso],
    );
    if (apptConflict.rowCount && apptConflict.rowCount > 0) {
      throw new StoreError(409, 'Block overlaps an active appointment');
    }

    const res = await client.query<{ id: string }>(
      `INSERT INTO staff_blocks (tenant_id, staff_id, block_range, reason, notes)
       VALUES ($1, $2, tsrange(($3::timestamptz AT TIME ZONE 'America/Bogota'), ($4::timestamptz AT TIME ZONE 'America/Bogota'), '[)'), $5, $6)
       RETURNING id`,
      [input.tenantId, input.staffId, startIso, endIso, input.reason, input.notes.trim().slice(0, 160)],
    );
    const id = res.rows[0]?.id;
    if (!id) throw new StoreError(500, 'Failed to create block');
    return { id, tenantId: input.tenantId, staffId: input.staffId, startIso, endIso, reason: input.reason, notes: input.notes.trim().slice(0, 160) };
  });
}

export async function pgDeleteBlock(
  pool: Pool,
  params: { readonly tenantId: string; readonly actorUserId: string; readonly actorRole: UserRole; readonly blockId: string },
): Promise<{ readonly deleted: true; readonly id: string }> {
  return withTenantTx(pool, params.tenantId, async (client) => {
    const blkRes = await client.query<{ id: string; staff_id: string }>(
      `SELECT id, staff_id FROM staff_blocks WHERE tenant_id = $1 AND id = $2`,
      [params.tenantId, params.blockId],
    );
    const block = blkRes.rows[0];
    if (!block) throw new StoreError(404, 'Block not found');
    if (params.actorRole !== UserRole.OWNER && block.staff_id !== params.actorUserId) {
      throw new StoreError(403, 'Staff members can only remove their own chair blocks');
    }
    await client.query(`DELETE FROM staff_blocks WHERE tenant_id = $1 AND id = $2`, [params.tenantId, params.blockId]);
    return { deleted: true, id: block.id };
  });
}
