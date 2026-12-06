import type { Pool, PoolClient } from 'pg';
import {
  CatalogItemType,
  type AppointmentStatus,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { computeAvailableSlots, isValidDateString } from '../domain/slots.js';
import { normalizePhone } from './memory-state.js';
import {
  mapBlockRow,
  mapCatalogRow,
  mapRosterRow,
  mapTenantRow,
  withTenantTx,
  type BlockRow,
  type CatalogRow,
  type StaffRow,
  type TenantRow,
} from './postgres-helpers.js';
import type {
  AvailableSlotsResponseDto,
  LoyaltyLookupDto,
  TenantDetailsDto,
} from './store-port.js';

const TENANT_COLS = `id, slug, business_name, loyalty_threshold, wompi_public_key, nequi_qr_phone, open_days_label, default_open_time::text, default_close_time::text`;

export async function findTenantBySlug(pool: Pool, slug: string): Promise<TenantPublicSummary> {
  const res = await pool.query<TenantRow>(`SELECT ${TENANT_COLS} FROM tenants WHERE slug = $1 AND is_active = TRUE`, [slug]);
  const row = res.rows[0];
  if (!row) throw new StoreError(404, 'Barbershop not found');
  return mapTenantRow(row);
}

export async function findTenantById(pool: Pool, tenantId: string): Promise<TenantPublicSummary> {
  const res = await pool.query<TenantRow>(`SELECT ${TENANT_COLS} FROM tenants WHERE id = $1 AND is_active = TRUE`, [tenantId]);
  const row = res.rows[0];
  if (!row) throw new StoreError(404, 'Barbershop not found');
  return mapTenantRow(row);
}

export async function pgListTenants(pool: Pool): Promise<readonly TenantPublicSummary[]> {
  const res = await pool.query<TenantRow>(`SELECT ${TENANT_COLS} FROM tenants WHERE is_active = TRUE ORDER BY business_name ASC`);
  return res.rows.map(mapTenantRow);
}

export async function queryStaffWithRoster(client: PoolClient, tenantId: string, workDate: string): Promise<StaffRow[]> {
  const res = await client.query<StaffRow>(
    `SELECT u.id, u.tenant_id, u.full_name, u.email, u.password_hash, u.role, u.can_accept_appointments,
            u.service_commission_bps, u.product_commission_bps, u.is_active,
            r.is_working, r.shift_start::text, r.shift_end::text
     FROM users u
     LEFT JOIN staff_daily_rosters r ON r.tenant_id = u.tenant_id AND r.staff_id = u.id AND r.work_date = $2::date
     WHERE u.tenant_id = $1 AND u.is_active = TRUE
     ORDER BY u.role ASC, u.full_name ASC`,
    [tenantId, workDate],
  );
  return res.rows;
}

export async function pgGetTenantDetails(pool: Pool, slug: string, date: string): Promise<TenantDetailsDto> {
  if (!isValidDateString(date)) throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  const tenant = await findTenantBySlug(pool, slug);

  return withTenantTx(pool, tenant.id, async (client) => {
    const staffRows = await queryStaffWithRoster(client, tenant.id, date);
    const barbers = staffRows
      .filter((s) => s.can_accept_appointments)
      .map((s) => mapRosterRow(s, tenant, date))
      .filter((b) => b.isWorkingToday);

    const catRes = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity
       FROM catalog_items WHERE tenant_id = $1 AND is_active = TRUE ORDER BY name ASC`,
      [tenant.id],
    );
    const catalog = catRes.rows.map(mapCatalogRow);
    return {
      tenant,
      barbers,
      services: catalog.filter((c) => c.itemType === CatalogItemType.SERVICE),
      products: catalog.filter((c) => c.itemType === CatalogItemType.PRODUCT),
    };
  });
}

export async function pgGetAvailableSlots(
  pool: Pool,
  params: { readonly tenantSlug: string; readonly date: string; readonly staffId: string; readonly serviceId: string },
): Promise<AvailableSlotsResponseDto> {
  if (!isValidDateString(params.date)) throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  const tenant = await findTenantBySlug(pool, params.tenantSlug);

  return withTenantTx(pool, tenant.id, async (client) => {
    const staffRows = await queryStaffWithRoster(client, tenant.id, params.date);
    const staffRow = staffRows.find((s) => s.id === params.staffId);
    if (!staffRow) throw new StoreError(404, 'Barber not found for this barbershop');

    const svcRes = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity
       FROM catalog_items WHERE tenant_id = $1 AND id = $2 AND item_type = 'service' AND is_active = TRUE`,
      [tenant.id, params.serviceId],
    );
    const service = svcRes.rows[0];
    if (!service || service.duration_minutes === null) throw new StoreError(404, 'Service not found for this barbershop');

    const roster = mapRosterRow(staffRow, tenant, params.date);
    const blkRes = await client.query<BlockRow>(
      `SELECT id, tenant_id, staff_id, reason, notes,
              to_char(lower(block_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
              to_char(upper(block_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS end_iso
       FROM staff_blocks WHERE tenant_id = $1 AND staff_id = $2 AND lower(block_range)::date = $3::date`,
      [tenant.id, staffRow.id, params.date],
    );
    const apptRes = await client.query<{ start_iso: string; end_iso: string; status: AppointmentStatus }>(
      `SELECT status,
              to_char(lower(slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
              to_char(upper(slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS end_iso
       FROM appointments
       WHERE tenant_id = $1 AND staff_id = $2 AND status IN ('pending', 'confirmed')
         AND lower(slot_range)::date = $3::date`,
      [tenant.id, staffRow.id, params.date],
    );

    return {
      date: params.date,
      staffId: staffRow.id,
      serviceId: service.id,
      durationMinutes: service.duration_minutes,
      slots: computeAvailableSlots({
        workDate: params.date,
        shiftStart: roster.shiftStart,
        shiftEnd: roster.shiftEnd,
        durationMinutes: service.duration_minutes,
        blocks: blkRes.rows.map(mapBlockRow),
        appointments: apptRes.rows.map((a) => ({
          startIso: a.start_iso,
          endIso: a.end_iso,
          status: a.status,
        })),
        isWorking: staffRow.can_accept_appointments && roster.isWorkingToday,
      }),
    };
  });
}

export async function pgGetLoyaltyByPhone(
  pool: Pool,
  tenantSlug: string,
  rawPhone: string,
): Promise<LoyaltyLookupDto> {
  const tenant = await findTenantBySlug(pool, tenantSlug);
  const phone = normalizePhone(rawPhone);
  if (phone.length < 7) throw new StoreError(400, 'A valid phone number is required');

  return withTenantTx(pool, tenant.id, async (client) => {
    const res = await client.query<{ full_name: string; stamps_count: number; has_free_reward: boolean }>(
      `SELECT full_name, stamps_count, has_free_reward FROM customers WHERE tenant_id = $1 AND phone = $2`,
      [tenant.id, phone],
    );
    const row = res.rows[0];
    return {
      phone,
      customerName: row?.full_name ?? null,
      stampsCount: row?.stamps_count ?? 0,
      stampsThreshold: tenant.loyaltyThreshold,
      hasFreeReward: row?.has_free_reward ?? false,
    };
  });
}
