import type { CommissionSnapshot } from '@belleza-ya/shared';

/**
 * Calculates deterministic integer-cent commission snapshots at checkout time.
 * Uses basis points (bps: 5000 = 50.00%) to avoid floating-point rounding drift.
 */
export function calculateCommissionSnapshot(
  grossAmountCents: number,
  costPriceCents: number,
  commissionBps: number,
): CommissionSnapshot {
  if (grossAmountCents < 0 || costPriceCents < 0) {
    throw new Error('Monetary amounts must be non-negative');
  }
  if (commissionBps < 0 || commissionBps > 10_000) {
    throw new Error('Commission basis points must stay between 0 and 10000');
  }

  const staffCommissionCents = Math.round((grossAmountCents * commissionBps) / 10_000);
  const tenantNetCents = grossAmountCents - staffCommissionCents;

  return {
    grossAmountCents,
    costPriceCents,
    commissionBps,
    staffCommissionCents,
    tenantNetCents,
  };
}
