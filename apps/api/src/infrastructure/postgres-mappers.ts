import type {
  AppointmentDto,
  AppointmentStatus,
  BarberRosterDto,
  CatalogItemDto,
  CatalogItemType,
  PaymentMethod,
  PaymentStatus,
  ScheduleBlockReason,
  StaffBlockDto,
  TenantPublicSummary,
  UserRole,
} from '@belleza-ya/shared';
import { LOW_STOCK_THRESHOLD } from './seed-catalog.js';

export interface TenantRow {
  readonly id: string;
  readonly slug: string;
  readonly business_name: string;
  readonly loyalty_threshold: number;
  readonly wompi_public_key: string | null;
  readonly nequi_qr_phone: string | null;
  readonly open_days_label: string;
  readonly default_open_time: string;
  readonly default_close_time: string;
}

export interface StaffRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly full_name: string;
  readonly email: string;
  readonly password_hash: string;
  readonly role: UserRole;
  readonly can_accept_appointments: boolean;
  readonly service_commission_bps: number;
  readonly product_commission_bps: number;
  readonly is_active: boolean;
  readonly is_working: boolean | null;
  readonly shift_start: string | null;
  readonly shift_end: string | null;
}

export interface CatalogRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly item_type: CatalogItemType;
  readonly name: string;
  readonly duration_minutes: number | null;
  readonly cost_price_cents: string | number;
  readonly sale_price_cents: string | number;
  readonly stock_quantity: number;
}

export interface AppointmentRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly staff_id: string;
  readonly staff_name: string;
  readonly customer_name: string;
  readonly customer_phone: string;
  readonly service_id: string;
  readonly service_name: string;
  readonly start_iso: string;
  readonly end_iso: string;
  readonly status: AppointmentStatus;
  readonly payment_method: PaymentMethod;
  readonly payment_status: PaymentStatus;
  readonly service_price_cents: string | number;
  readonly extras_total_cents: string | number;
  readonly tip_cents: string | number;
  readonly total_cents: string | number;
  readonly free_reward_applied: boolean;
}

export interface BlockRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly staff_id: string;
  readonly start_iso: string;
  readonly end_iso: string;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export function mapTenantRow(row: TenantRow): TenantPublicSummary {
  const open = row.default_open_time.slice(0, 5);
  const close = row.default_close_time.slice(0, 5);
  return {
    id: row.id,
    slug: row.slug,
    businessName: row.business_name,
    loyaltyThreshold: Number(row.loyalty_threshold),
    openDaysLabel: row.open_days_label,
    hoursLabel: `${open} - ${close}`,
    acceptsWompi: Boolean(row.wompi_public_key && row.wompi_public_key.trim().length > 0),
    nequiQrPhone: row.nequi_qr_phone,
  };
}

export function mapRosterRow(row: StaffRow, tenant: TenantPublicSummary, workDate: string): BarberRosterDto {
  const [defaultStart = '09:00', defaultEnd = '19:00'] = tenant.hoursLabel.split(' - ');
  return {
    id: row.id,
    tenantId: row.tenant_id,
    fullName: row.full_name,
    role: row.role,
    canAcceptAppointments: row.can_accept_appointments,
    serviceCommissionBps: Number(row.service_commission_bps),
    productCommissionBps: Number(row.product_commission_bps),
    workDate,
    isWorkingToday: row.is_working ?? true,
    shiftStart: (row.shift_start ?? defaultStart).slice(0, 5),
    shiftEnd: (row.shift_end ?? defaultEnd).slice(0, 5),
  };
}

export function mapCatalogRow(row: CatalogRow): CatalogItemDto {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    itemType: row.item_type,
    name: row.name,
    durationMinutes: row.duration_minutes,
    salePriceCents: Number(row.sale_price_cents),
    stockQuantity: Number(row.stock_quantity),
    lowStockAlert: row.item_type === 'product' && Number(row.stock_quantity) <= LOW_STOCK_THRESHOLD,
  };
}

export function mapBlockRow(row: BlockRow): StaffBlockDto {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    staffId: row.staff_id,
    startIso: row.start_iso,
    endIso: row.end_iso,
    reason: row.reason,
    notes: row.notes,
  };
}

export function mapAppointmentRow(row: AppointmentRow): AppointmentDto {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    staffId: row.staff_id,
    staffName: row.staff_name,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    serviceId: row.service_id,
    serviceName: row.service_name,
    startIso: row.start_iso,
    endIso: row.end_iso,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    servicePriceCents: Number(row.service_price_cents),
    extrasTotalCents: Number(row.extras_total_cents),
    tipCents: Number(row.tip_cents),
    totalCents: Number(row.total_cents),
    freeRewardApplied: row.free_reward_applied,
  };
}
