import { PaymentMethod } from '@belleza-ya/shared';
import { NequiQrPreview } from '../shared/NequiQrPreview.js';

interface PaymentMethodPickerProps {
  readonly acceptsWompi: boolean;
  readonly nequiQrPhone: string | null;
  readonly businessName: string;
  readonly value: PaymentMethod;
  readonly onChange: (method: PaymentMethod) => void;
}

export function PaymentMethodPicker({
  acceptsWompi,
  nequiQrPhone,
  businessName,
  value,
  onChange,
}: PaymentMethodPickerProps) {
  const options: { method: PaymentMethod; title: string; hint: string }[] = [
    { method: PaymentMethod.CASH, title: 'Efectivo en el local', hint: 'Pagas al terminar el corte.' },
    { method: PaymentMethod.NEQUI_BUSINESS, title: 'Nequi con QR', hint: 'Escanea el Nequi del negocio.' },
    ...(acceptsWompi
      ? [{ method: PaymentMethod.WOMPI, title: 'Wompi', hint: 'Pago en línea directo al comercio.' }]
      : []),
  ];

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <span className="font-etiqueta text-xs text-suave uppercase">Cómo quieres pagar</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {options.map((opt) => {
            const active = value === opt.method;
            return (
              <button
                key={opt.method}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(opt.method)}
                className={`min-h-[44px] cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                  active ? 'border-acento bg-acento/15 text-crema' : 'border-linea bg-panel-2 text-suave hover:border-linea-fuerte'
                }`}
              >
                <p className="text-sm font-semibold text-crema">{opt.title}</p>
                <p className="text-xs text-suave">{opt.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      {value === PaymentMethod.NEQUI_BUSINESS && (
        <NequiQrPreview phone={nequiQrPhone} businessName={businessName} />
      )}
      {value === PaymentMethod.WOMPI && (
        <p className="rounded-xl border border-neon-azul/40 bg-neon-azul/10 p-3 text-xs text-crema">
          Wompi redirige al checkout oficial del comercio y confirma el abono vía webhook firmado. En modo muestra simula el pago pendiente.
        </p>
      )}
    </div>
  );
}
