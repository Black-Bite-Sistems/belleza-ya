import { PaymentMethod } from '@belleza-ya/shared';
import { formatCop, formatPhoneDisplay, formatTimeFromIso } from '../../services/format.js';
import type { BookingReceipt } from '../../types/app.js';
import { LoyaltyCard } from '../shared/LoyaltyCard.js';
import { NequiQrPreview } from '../shared/NequiQrPreview.js';

interface BookingReceiptCardProps {
  readonly receipt: BookingReceipt;
  readonly onBookAnother: () => void;
}

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: 'Efectivo en el local',
  [PaymentMethod.NEQUI_BUSINESS]: 'Nequi con QR del negocio',
  [PaymentMethod.NEQUI_STAFF]: 'Nequi personal del barbero',
  [PaymentMethod.WOMPI]: 'Wompi (pago en línea)',
};

export function BookingReceiptCard({ receipt, onBookAnother }: BookingReceiptCardProps) {
  const { appointment, loyalty, tenantName, nequiQrPhone } = receipt;

  return (
    <div className="space-y-4 rounded-2xl border border-acento bg-panel p-5 sm:p-6" role="status">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-acento px-3 py-1 font-etiqueta text-xs font-bold text-tinta uppercase">
          Cita confirmada
        </span>
        <span className="font-etiqueta text-xs text-suave">Código #{appointment.id}</span>
      </div>

      <h3 className="font-display text-3xl leading-none text-crema uppercase">
        Te esperamos en {tenantName}, {appointment.customerName}.
      </h3>

      <dl className="grid grid-cols-1 gap-2 rounded-xl border border-linea bg-panel-2 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-etiqueta text-[11px] text-suave uppercase">Servicio</dt>
          <dd className="font-semibold text-crema">{appointment.serviceName}</dd>
        </div>
        <div>
          <dt className="font-etiqueta text-[11px] text-suave uppercase">Barbero</dt>
          <dd className="font-semibold text-crema">{appointment.staffName}</dd>
        </div>
        <div>
          <dt className="font-etiqueta text-[11px] text-suave uppercase">Hora</dt>
          <dd className="font-semibold text-acento">{formatTimeFromIso(appointment.startIso)}</dd>
        </div>
        <div>
          <dt className="font-etiqueta text-[11px] text-suave uppercase">Valor estimado</dt>
          <dd className="font-semibold text-crema">{formatCop(appointment.totalCents)}</dd>
        </div>
        <div>
          <dt className="font-etiqueta text-[11px] text-suave uppercase">Pago elegido</dt>
          <dd className="font-semibold text-crema">{PAYMENT_LABEL[appointment.paymentMethod]}</dd>
        </div>
        <div>
          <dt className="font-etiqueta text-[11px] text-suave uppercase">Celular</dt>
          <dd className="font-semibold text-crema">{formatPhoneDisplay(appointment.customerPhone)}</dd>
        </div>
      </dl>

      {appointment.paymentMethod === PaymentMethod.NEQUI_BUSINESS && (
        <NequiQrPreview phone={nequiQrPhone} businessName={tenantName} />
      )}

      <LoyaltyCard loyalty={loyalty} phoneDigits={appointment.customerPhone} />

      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="button"
          onClick={onBookAnother}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-acento px-5 font-display text-xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover"
        >
          Hacer otra reserva
        </button>
        <a
          href="#/barbero"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-linea-fuerte bg-panel-2 px-4 font-etiqueta text-xs text-crema uppercase transition-colors hover:border-crema"
        >
          Ver en Panel Barbero
        </a>
      </div>
    </div>
  );
}
