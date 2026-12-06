import type {
  AppointmentStatus,
  BillingInterval,
  MembershipPlanCode,
  PaymentMethod,
  PaymentStatus,
  SubscriptionStatus,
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

export interface AppointmentPreview {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly status: AppointmentStatus;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
}

export interface ApiHealthResponse {
  readonly status: 'ok';
  readonly service: string;
  readonly environment: string;
  readonly timestampIso: string;
}
