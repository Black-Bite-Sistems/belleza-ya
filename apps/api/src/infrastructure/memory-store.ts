import type { AppointmentDto, AppointmentStatus, AuthSessionUser, BarberRosterDto, StaffBlockDto, TenantPublicSummary, UserRole } from '@belleza-ya/shared';
import {
  authenticateStaffOp,
  completeAppointmentOp,
  createBlockOp,
  deleteBlockOp,
  getBarberDashboardOp,
  updateAppointmentStatusOp,
  updateRosterOp,
} from './memory-barber-ops.js';
import {
  bookAppointmentOp,
  getAvailableSlotsOp,
  getLoyaltyByPhoneOp,
  getTenantDetailsOp,
} from './memory-public-ops.js';
import { createSeededMemoryState, type MemoryState } from './memory-state.js';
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
 * Tenant-isolated in-memory store for development and fast deterministic integration testing.
 */
export class MemoryStore implements IBarberStore {
  private readonly state: MemoryState;

  constructor(defaultLoyaltyThreshold: number = 5) {
    this.state = createSeededMemoryState(defaultLoyaltyThreshold);
  }

  async listTenants(): Promise<readonly TenantPublicSummary[]> {
    return this.state.tenants;
  }

  async getTenantDetails(slug: string, date: string): Promise<TenantDetailsDto> {
    return getTenantDetailsOp(this.state, slug, date);
  }

  async getAvailableSlots(params: {
    readonly tenantSlug: string;
    readonly date: string;
    readonly staffId: string;
    readonly serviceId: string;
  }): Promise<AvailableSlotsResponseDto> {
    return getAvailableSlotsOp(this.state, params);
  }

  async getLoyaltyByPhone(tenantSlug: string, phone: string): Promise<LoyaltyLookupDto> {
    return getLoyaltyByPhoneOp(this.state, tenantSlug, phone);
  }

  async bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult> {
    return bookAppointmentOp(this.state, input);
  }

  async authenticateStaff(input: AuthenticateStaffInput): Promise<AuthSessionUser | null> {
    return authenticateStaffOp(this.state, input);
  }

  async getBarberDashboard(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
  }): Promise<BarberDashboardDto> {
    return getBarberDashboardOp(this.state, params);
  }

  async updateRoster(input: UpdateRosterInput): Promise<BarberRosterDto> {
    return updateRosterOp(this.state, input);
  }

  async createBlock(input: CreateBlockInput): Promise<StaffBlockDto> {
    return createBlockOp(this.state, input);
  }

  async deleteBlock(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly blockId: string;
  }): Promise<{ readonly deleted: true; readonly id: string }> {
    return deleteBlockOp(this.state, params);
  }

  async completeAppointment(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult> {
    return completeAppointmentOp(this.state, input);
  }

  async updateAppointmentStatus(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  }): Promise<AppointmentDto> {
    return updateAppointmentStatusOp(this.state, params);
  }
}
