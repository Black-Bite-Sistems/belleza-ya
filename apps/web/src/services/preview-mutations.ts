import {
  AppointmentStatus,
  PaymentStatus,
  type AppointmentDto,
  type LoyaltyState,
} from '@belleza-ya/shared';
import type { BookingInput, BookingReceipt, CheckoutInput } from '../types/app.js';
import { normalizePhone } from './format.js';
import type { PreviewState } from './preview-seed.js';

export function applyBookingMutation(
  state: PreviewState,
  input: BookingInput,
): { readonly nextState: PreviewState; readonly receipt: BookingReceipt } {
  if (input._hp_website.trim().length > 0) throw new Error('Solicitud inválida.');
  const tenant = state.tenants.find((t) => t.slug === input.tenantSlug);
  if (!tenant) throw new Error('Barbería no encontrada.');

  const service = state.catalog.find((c) => c.id === input.serviceId && c.tenantId === tenant.id);
  const staff = state.staff.find((s) => s.id === input.staffId && s.tenantId === tenant.id);
  if (!service || !staff) throw new Error('Servicio o barbero inválido.');

  const startMs = new Date(input.startIso).getTime();
  const endMs = new Date(input.endIso).getTime();
  const conflict = state.appointments.some(
    (a) =>
      a.tenantId === tenant.id &&
      a.staffId === staff.id &&
      (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED) &&
      startMs < new Date(a.endIso).getTime() &&
      new Date(a.startIso).getTime() < endMs,
  );
  if (conflict) throw new Error('Ese horario se acaba de ocupar. Elige otra hora.');

  const phone = normalizePhone(input.customerPhone);
  const appt: AppointmentDto = {
    id: `a-${Date.now().toString(36)}`,
    tenantId: tenant.id,
    staffId: staff.id,
    staffName: staff.fullName,
    customerName: input.customerName.trim(),
    customerPhone: phone,
    serviceId: service.id,
    serviceName: service.name,
    startIso: input.startIso,
    endIso: input.endIso,
    status: AppointmentStatus.CONFIRMED,
    paymentMethod: input.paymentMethod,
    paymentStatus: PaymentStatus.PENDING,
    servicePriceCents: service.salePriceCents,
    extrasTotalCents: 0,
    tipCents: 0,
    totalCents: service.salePriceCents,
    freeRewardApplied: false,
  };

  const loyalty: LoyaltyState = state.loyalty[`${tenant.id}:${phone}`] ?? {
    stampsCount: 0,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: false,
  };

  return {
    nextState: { ...state, appointments: [...state.appointments, appt] },
    receipt: { appointment: appt, loyalty, tenantName: tenant.businessName, nequiQrPhone: tenant.nequiQrPhone },
  };
}

export function applyCheckoutMutation(
  state: PreviewState,
  input: CheckoutInput,
): { readonly nextState: PreviewState; readonly appointment: AppointmentDto } {
  const appt = state.appointments.find((a) => a.id === input.appointmentId && a.tenantId === input.tenantId);
  if (!appt) throw new Error('Cita no encontrada.');

  const staff = state.staff.find((s) => s.id === appt.staffId);
  const tenant = state.tenants.find((t) => t.id === input.tenantId);
  let extrasCents = 0;

  const nextCatalog = state.catalog.map((item) => {
    const line = input.extraProducts.find((p) => p.catalogItemId === item.id);
    if (!line || line.quantity <= 0) return item;
    const qty = Math.min(line.quantity, item.stockQuantity);
    extrasCents += item.salePriceCents * qty;
    const nextStock = Math.max(0, item.stockQuantity - qty);
    return { ...item, stockQuantity: nextStock, lowStockAlert: nextStock <= 3 };
  });

  const serviceCharge = input.applyFreeReward ? 0 : appt.servicePriceCents;
  const updated: AppointmentDto = {
    ...appt,
    status: AppointmentStatus.COMPLETED,
    paymentMethod: input.paymentMethod,
    paymentStatus: PaymentStatus.PAID,
    extrasTotalCents: extrasCents,
    tipCents: input.tipCents,
    totalCents: serviceCharge + extrasCents + input.tipCents,
    freeRewardApplied: input.applyFreeReward,
  };

  const prodComm = Math.round((extrasCents * (staff?.productCommissionBps ?? 1000)) / 10_000);
  const lKey = `${input.tenantId}:${appt.customerPhone}`;
  const threshold = tenant?.loyaltyThreshold ?? 5;
  const prevL = state.loyalty[lKey] ?? { stampsCount: 0, stampsThreshold: threshold, hasFreeReward: false };
  const nextCount = Math.min(prevL.stampsThreshold, prevL.stampsCount + 1);
  const nextL: LoyaltyState = input.applyFreeReward
    ? { stampsCount: 0, stampsThreshold: prevL.stampsThreshold, hasFreeReward: false }
    : { stampsCount: nextCount, stampsThreshold: prevL.stampsThreshold, hasFreeReward: nextCount >= prevL.stampsThreshold };

  return {
    nextState: {
      ...state,
      catalog: nextCatalog,
      appointments: state.appointments.map((a) => (a.id === appt.id ? updated : a)),
      extraCommissions: { ...state.extraCommissions, [appt.id]: { productsCommissionCents: prodComm } },
      loyalty: { ...state.loyalty, [lKey]: nextL },
    },
    appointment: updated,
  };
}
