import { useState } from 'react';
import { BillingInterval, MembershipPlanCode, type MembershipPlanSummary } from '@belleza-ya/shared';

const PLANS: readonly MembershipPlanSummary[] = [
  {
    code: MembershipPlanCode.BASIC,
    name: 'Plan Básico',
    interval: BillingInterval.MONTHLY,
    priceCop: 49_000,
    maxStaff: 3,
    includesWompiCheckout: true,
    includesDeliveryModule: false,
  },
  {
    code: MembershipPlanCode.PRO,
    name: 'Plan Pro',
    interval: BillingInterval.MONTHLY,
    priceCop: 99_000,
    maxStaff: 15,
    includesWompiCheckout: true,
    includesDeliveryModule: true,
  },
];

function formatCop(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PlansSection() {
  const [interval, setInterval] = useState<BillingInterval>(BillingInterval.MONTHLY);
  const annualFactor = 10;

  return (
    <section id="planes" className="section" aria-labelledby="planes-title">
      <div className="actions">
        <h2 id="planes-title">Membresías SaaS</h2>
        <button
          type="button"
          className="btn"
          aria-pressed={interval === BillingInterval.MONTHLY}
          onClick={() => setInterval(BillingInterval.MONTHLY)}
        >
          Mensual
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={interval === BillingInterval.ANNUAL}
          onClick={() => setInterval(BillingInterval.ANNUAL)}
        >
          Anual
        </button>
      </div>

      <div className="plans-grid">
        {PLANS.map((plan) => {
          const computedPrice =
            interval === BillingInterval.ANNUAL ? plan.priceCop * annualFactor : plan.priceCop;
          return (
            <article key={plan.code} className="card-stock">
              <h3>{plan.name}</h3>
              <p className="hero-lead">{formatCop(computedPrice)}</p>
              <p className="muted">
                Tarifa de referencia (configurable en base de datos por plan).
              </p>
              <p className="muted">
                Hasta {plan.maxStaff} especialistas activos, agenda web y caja diaria.
              </p>
              <p className="muted">
                {plan.includesDeliveryModule
                  ? 'Preparado para módulo de domicilios y catálogo ampliado.'
                  : 'Ideal para barbería o peluquería independiente.'}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
