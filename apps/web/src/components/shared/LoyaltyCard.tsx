import type { LoyaltyState } from '@belleza-ya/shared';

interface LoyaltyCardProps {
  readonly loyalty: LoyaltyState;
  readonly phoneDigits: string;
}

export function LoyaltyCard({ loyalty, phoneDigits }: LoyaltyCardProps) {
  const total = Math.max(1, loyalty.stampsThreshold);
  const filled = Math.min(total, Math.max(0, loyalty.stampsCount));
  const hasPhone = phoneDigits.length === 10;

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        loyalty.hasFreeReward
          ? 'border-acento bg-acento/10'
          : 'border-linea bg-panel-2'
      }`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-etiqueta text-xs tracking-widest text-suave uppercase">
          Fidelidad {total} + 1
        </span>
        <span className="font-etiqueta text-xs font-semibold text-acento">
          {filled}/{total} sellos
        </span>
      </div>

      <div className="mt-3 grid grid-cols-6 gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, idx) => {
          const active = idx < filled;
          return (
            <span
              key={idx}
              className={`flex h-9 items-center justify-center rounded-lg border font-etiqueta text-xs font-bold ${
                active
                  ? 'border-neon-rojo bg-neon-rojo text-crema'
                  : 'border-linea-fuerte bg-canvas/70 text-suave'
              }`}
            >
              {active ? '✓' : idx + 1}
            </span>
          );
        })}
        <span
          className={`flex h-9 items-center justify-center rounded-lg border font-etiqueta text-xs font-bold uppercase ${
            loyalty.hasFreeReward
              ? 'border-acento bg-acento text-tinta'
              : 'border-dashed border-linea-fuerte bg-canvas/50 text-suave'
          }`}
        >
          6°
        </span>
      </div>

      <p className="mt-2.5 text-sm text-suave">
        {!hasPhone && 'Escribe tu celular (10 dígitos) para ver tus sellos acumulados.'}
        {hasPhone && loyalty.hasFreeReward && (
          <strong className="font-semibold text-acento">
            ¡6.º corte gratis desbloqueado! El barbero lo aplica al cerrar tu cita.
          </strong>
        )}
        {hasPhone && !loyalty.hasFreeReward && (
          <>
            Te faltan <strong className="text-crema">{total - filled}</strong>{' '}
            {total - filled === 1 ? 'corte' : 'cortes'} para reclamar el 6.º gratis.
          </>
        )}
      </p>
    </div>
  );
}
