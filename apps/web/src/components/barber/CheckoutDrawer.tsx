import { useEffect, useState } from 'react';
import {
  PaymentMethod,
  type AppointmentDto,
  type CatalogItemDto,
  type LoyaltyState,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';
import type { CheckoutInput } from '../../types/app.js';
import { CheckoutExtrasAndTip } from './CheckoutExtrasAndTip.js';

interface CheckoutDrawerProps {
  readonly tenant: TenantPublicSummary;
  readonly appointment: AppointmentDto | null;
  readonly products: readonly CatalogItemDto[];
  readonly loyalty: LoyaltyState | null;
  readonly onClose: () => void;
  readonly onConfirm: (input: CheckoutInput) => Promise<void>;
}

export function CheckoutDrawer({ tenant, appointment, products, loyalty, onClose, onConfirm }: CheckoutDrawerProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [tipCents, setTipCents] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [applyFreeReward, setApplyFreeReward] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!appointment) return;
    setQuantities({});
    setTipCents(0);
    setPaymentMethod(appointment.paymentMethod);
    setApplyFreeReward(Boolean(loyalty?.hasFreeReward));
  }, [appointment, loyalty?.hasFreeReward]);

  useEffect(() => {
    if (!appointment) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appointment, onClose]);

  if (!appointment) return null;

  const extrasCents = products.reduce((sum, p) => sum + (quantities[p.id] ?? 0) * p.salePriceCents, 0);
  const grandTotal = (applyFreeReward ? 0 : appointment.servicePriceCents) + extrasCents + tipCents;

  const payMethods: { id: PaymentMethod; label: string }[] = [
    { id: PaymentMethod.CASH, label: 'Efectivo' },
    { id: PaymentMethod.NEQUI_BUSINESS, label: 'Nequi del negocio' },
    { id: PaymentMethod.NEQUI_STAFF, label: 'Nequi personal del barbero' },
    ...(tenant.acceptsWompi ? [{ id: PaymentMethod.WOMPI, label: 'Wompi' }] : []),
  ];

  const adjustQty = (item: CatalogItemDto, delta: number): void => {
    setQuantities((prev) => ({
      ...prev,
      [item.id]: Math.max(0, Math.min(item.stockQuantity, (prev[item.id] ?? 0) + delta)),
    }));
  };

  const handleConfirm = async (): Promise<void> => {
    setSaving(true);
    try {
      await onConfirm({
        tenantId: tenant.id,
        appointmentId: appointment.id,
        extraProducts: Object.entries(quantities)
          .filter(([, qty]) => qty > 0)
          .map(([catalogItemId, quantity]) => ({ catalogItemId, quantity })),
        tipCents,
        paymentMethod,
        applyFreeReward,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-canvas/85 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl border border-linea-fuerte bg-panel p-5 sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-linea pb-3">
          <div>
            <span className="font-etiqueta text-xs text-acento uppercase">Cobrar y cerrar</span>
            <h3 id="checkout-title" className="font-display text-3xl text-crema uppercase">
              {appointment.customerName} · {appointment.serviceName}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="min-h-[44px] cursor-pointer rounded-xl border border-linea-fuerte px-3 font-etiqueta text-xs text-suave uppercase hover:text-crema">
            Cerrar
          </button>
        </div>

        {loyalty?.hasFreeReward && (
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-acento bg-acento/15 p-3.5">
            <span className="text-sm font-semibold text-crema">Cliente con 5/5 sellos · Aplicar 6.º corte gratis</span>
            <input type="checkbox" checked={applyFreeReward} onChange={(e) => setApplyFreeReward(e.target.checked)} className="h-5 w-5 accent-acento" />
          </label>
        )}

        <CheckoutExtrasAndTip
          products={products}
          quantities={quantities}
          tipCents={tipCents}
          onAdjustQty={adjustQty}
          onChangeTip={setTipCents}
        />

        <div className="space-y-2">
          <p className="font-etiqueta text-xs text-suave uppercase">Medio de pago final</p>
          <div className="grid grid-cols-2 gap-2">
            {payMethods.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={paymentMethod === m.id}
                onClick={() => setPaymentMethod(m.id)}
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                  paymentMethod === m.id ? 'border-neon-azul bg-neon-azul/20 text-crema' : 'border-linea bg-panel-2 text-suave'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-linea pt-3">
          <span className="font-etiqueta text-xs text-suave uppercase">Total a cobrar</span>
          <strong className="font-display text-3xl text-acento">{formatCop(grandTotal)}</strong>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleConfirm()}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento font-display text-2xl text-tinta uppercase transition-colors hover:bg-acento-hover disabled:opacity-60"
        >
          {saving ? 'Cerrando caja...' : 'Confirmar cobro y cerrar'}
        </button>
      </div>
    </div>
  );
}
