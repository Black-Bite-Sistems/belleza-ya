import { useEffect, useState, type FormEvent } from 'react';
import { PaymentMethod, type LoyaltyState, type TenantPublicSummary, type TimeSlotDto } from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import { formatCop, normalizePhone } from '../../services/format.js';
import type { BookingReceipt } from '../../types/app.js';
import { LoyaltyCard } from '../shared/LoyaltyCard.js';
import { PaymentMethodPicker } from './PaymentMethodPicker.js';

interface BookingFormProps {
  readonly tenant: TenantPublicSummary;
  readonly serviceId: string;
  readonly serviceName: string;
  readonly servicePriceCents: number;
  readonly staffId: string;
  readonly selectedSlot: TimeSlotDto | null;
  readonly onSuccess: (receipt: BookingReceipt) => void;
}

export function BookingForm({
  tenant,
  serviceId,
  serviceName,
  servicePriceCents,
  staffId,
  selectedSlot,
  onSuccess,
}: BookingFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loyalty, setLoyalty] = useState<LoyaltyState>({
    stampsCount: 0,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: false,
  });

  const phoneDigits = normalizePhone(phone);

  useEffect(() => {
    if (!tenant.acceptsWompi && paymentMethod === PaymentMethod.WOMPI) {
      setPaymentMethod(PaymentMethod.CASH);
    }
  }, [tenant.acceptsWompi, paymentMethod]);

  useEffect(() => {
    let active = true;
    if (phoneDigits.length !== 10) {
      setLoyalty({ stampsCount: 0, stampsThreshold: tenant.loyaltyThreshold, hasFreeReward: false });
      return;
    }
    apiClient.getLoyalty(tenant.id, phoneDigits, tenant.slug).then((res) => {
      if (active) setLoyalty(res);
    }).catch(() => { /* fallback safe */ });
    return () => { active = false; };
  }, [tenant.id, tenant.slug, tenant.loyaltyThreshold, phoneDigits]);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setError(null);
    if (!selectedSlot || !serviceId || !staffId) return setError('Elige servicio, barbero y una hora libre antes de confirmar.');
    if (name.trim().length < 2) return setError('Escribe tu nombre para la agenda.');
    if (phoneDigits.length !== 10) return setError('Escribe un celular colombiano de 10 dígitos (ej. 3001234567).');
    if (!consent) return setError('Acepta la autorización de datos personales (Ley 1581 de 2012) para continuar.');

    setSubmitting(true);
    try {
      const receipt = await apiClient.createBooking({
        tenantSlug: tenant.slug,
        serviceId,
        staffId,
        startIso: selectedSlot.startIso,
        endIso: selectedSlot.endIso,
        customerName: name.trim(),
        customerPhone: phoneDigits,
        paymentMethod,
        consentAccepted: consent,
        _hp_website: honeypot,
      });
      onSuccess(receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu cita.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-6" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <h2 className="font-etiqueta text-xs tracking-widest text-suave uppercase">5. Tus datos y pago</h2>
          <p className="text-sm text-crema">
            {serviceName || 'Elige servicio'} {selectedSlot ? `· ${selectedSlot.label}` : '· Sin hora elegida'}
          </p>
        </div>
        <span className="font-display text-2xl text-acento">{formatCop(servicePriceCents)}</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Tu nombre</span>
          <input
            type="text"
            autoComplete="name"
            placeholder="Ej. Kevin Duarte"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas/70 px-3.5 text-base text-crema placeholder:text-suave/50"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="font-etiqueta text-xs text-suave uppercase">Celular (sin crear cuenta)</span>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="300 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas/70 px-3.5 text-base text-crema placeholder:text-suave/50"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-suave">
        <span>Prueba tarjetas:</span>
        <button type="button" onClick={() => setPhone('3001234567')} className="min-h-[44px] cursor-pointer rounded-lg border border-linea px-2.5 font-etiqueta text-crema hover:border-acento">
          3001234567 (4/5)
        </button>
        <button type="button" onClick={() => setPhone('3009876543')} className="min-h-[44px] cursor-pointer rounded-lg border border-linea px-2.5 font-etiqueta text-acento hover:border-acento">
          3009876543 (5/5 Gratis)
        </button>
      </div>

      <LoyaltyCard loyalty={loyalty} phoneDigits={phoneDigits} />

      <PaymentMethodPicker
        acceptsWompi={tenant.acceptsWompi}
        nequiQrPhone={tenant.nequiQrPhone}
        businessName={tenant.businessName}
        value={paymentMethod}
        onChange={setPaymentMethod}
      />

      <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-suave">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-acento" />
        <span>Autorizo el tratamiento de mis datos personales para agendar mi cita y gestionar mi tarjeta de fidelidad (Ley 1581 de 2012).</span>
      </label>

      <div className="trampa" aria-hidden="true">
        <label htmlFor="booking-hp">Sitio web</label>
        <input id="booking-hp" name="_hp_website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      {error && (
        <p className="rounded-xl border border-neon-rojo bg-neon-rojo/15 p-3 text-sm text-crema" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-6 font-display text-2xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Confirmando turno...' : 'Confirmar cita sin crear cuenta'}
      </button>
    </form>
  );
}
