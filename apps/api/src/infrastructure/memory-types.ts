import type {
  AppointmentStatus,
  CatalogItemType,
  InventoryMovementType,
  PaymentMethod,
  PaymentStatus,
  StaffBlockDto,
  TenantPublicSummary,
  UserRole,
} from '@belleza-ya/shared';
import type { CompletedInvoiceSummary } from '../domain/cash-settlement.js';
import type { BookAppointmentResult } from './store-port.js';

export interface StaffRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly role: UserRole;
  canAcceptAppointments: boolean;
  readonly serviceCommissionBps: number;
  readonly productCommissionBps: number;
  readonly defaultIsWorking: boolean;
  readonly defaultShiftStart: string;
  readonly defaultShiftEnd: string;
  readonly isActive: boolean;
}

export interface CatalogRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly itemType: CatalogItemType;
  readonly name: string;
  readonly durationMinutes: number | null;
  readonly costPriceCents: number;
  readonly salePriceCents: number;
  stockQuantity: number;
}

export interface CustomerRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly phone: string;
  stampsCount: number;
  hasFreeReward: boolean;
}

export interface RosterOverride {
  readonly isWorkingToday: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
}

export interface AppointmentRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly serviceId: string;
  readonly startIso: string;
  readonly endIso: string;
  status: AppointmentStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  servicePriceCents: number;
  extrasTotalCents: number;
  tipCents: number;
  totalCents: number;
  freeRewardApplied: boolean;
}

export interface InventoryMovementRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly catalogItemId: string;
  readonly movementType: InventoryMovementType;
  readonly quantityDelta: number;
  readonly reason: string;
  readonly createdBy: string;
}

export interface ConsentLogRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly customerId: string;
  readonly policyVersion: string;
  readonly acceptedIp: string;
  readonly acceptedAtIso: string;
}

export interface MemoryState {
  readonly tenants: readonly TenantPublicSummary[];
  readonly staff: StaffRecord[];
  readonly catalog: CatalogRecord[];
  readonly rosters: Map<string, RosterOverride>;
  readonly blocks: StaffBlockDto[];
  readonly customers: Map<string, CustomerRecord>;
  readonly appointments: AppointmentRecord[];
  readonly invoices: CompletedInvoiceSummary[];
  readonly inventoryMovements: InventoryMovementRecord[];
  readonly loyaltyLogCount: { count: number };
  readonly consentLogs: ConsentLogRecord[];
  readonly idempotencyKeys: Map<string, BookAppointmentResult>;
}
