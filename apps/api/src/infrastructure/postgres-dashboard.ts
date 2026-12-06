import type { Pool } from 'pg';
import { CatalogItemType, UserRole, type LoyaltyState, type PaymentMethod } from '@belleza-ya/shared';
import { computeDailyCashSummary, type CompletedInvoiceSummary } from '../domain/cash-settlement.js';
import { StoreError } from '../domain/errors.js';
import { isValidDateString } from '../domain/slots.js';
import {
  mapAppointmentRow,
  mapBlockRow,
  mapCatalogRow,
  mapRosterRow,
  withTenantTx,
  type AppointmentRow,
  type BlockRow,
  type CatalogRow,
} from './postgres-helpers.js';
import { findTenantById, queryStaffWithRoster } from './postgres-public.js';
import type { BarberDashboardDto } from './store-port.js';

export async function pgGetBarberDashboard(
  pool: Pool,
  params: { readonly tenantId: string; readonly actorUserId: string; readonly actorRole: UserRole; readonly date: string },
): Promise<BarberDashboardDto> {
  if (!isValidDateString(params.date)) throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  const tenant = await findTenantById(pool, params.tenantId);
  const isOwner = params.actorRole === UserRole.OWNER;
  const scopedArgs = isOwner ? [tenant.id, params.date] : [tenant.id, params.date, params.actorUserId];
  const staffFilter = isOwner ? '' : 'AND staff_id = $3';
  const apptStaffFilter = isOwner ? '' : 'AND a.staff_id = $3';

  return withTenantTx(pool, tenant.id, async (client) => {
    const allStaff = await queryStaffWithRoster(client, tenant.id, params.date);
    const visibleStaff = allStaff.filter((s) => isOwner || s.id === params.actorUserId);
    const barbers = visibleStaff.map((s) => mapRosterRow(s, tenant, params.date));

    const blkRes = await client.query<BlockRow>(
      `SELECT id, tenant_id, staff_id, reason, notes,
              to_char(lower(block_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
              to_char(upper(block_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS end_iso
       FROM staff_blocks WHERE tenant_id = $1 AND lower(block_range)::date = $2::date ${staffFilter}
       ORDER BY lower(block_range) ASC`,
      scopedArgs,
    );

    const apptRes = await client.query<AppointmentRow>(
      `SELECT a.id, a.tenant_id, a.staff_id, u.full_name AS staff_name, c.full_name AS customer_name, c.phone AS customer_phone,
              a.service_id, s.name AS service_name, a.status, a.payment_method, a.payment_status,
              to_char(lower(a.slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
              to_char(upper(a.slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS end_iso,
              COALESCE((SELECT ii.unit_sale_cents FROM invoice_items ii WHERE ii.invoice_id = i.id AND ii.catalog_item_id = a.service_id LIMIT 1), s.sale_price_cents) AS service_price_cents,
              COALESCE((SELECT SUM(ii.unit_sale_cents * ii.quantity) FROM invoice_items ii WHERE ii.invoice_id = i.id AND ii.catalog_item_id <> a.service_id), 0) AS extras_total_cents,
              COALESCE(i.tip_cents, 0) AS tip_cents,
              COALESCE(i.total_cents, s.sale_price_cents) AS total_cents,
              EXISTS(SELECT 1 FROM loyalty_transactions lt WHERE lt.appointment_id = a.id AND lt.stamps_delta < 0) AS free_reward_applied
       FROM appointments a
       JOIN users u ON u.id = a.staff_id
       JOIN customers c ON c.id = a.customer_id
       JOIN catalog_items s ON s.id = a.service_id
       LEFT JOIN invoices i ON i.appointment_id = a.id
       WHERE a.tenant_id = $1 AND lower(a.slot_range)::date = $2::date ${apptStaffFilter}
       ORDER BY lower(a.slot_range) ASC`,
      scopedArgs,
    );

    const catRes = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity
       FROM catalog_items WHERE tenant_id = $1 AND is_active = TRUE ORDER BY name ASC`,
      [tenant.id],
    );
    const catalog = catRes.rows.map(mapCatalogRow);
    const services = catalog.filter((c) => c.itemType === CatalogItemType.SERVICE);
    const products = catalog.filter((c) => c.itemType === CatalogItemType.PRODUCT);

    const invRes = await client.query<{
      staff_id: string;
      collected_by_staff_id: string | null;
      payment_method: PaymentMethod;
      total_cents: string | number;
      tip_cents: string | number;
      services_commission_cents: string | number;
      products_commission_cents: string | number;
    }>(
      `SELECT a.staff_id, i.collected_by_staff_id, i.payment_method, i.total_cents, i.tip_cents,
              COALESCE(SUM(CASE WHEN ci.item_type = 'service' THEN ii.staff_commission_cents ELSE 0 END), 0) AS services_commission_cents,
              COALESCE(SUM(CASE WHEN ci.item_type = 'product' THEN ii.staff_commission_cents ELSE 0 END), 0) AS products_commission_cents
       FROM invoices i
       JOIN appointments a ON a.id = i.appointment_id
       LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
       LEFT JOIN catalog_items ci ON ci.id = ii.catalog_item_id
       WHERE i.tenant_id = $1 AND lower(a.slot_range)::date = $2::date ${apptStaffFilter}
       GROUP BY a.staff_id, i.collected_by_staff_id, i.payment_method, i.total_cents, i.tip_cents`,
      scopedArgs,
    );
    const invoices: CompletedInvoiceSummary[] = invRes.rows.map((r) => ({
      workDate: params.date,
      staffId: r.staff_id,
      collectedByStaffId: r.collected_by_staff_id,
      paymentMethod: r.payment_method,
      totalCents: Number(r.total_cents),
      tipCents: Number(r.tip_cents),
      servicesCommissionCents: Number(r.services_commission_cents),
      productsCommissionCents: Number(r.products_commission_cents),
    }));

    const custRes = await client.query<{ phone: string; stamps_count: number; has_free_reward: boolean }>(
      `SELECT phone, stamps_count, has_free_reward FROM customers WHERE tenant_id = $1`,
      [tenant.id],
    );
    const loyaltyByPhone: Record<string, LoyaltyState> = {};
    for (const c of custRes.rows) {
      loyaltyByPhone[`${tenant.id}:${c.phone}`] = {
        stampsCount: c.stamps_count,
        stampsThreshold: tenant.loyaltyThreshold,
        hasFreeReward: c.has_free_reward,
      };
    }

    return {
      date: params.date,
      tenant,
      barbers,
      blocks: blkRes.rows.map(mapBlockRow),
      appointments: apptRes.rows.map(mapAppointmentRow),
      services,
      products,
      lowStockProducts: isOwner ? products.filter((p) => p.lowStockAlert) : [],
      cashSummary: computeDailyCashSummary(
        params.date,
        visibleStaff.map((s) => ({ id: s.id, fullName: s.full_name })),
        invoices,
      ),
      loyaltyByPhone,
    };
  });
}
