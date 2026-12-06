import { Pool } from 'pg';
import type { AppointmentDto, AppointmentStatus, AuthSessionUser, BarberRosterDto, StaffBlockDto, TenantPublicSummary, UserRole } from '@belleza-ya/shared';
import {
  pgAuthenticateStaff,
  pgCreateBlock,
  pgDeleteBlock,
  pgGetBarberDashboard,
  pgUpdateRoster,
} from './postgres-barber.js';
import { pgBookAppointment } from './postgres-booking.js';
import { pgCompleteAppointment, pgUpdateAppointmentStatus } from './postgres-checkout.js';
import {
  pgGetAvailableSlots,
  pgGetLoyaltyByPhone,
  pgGetTenantDetails,
  pgListTenants,
} from './postgres-public.js';
import type {
  AuthenticateStaffInput,
  AvailableSlotsResponseDto,
  BarberDashboardDto,
  BookAppointmentInput,
  BookAppointmentResult,
  CompleteAppointmentInput,
  CompleteAppointmentResult,
  CreateBlockInput,
  IBarberStore,
  LoyaltyLookupDto,
  TenantDetailsDto,
  UpdateRosterInput,
} from './store-port.js';

/**
 * PostgreSQL 16 adapter enforcing tenant isolation via transaction-local RLS context.
 */
export class PostgresStore implements IBarberStore {
  private readonly pool: Pool;

  constructor(databaseUrl: string) {
    this.pool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  listTenants(): Promise<readonly TenantPublicSummary[]> {
    return pgListTenants(this.pool);
  }

  getTenantDetails(slug: string, date: string): Promise<TenantDetailsDto> {
    return pgGetTenantDetails(this.pool, slug, date);
  }

  getAvailableSlots(params: {
    readonly tenantSlug: string;
    readonly date: string;
    readonly staffId: string;
    readonly serviceId: string;
  }): Promise<AvailableSlotsResponseDto> {
    return pgGetAvailableSlots(this.pool, params);
  }

  getLoyaltyByPhone(tenantSlug: string, phone: string): Promise<LoyaltyLookupDto> {
    return pgGetLoyaltyByPhone(this.pool, tenantSlug, phone);
  }

  bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult> {
    return pgBookAppointment(this.pool, input);
  }

  authenticateStaff(input: AuthenticateStaffInput): Promise<AuthSessionUser | null> {
    return pgAuthenticateStaff(this.pool, input);
  }

  getBarberDashboard(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
  }): Promise<BarberDashboardDto> {
    return pgGetBarberDashboard(this.pool, params);
  }

  updateRoster(input: UpdateRosterInput): Promise<BarberRosterDto> {
    return pgUpdateRoster(this.pool, input);
  }

  createBlock(input: CreateBlockInput): Promise<StaffBlockDto> {
    return pgCreateBlock(this.pool, input);
  }

  deleteBlock(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly blockId: string;
  }): Promise<{ readonly deleted: true; readonly id: string }> {
    return pgDeleteBlock(this.pool, params);
  }

  completeAppointment(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult> {
    return pgCompleteAppointment(this.pool, input);
  }

  updateAppointmentStatus(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  }): Promise<AppointmentDto> {
    return pgUpdateAppointmentStatus(this.pool, params);
  }
}
