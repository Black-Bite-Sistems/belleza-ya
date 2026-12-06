import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppointmentStatus, PaymentMethod, UserRole } from '@belleza-ya/shared';
import { hashPassword, signAuthToken, verifyAuthToken, verifyPassword } from '../src/domain/auth.js';
import { computeDailyCashSummary } from '../src/domain/cash-settlement.js';
import { computeAvailableSlots } from '../src/domain/slots.js';

describe('Domain: computeAvailableSlots', () => {
  const workDate = '2026-12-07';

  it('marks slots unavailable when overlapping blocks, active bookings, or shift boundaries', () => {
    const slots = computeAvailableSlots({
      workDate,
      shiftStart: '09:00',
      shiftEnd: '19:00',
      durationMinutes: 45,
      blocks: [
        {
          startIso: '2026-12-07T12:00:00-05:00',
          endIso: '2026-12-07T13:00:00-05:00',
        },
      ],
      appointments: [
        {
          startIso: '2026-12-07T09:30:00-05:00',
          endIso: '2026-12-07T10:00:00-05:00',
          status: AppointmentStatus.CONFIRMED,
        },
        {
          startIso: '2026-12-07T14:00:00-05:00',
          endIso: '2026-12-07T14:45:00-05:00',
          status: AppointmentStatus.CANCELLED,
        },
      ],
    });

    const byLabel = new Map(slots.map((s) => [s.label, s]));
    assert.equal(slots.length, 20);
    assert.equal(byLabel.get('09:00')?.available, false);
    assert.equal(byLabel.get('09:30')?.available, false);
    assert.equal(byLabel.get('10:00')?.available, true);
    assert.equal(byLabel.get('11:30')?.available, false);
    assert.equal(byLabel.get('12:00')?.available, false);
    assert.equal(byLabel.get('13:00')?.available, true);
    assert.equal(byLabel.get('14:00')?.available, true);
    assert.equal(byLabel.get('18:00')?.available, true);
    assert.equal(byLabel.get('18:30')?.available, false);
    assert.equal(byLabel.get('09:00')?.startIso, '2026-12-07T09:00:00-05:00');
  });

  it('returns empty grid when barber is not working', () => {
    const slots = computeAvailableSlots({
      workDate,
      shiftStart: '09:00',
      shiftEnd: '19:00',
      durationMinutes: 30,
      blocks: [],
      appointments: [],
      isWorking: false,
    });
    assert.deepEqual(slots, []);
  });
});

describe('Domain: computeDailyCashSummary', () => {
  it('separates payment methods and deducts personal Nequi from barber net payout', () => {
    const summary = computeDailyCashSummary(
      '2026-12-07',
      [
        { id: 'b1', fullName: 'Andrés' },
        { id: 'b2', fullName: 'Camilo' },
      ],
      [
        {
          workDate: '2026-12-07',
          staffId: 'b1',
          collectedByStaffId: null,
          paymentMethod: PaymentMethod.CASH,
          totalCents: 50_000_00,
          tipCents: 5_000_00,
          servicesCommissionCents: 12_500_00,
          productsCommissionCents: 2_000_00,
        },
        {
          workDate: '2026-12-07',
          staffId: 'b1',
          collectedByStaffId: 'b1',
          paymentMethod: PaymentMethod.NEQUI_STAFF,
          totalCents: 25_000_00,
          tipCents: 0,
          servicesCommissionCents: 12_500_00,
          productsCommissionCents: 0,
        },
        {
          workDate: '2026-12-07',
          staffId: 'b2',
          collectedByStaffId: null,
          paymentMethod: PaymentMethod.WOMPI,
          totalCents: 35_000_00,
          tipCents: 0,
          servicesCommissionCents: 15_750_00,
          productsCommissionCents: 0,
        },
        {
          workDate: '2026-12-07',
          staffId: 'b2',
          collectedByStaffId: null,
          paymentMethod: PaymentMethod.NEQUI_BUSINESS,
          totalCents: 18_000_00,
          tipCents: 0,
          servicesCommissionCents: 8_100_00,
          productsCommissionCents: 0,
        },
        {
          workDate: '2026-12-08',
          staffId: 'b1',
          collectedByStaffId: null,
          paymentMethod: PaymentMethod.CASH,
          totalCents: 99_000_00,
          tipCents: 0,
          servicesCommissionCents: 49_500_00,
          productsCommissionCents: 0,
        },
      ],
    );

    assert.equal(summary.cashCents, 50_000_00);
    assert.equal(summary.nequiStaffCents, 25_000_00);
    assert.equal(summary.wompiCents, 35_000_00);
    assert.equal(summary.nequiBusinessCents, 18_000_00);
    assert.equal(summary.tipsCents, 5_000_00);
    assert.equal(summary.totalCents, 128_000_00);

    const andres = summary.byBarber.find((b) => b.staffId === 'b1');
    const camilo = summary.byBarber.find((b) => b.staffId === 'b2');
    assert.equal(andres?.collectedPersonalNequiCents, 25_000_00);
    assert.equal(andres?.netPayoutCents, 2_000_00);
    assert.equal(camilo?.netPayoutCents, 23_850_00);
  });
});

describe('Domain: auth password hashing & HMAC JWT', () => {
  it('hashes passwords with scrypt and enforces JWT signature + expiration', () => {
    const hash = hashPassword('clave-segura');
    assert.equal(verifyPassword('clave-segura', hash), true);
    assert.equal(verifyPassword('otra-clave', hash), false);

    const secret = 'test-signing-secret-001';
    const token = signAuthToken(
      {
        userId: 'u1',
        tenantId: 't1',
        tenantSlug: 'barberia-la-esquina',
        role: UserRole.OWNER,
        canAcceptAppointments: true,
      },
      secret,
      3600,
      1000,
    );
    const valid = verifyAuthToken(token, secret, 1500);
    assert.equal(valid?.userId, 'u1');
    assert.equal(verifyAuthToken(token, 'wrong-secret', 1500), null);
    assert.equal(verifyAuthToken(token, secret, 4600), null);
  });
});
