import type {
  AppointmentStatus,
  BillingInterval,
  CatalogItemType,
  MembershipPlanCode,
  PaymentMethod,
  PaymentStatus,
  ScheduleBlockReason,
  SubscriptionStatus,
  UserRole,
} from './enums.js';

export interface LoyaltyState {
  readonly stampsCount: number;
  readonly stampsThreshold: number;
  readonly hasFreeReward: boolean;
}

export interface CommissionSnapshot {
  readonly grossAmountCents: number;
  readonly costPriceCents: number;
  readonly commissionBps: number;
  readonly staffCommissionCents: number;
  readonly tenantNetCents: number;
}

export interface MembershipPlanSummary {
  readonly code: MembershipPlanCode;
  readonly name: string;
  readonly interval: BillingInterval;
  readonly priceCop: number;
  readonly maxStaff: number;
  readonly includesWompiCheckout: boolean;
  readonly includesDeliveryModule: boolean;
}

export interface TenantSubscriptionSummary {
  readonly tenantId: string;
  readonly planCode: MembershipPlanCode;
  readonly status: SubscriptionStatus;
  readonly currentPeriodEndIso: string;
}

export interface TenantPublicSummary {
  readonly id: string;
  readonly slug: string;
  readonly businessName: string;
  readonly loyaltyThreshold: number;
  readonly openDaysLabel: string;
  readonly hoursLabel: string;
  readonly acceptsWompi: boolean;
  readonly nequiQrPhone: string | null;
}

export interface CatalogItemDto {
  readonly id: string;
  readonly tenantId: string;
  readonly itemType: CatalogItemType;
  readonly name: string;
  readonly durationMinutes: number | null;
  readonly salePriceCents: number;
  readonly stockQuantity: number;
  readonly lowStockAlert: boolean;
}

export interface BarberRosterDto {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly canAcceptAppointments: boolean;
  readonly serviceCommissionBps: number;
  readonly productCommissionBps: number;
  readonly workDate: string;
  readonly isWorkingToday: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
}

export interface TimeSlotDto {
  readonly startIso: string;
  readonly endIso: string;
  readonly label: string;
  readonly available: boolean;
}

export interface StaffBlockDto {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export interface AppointmentDto {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly staffName: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly serviceId: string;
  readonly serviceName: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly status: AppointmentStatus;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly servicePriceCents: number;
  readonly extrasTotalCents: number;
  readonly tipCents: number;
  readonly totalCents: number;
  readonly freeRewardApplied: boolean;
}

export interface BarberCommissionLedgerDto {
  readonly staffId: string;
  readonly staffName: string;
  readonly completedCount: number;
  readonly servicesCommissionCents: number;
  readonly productsCommissionCents: number;
  readonly collectedPersonalNequiCents: number;
  readonly netPayoutCents: number;
}

export interface DailyCashSummaryDto {
  readonly date: string;
  readonly cashCents: number;
  readonly wompiCents: number;
  readonly nequiBusinessCents: number;
  readonly nequiStaffCents: number;
  readonly tipsCents: number;
  readonly totalCents: number;
  readonly byBarber: readonly BarberCommissionLedgerDto[];
}

export interface AuthSessionUser {
  readonly id: string;
  readonly tenantId: string;
  readonly tenantSlug: string;
  readonly businessName: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly canAcceptAppointments: boolean;
}

export interface AuthSessionDto {
  readonly token: string;
  readonly user: AuthSessionUser;
}

export interface ApiHealthResponse {
  readonly status: 'ok';
  readonly service: string;
  readonly environment: string;
  readonly timestampIso: string;
}
