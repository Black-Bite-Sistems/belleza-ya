import type {
  AppointmentDto,
  AppointmentStatus,
  AuthSessionDto,
  BarberRosterDto,
  CatalogItemDto,
  DailyCashSummaryDto,
  LoyaltyState,
  PaymentMethod,
  ScheduleBlockReason,
  StaffBlockDto,
  TenantPublicSummary,
} from '@belleza-ya/shared';

export type DataSourceMode = 'api' | 'preview';

export interface TenantBootstrapData {
  readonly tenant: TenantPublicSummary;
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly roster: readonly BarberRosterDto[];
}

export interface BookingInput {
  readonly tenantSlug: string;
  readonly serviceId: string;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly paymentMethod: PaymentMethod;
  readonly consentAccepted: boolean;
  readonly _hp_website: string;
}

export interface BookingReceipt {
  readonly appointment: AppointmentDto;
  readonly loyalty: LoyaltyState;
  readonly tenantName: string;
  readonly nequiQrPhone: string | null;
}

export interface RosterUpdateInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly workDate: string;
  readonly isWorkingToday: boolean;
  readonly canAcceptAppointments?: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
}

export interface ChairBlockInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly workDate: string;
  readonly startTime: string;
  readonly durationMinutes: number;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export interface CheckoutProductLine {
  readonly catalogItemId: string;
  readonly quantity: number;
}

export interface CheckoutInput {
  readonly tenantId: string;
  readonly appointmentId: string;
  readonly extraProducts: readonly CheckoutProductLine[];
  readonly tipCents: number;
  readonly paymentMethod: PaymentMethod;
  readonly applyFreeReward: boolean;
}

export interface StatusUpdateInput {
  readonly tenantId: string;
  readonly appointmentId: string;
  readonly status: AppointmentStatus;
}

export interface LoginInput {
  readonly tenantSlug: string;
  readonly email: string;
  readonly password: string;
}

export interface DemoCredentialHint {
  readonly label: string;
  readonly tenantSlug: string;
  readonly email: string;
  readonly password: string;
}

export interface BarberWorkspaceData {
  readonly tenant: TenantPublicSummary;
  readonly roster: readonly BarberRosterDto[];
  readonly products: readonly CatalogItemDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
}

export type LoginResult = AuthSessionDto;
