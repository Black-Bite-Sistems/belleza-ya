import type { LoyaltyState } from '@belleza-ya/shared';

export interface LoyaltyTransition {
  readonly nextState: LoyaltyState;
  readonly deltaStamps: number;
  readonly rewardRedeemed: boolean;
}

/**
 * Computes the next loyalty stamp state on appointment completion.
 * Prevents negative or invalid stamp counts and enforces atomic 5+1 redemption.
 */
export function applyCompletedServiceLoyalty(
  current: LoyaltyState,
  redeemAvailableReward: boolean,
): LoyaltyTransition {
  const threshold = Math.max(1, current.stampsThreshold);
  const clampedCurrent = Math.max(0, current.stampsCount);

  if (redeemAvailableReward) {
    if (!current.hasFreeReward && clampedCurrent < threshold) {
      throw new Error('Cannot redeem reward before reaching stamp threshold');
    }
    return {
      nextState: {
        stampsCount: 0,
        stampsThreshold: threshold,
        hasFreeReward: false,
      },
      deltaStamps: -threshold,
      rewardRedeemed: true,
    };
  }

  const nextStamps = Math.min(threshold, clampedCurrent + 1);
  return {
    nextState: {
      stampsCount: nextStamps,
      stampsThreshold: threshold,
      hasFreeReward: nextStamps >= threshold,
    },
    deltaStamps: nextStamps - clampedCurrent,
    rewardRedeemed: false,
  };
}
