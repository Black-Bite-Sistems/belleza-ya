import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateCommissionSnapshot } from '../src/domain/commission.js';
import { applyCompletedServiceLoyalty } from '../src/domain/loyalty.js';

describe('Loyalty 5+1 stamp engine', () => {
  it('accumulates stamps and unlocks free reward at the 5th completed service', () => {
    const fourth = applyCompletedServiceLoyalty(
      { stampsCount: 4, stampsThreshold: 5, hasFreeReward: false },
      false,
    );
    assert.equal(fourth.nextState.stampsCount, 5);
    assert.equal(fourth.nextState.hasFreeReward, true);
    assert.equal(fourth.deltaStamps, 1);
    assert.equal(fourth.rewardRedeemed, false);
  });

  it('resets stamps to zero when the 6th service redeems the free reward', () => {
    const redeemed = applyCompletedServiceLoyalty(
      { stampsCount: 5, stampsThreshold: 5, hasFreeReward: true },
      true,
    );
    assert.equal(redeemed.nextState.stampsCount, 0);
    assert.equal(redeemed.nextState.hasFreeReward, false);
    assert.equal(redeemed.deltaStamps, -5);
    assert.equal(redeemed.rewardRedeemed, true);
  });

  it('rejects reward redemption before reaching threshold', () => {
    assert.throws(
      () =>
        applyCompletedServiceLoyalty(
          { stampsCount: 3, stampsThreshold: 5, hasFreeReward: false },
          true,
        ),
      /threshold/i,
    );
  });
});

describe('Commission snapshot engine', () => {
  it('computes exact cent splits using basis points', () => {
    const snap = calculateCommissionSnapshot(20000_00, 0, 5000);
    assert.equal(snap.staffCommissionCents, 10000_00);
    assert.equal(snap.tenantNetCents, 10000_00);
  });
});
