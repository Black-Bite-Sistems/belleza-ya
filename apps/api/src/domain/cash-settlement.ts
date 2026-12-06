import {
  PaymentMethod,
  type BarberCommissionLedgerDto,
  type DailyCashSummaryDto,
} from '@belleza-ya/shared';

export interface CashSettlementBarber {
  readonly id: string;
  readonly fullName: string;
}

export interface CompletedInvoiceSummary {
  readonly workDate: string;
  readonly staffId: string;
  readonly collectedByStaffId: string | null;
  readonly paymentMethod: PaymentMethod;
  readonly totalCents: number;
  readonly tipCents: number;
  readonly servicesCommissionCents: number;
  readonly productsCommissionCents: number;
}

interface MutableLedger {
  readonly staffId: string;
  readonly staffName: string;
  completedCount: number;
  servicesCommissionCents: number;
  productsCommissionCents: number;
  collectedPersonalNequiCents: number;
}

/**
 * Aggregates daily cash buckets by payment method and computes per-barber net payout.
 * Personal Nequi collected directly by a barber is deducted from their shop payout.
 */
export function computeDailyCashSummary(
  date: string,
  barbers: readonly CashSettlementBarber[],
  completedInvoices: readonly CompletedInvoiceSummary[],
): DailyCashSummaryDto {
  let cashCents = 0;
  let wompiCents = 0;
  let nequiBusinessCents = 0;
  let nequiStaffCents = 0;
  let tipsCents = 0;
  let totalCents = 0;

  const ledgers = new Map<string, MutableLedger>();
  for (const barber of barbers) {
    ledgers.set(barber.id, {
      staffId: barber.id,
      staffName: barber.fullName,
      completedCount: 0,
      servicesCommissionCents: 0,
      productsCommissionCents: 0,
      collectedPersonalNequiCents: 0,
    });
  }

  for (const inv of completedInvoices) {
    if (inv.workDate !== date) continue;

    tipsCents += inv.tipCents;
    totalCents += inv.totalCents;

    if (inv.paymentMethod === PaymentMethod.CASH) cashCents += inv.totalCents;
    else if (inv.paymentMethod === PaymentMethod.WOMPI) wompiCents += inv.totalCents;
    else if (inv.paymentMethod === PaymentMethod.NEQUI_BUSINESS) nequiBusinessCents += inv.totalCents;
    else if (inv.paymentMethod === PaymentMethod.NEQUI_STAFF) nequiStaffCents += inv.totalCents;

    const barberLedger = ledgers.get(inv.staffId);
    if (barberLedger) {
      barberLedger.completedCount += 1;
      barberLedger.servicesCommissionCents += inv.servicesCommissionCents;
      barberLedger.productsCommissionCents += inv.productsCommissionCents;
    }

    if (inv.paymentMethod === PaymentMethod.NEQUI_STAFF) {
      const collectorId = inv.collectedByStaffId ?? inv.staffId;
      const collectorLedger = ledgers.get(collectorId);
      if (collectorLedger) {
        collectorLedger.collectedPersonalNequiCents += inv.totalCents;
      }
    }
  }

  const byBarber: BarberCommissionLedgerDto[] = Array.from(ledgers.values()).map((entry) => ({
    staffId: entry.staffId,
    staffName: entry.staffName,
    completedCount: entry.completedCount,
    servicesCommissionCents: entry.servicesCommissionCents,
    productsCommissionCents: entry.productsCommissionCents,
    collectedPersonalNequiCents: entry.collectedPersonalNequiCents,
    netPayoutCents:
      entry.servicesCommissionCents +
      entry.productsCommissionCents -
      entry.collectedPersonalNequiCents,
  }));

  return {
    date,
    cashCents,
    wompiCents,
    nequiBusinessCents,
    nequiStaffCents,
    tipsCents,
    totalCents,
    byBarber,
  };
}
