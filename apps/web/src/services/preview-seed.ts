import {
  AppointmentStatus,
  CatalogItemType,
  PaymentMethod,
  PaymentStatus,
  ScheduleBlockReason,
  UserRole,
  type AppointmentDto,
  type BarberRosterDto,
  type CatalogItemDto,
  type LoyaltyState,
  type StaffBlockDto,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import type { DemoCredentialHint } from '../types/app.js';
import { addMinutesIso, getTodayDateKey, toLocalIso } from './format.js';

export interface PreviewStaffRecord extends BarberRosterDto {
  readonly email: string;
  readonly password: string;
}

export interface PreviewState {
  readonly tenants: readonly TenantPublicSummary[];
  readonly catalog: readonly CatalogItemDto[];
  readonly staff: readonly PreviewStaffRecord[];
  readonly rosterOverrides: Readonly<Record<string, Pick<BarberRosterDto, 'isWorkingToday' | 'shiftStart' | 'shiftEnd'>>>;
  readonly appointments: readonly AppointmentDto[];
  readonly extraCommissions: Readonly<Record<string, { readonly productsCommissionCents: number }>>;
  readonly blocks: readonly StaffBlockDto[];
  readonly loyalty: Readonly<Record<string, LoyaltyState>>;
}

export const DEMO_CREDENTIALS: readonly DemoCredentialHint[] = [
  { label: 'Andrés · Dueño que motila', tenantSlug: 'barberia-la-esquina', email: 'andres@laesquina.co', password: 'demo1234' },
  { label: 'Camilo · Ayudante', tenantSlug: 'barberia-la-esquina', email: 'camilo@laesquina.co', password: 'demo1234' },
  { label: 'Mateo · Dueño Studio Corte Real', tenantSlug: 'studio-corte-real', email: 'mateo@cortereal.co', password: 'demo1234' },
];

export function buildInitialPreviewState(): PreviewState {
  const today = getTodayDateKey();
  const slot = (time: string, mins: number) => {
    const startIso = toLocalIso(today, time);
    return { startIso, endIso: addMinutesIso(startIso, mins) };
  };

  const tenants: TenantPublicSummary[] = [
    {
      id: 't-esquina',
      slug: 'barberia-la-esquina',
      businessName: 'Barbería La Esquina',
      loyaltyThreshold: 5,
      openDaysLabel: 'Lunes a sábado',
      hoursLabel: '09:00 – 19:00',
      acceptsWompi: true,
      nequiQrPhone: '300 412 8890',
    },
    {
      id: 't-real',
      slug: 'studio-corte-real',
      businessName: 'Studio Corte Real',
      loyaltyThreshold: 5,
      openDaysLabel: 'Martes a domingo',
      hoursLabel: '10:00 – 20:00',
      acceptsWompi: false,
      nequiQrPhone: '315 780 4410',
    },
  ];

  const catalog: CatalogItemDto[] = [
    { id: 's-esq-1', tenantId: 't-esquina', itemType: CatalogItemType.SERVICE, name: 'Corte clásico', durationMinutes: 30, salePriceCents: 25000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-esq-2', tenantId: 't-esquina', itemType: CatalogItemType.SERVICE, name: 'Corte y barba', durationMinutes: 60, salePriceCents: 38000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-esq-3', tenantId: 't-esquina', itemType: CatalogItemType.SERVICE, name: 'Barba con toalla', durationMinutes: 30, salePriceCents: 18000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-esq-1', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Cera mate 100g', durationMinutes: null, salePriceCents: 18000_00, stockQuantity: 12, lowStockAlert: false },
    { id: 'p-esq-2', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Aceite de barba', durationMinutes: null, salePriceCents: 22000_00, stockQuantity: 7, lowStockAlert: false },
    { id: 'p-esq-3', tenantId: 't-esquina', itemType: CatalogItemType.PRODUCT, name: 'Pomada brillo fuerte', durationMinutes: null, salePriceCents: 20000_00, stockQuantity: 2, lowStockAlert: true },
    { id: 's-real-1', tenantId: 't-real', itemType: CatalogItemType.SERVICE, name: 'Fade de autor', durationMinutes: 30, salePriceCents: 32000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 's-real-2', tenantId: 't-real', itemType: CatalogItemType.SERVICE, name: 'Corte y perfilado', durationMinutes: 60, salePriceCents: 45000_00, stockQuantity: 0, lowStockAlert: false },
    { id: 'p-real-1', tenantId: 't-real', itemType: CatalogItemType.PRODUCT, name: 'Polvo texturizador', durationMinutes: null, salePriceCents: 26000_00, stockQuantity: 3, lowStockAlert: true },
    { id: 'p-real-2', tenantId: 't-real', itemType: CatalogItemType.PRODUCT, name: 'Bálsamo hidratante', durationMinutes: null, salePriceCents: 24000_00, stockQuantity: 9, lowStockAlert: false },
  ];

  const staff: PreviewStaffRecord[] = [
    { id: 'u-andres', tenantId: 't-esquina', fullName: 'Andrés Ramírez', role: UserRole.OWNER, canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00', email: 'andres@laesquina.co', password: 'demo1234' },
    { id: 'u-camilo', tenantId: 't-esquina', fullName: 'Camilo Torres', role: UserRole.STAFF, canAcceptAppointments: true, serviceCommissionBps: 4500, productCommissionBps: 1000, workDate: today, isWorkingToday: true, shiftStart: '09:00', shiftEnd: '19:00', email: 'camilo@laesquina.co', password: 'demo1234' },
    { id: 'u-yeison', tenantId: 't-esquina', fullName: 'Yeison Morales', role: UserRole.STAFF, canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1500, workDate: today, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '19:00', email: 'yeison@laesquina.co', password: 'demo1234' },
    { id: 'u-mateo', tenantId: 't-real', fullName: 'Mateo Mejía', role: UserRole.OWNER, canAcceptAppointments: false, serviceCommissionBps: 5500, productCommissionBps: 1500, workDate: today, isWorkingToday: false, shiftStart: '10:00', shiftEnd: '20:00', email: 'mateo@cortereal.co', password: 'demo1234' },
    { id: 'u-sofia', tenantId: 't-real', fullName: 'Sofía Mendoza', role: UserRole.STAFF, canAcceptAppointments: true, serviceCommissionBps: 5000, productCommissionBps: 1200, workDate: today, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '20:00', email: 'sofia@cortereal.co', password: 'demo1234' },
  ];

  const appointments: AppointmentDto[] = [
    { id: 'a-1', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Kevin Duarte', customerPhone: '3001234567', serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('09:00', 30), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PAID, servicePriceCents: 25000_00, extrasTotalCents: 18000_00, tipCents: 5000_00, totalCents: 48000_00, freeRewardApplied: false },
    { id: 'a-2', tenantId: 't-esquina', staffId: 'u-camilo', staffName: 'Camilo Torres', customerName: 'Santiago Ríos', customerPhone: '3009876543', serviceId: 's-esq-2', serviceName: 'Corte y barba', ...slot('10:00', 60), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_STAFF, paymentStatus: PaymentStatus.PAID, servicePriceCents: 38000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 38000_00, freeRewardApplied: false },
    { id: 'a-3', tenantId: 't-esquina', staffId: 'u-yeison', staffName: 'Yeison Morales', customerName: 'Óscar Gómez', customerPhone: '3115550192', serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('10:30', 30), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.WOMPI, paymentStatus: PaymentStatus.PAID, servicePriceCents: 25000_00, extrasTotalCents: 0, tipCents: 3000_00, totalCents: 28000_00, freeRewardApplied: false },
    { id: 'a-4', tenantId: 't-esquina', staffId: 'u-andres', staffName: 'Andrés Ramírez', customerName: 'Julián Pérez', customerPhone: '3009876543', serviceId: 's-esq-1', serviceName: 'Corte clásico', ...slot('14:00', 30), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 25000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 25000_00, freeRewardApplied: false },
    { id: 'a-5', tenantId: 't-esquina', staffId: 'u-camilo', staffName: 'Camilo Torres', customerName: 'David Muñoz', customerPhone: '3001234567', serviceId: 's-esq-2', serviceName: 'Corte y barba', ...slot('15:00', 60), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 38000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 38000_00, freeRewardApplied: false },
    { id: 'a-6', tenantId: 't-real', staffId: 'u-sofia', staffName: 'Sofía Mendoza', customerName: 'Felipe Castro', customerPhone: '3124449900', serviceId: 's-real-1', serviceName: 'Fade de autor', ...slot('11:00', 30), status: AppointmentStatus.COMPLETED, paymentMethod: PaymentMethod.NEQUI_BUSINESS, paymentStatus: PaymentStatus.PAID, servicePriceCents: 32000_00, extrasTotalCents: 0, tipCents: 4000_00, totalCents: 36000_00, freeRewardApplied: false },
    { id: 'a-7', tenantId: 't-real', staffId: 'u-sofia', staffName: 'Sofía Mendoza', customerName: 'Nicolás Vega', customerPhone: '3009876543', serviceId: 's-real-2', serviceName: 'Corte y perfilado', ...slot('16:00', 60), status: AppointmentStatus.CONFIRMED, paymentMethod: PaymentMethod.CASH, paymentStatus: PaymentStatus.PENDING, servicePriceCents: 45000_00, extrasTotalCents: 0, tipCents: 0, totalCents: 45000_00, freeRewardApplied: false },
  ];

  const blocks: StaffBlockDto[] = [
    { id: 'b-1', tenantId: 't-esquina', staffId: 'u-andres', ...slot('13:00', 60), reason: ScheduleBlockReason.LUNCH, notes: 'Almuerzo' },
  ];

  return {
    tenants,
    catalog,
    staff,
    rosterOverrides: {},
    appointments,
    extraCommissions: { 'a-1': { productsCommissionCents: 1800_00 } },
    blocks,
    loyalty: {
      't-esquina:3001234567': { stampsCount: 4, stampsThreshold: 5, hasFreeReward: false },
      't-esquina:3009876543': { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
      't-esquina:3115550192': { stampsCount: 2, stampsThreshold: 5, hasFreeReward: false },
      't-real:3009876543': { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
    },
  };
}
