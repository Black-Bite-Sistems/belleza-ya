import type {
  AppointmentDto,
  AppointmentStatus,
  AuthSessionUser,
  BarberRosterDto,
  CatalogItemDto,
  DailyCashSummaryDto,
  LoyaltyState,
  PaymentMethod,
  ScheduleBlockReason,
  StaffBlockDto,
  TenantPublicSummary,
  TimeSlotDto,
  UserRole,
} from '@belleza-ya/shared';

export interface TenantDetailsDto {
  readonly tenant: TenantPublicSummary;
  readonly barbers: readonly BarberRosterDto[];
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
}

export interface AvailableSlotsResponseDto {
  readonly date: string;
  readonly staffId: string;
  readonly serviceId: string;
  readonly durationMinutes: number;
  readonly slots: readonly TimeSlotDto[];
}

export interface LoyaltyLookupDto extends LoyaltyState {
  readonly phone: string;
  readonly customerName: string | null;
}

export interface BookAppointmentInput {
  readonly tenantSlug: string;
  readonly staffId: string;
  readonly serviceId: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly startIso: string;
  readonly paymentMethod: PaymentMethod;
  readonly consentAccepted: boolean;
  readonly policyVersion: string;
  readonly acceptedIp: string;
  readonly idempotencyKey: string | null;
}

export interface BookAppointmentResult {
  readonly statusCode: number;
  readonly appointment: AppointmentDto;
  readonly loyalty: LoyaltyState;
  readonly idempotentReplay: boolean;
}

export interface AuthenticateStaffInput {
  readonly tenantSlug: string;
  readonly email: string;
  readonly password: string;
}

export interface BarberDashboardDto {
  readonly date: string;
  readonly tenant: TenantPublicSummary;
  readonly barbers: readonly BarberRosterDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly lowStockProducts: readonly CatalogItemDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
}

export interface UpdateRosterInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly workDate: string;
  readonly isWorkingToday: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
  readonly canAcceptAppointments?: boolean;
}

export interface CreateBlockInput {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly actorRole: UserRole;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export interface CompleteAppointmentInput {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly actorRole: UserRole;
  readonly appointmentId: string;
  readonly extraProductIds: readonly string[];
  readonly tipCents: number;
  readonly paymentMethod?: PaymentMethod;
  readonly redeemFreeReward: boolean;
}

export interface CompleteAppointmentResult {
  readonly appointment: AppointmentDto;
  readonly loyalty: LoyaltyState;
  readonly lowStockAlerts: readonly CatalogItemDto[];
}

export interface IBarberStore {
  listTenants(): Promise<readonly TenantPublicSummary[]>;
  getTenantDetails(slug: string, date: string): Promise<TenantDetailsDto>;
  getAvailableSlots(params: {
    readonly tenantSlug: string;
    readonly date: string;
    readonly staffId: string;
    readonly serviceId: string;
  }): Promise<AvailableSlotsResponseDto>;
  getLoyaltyByPhone(tenantSlug: string, phone: string): Promise<LoyaltyLookupDto>;
  bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult>;
  authenticateStaff(input: AuthenticateStaffInput): Promise<AuthSessionUser | null>;
  getBarberDashboard(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
  }): Promise<BarberDashboardDto>;
  updateRoster(input: UpdateRosterInput): Promise<BarberRosterDto>;
  createBlock(input: CreateBlockInput): Promise<StaffBlockDto>;
  deleteBlock(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly blockId: string;
  }): Promise<{ readonly deleted: true; readonly id: string }>;
  completeAppointment(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult>;
  updateAppointmentStatus(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  }): Promise<AppointmentDto>;
}
