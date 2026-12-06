import type { CatalogItemDto } from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';

interface CheckoutExtrasAndTipProps {
  readonly products: readonly CatalogItemDto[];
  readonly quantities: Readonly<Record<string, number>>;
  readonly tipCents: number;
  readonly onAdjustQty: (item: CatalogItemDto, delta: number) => void;
  readonly onChangeTip: (tipCents: number) => void;
}

const TIP_PRESETS = [0, 3000_00, 5000_00, 10000_00];

export function CheckoutExtrasAndTip({
  products,
  quantities,
  tipCents,
  onAdjustQty,
  onChangeTip,
}: CheckoutExtrasAndTipProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="font-etiqueta text-xs text-suave uppercase">Productos adicionales</p>
        {products.map((p) => {
          const qty = quantities[p.id] ?? 0;
          return (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-linea bg-panel-2 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-crema">{p.name}</p>
                <p className="font-etiqueta text-xs text-suave">
                  {formatCop(p.salePriceCents)} · Stock: {p.stockQuantity}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAdjustQty(p, -1)}
                  aria-label={`Quitar ${p.name}`}
                  className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-linea-fuerte bg-canvas font-bold text-crema"
                >
                  −
                </button>
                <span className="w-6 text-center font-etiqueta text-sm text-crema">{qty}</span>
                <button
                  type="button"
                  disabled={qty >= p.stockQuantity}
                  onClick={() => onAdjustQty(p, 1)}
                  aria-label={`Agregar ${p.name}`}
                  className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-linea-fuerte bg-canvas font-bold text-crema disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <p className="font-etiqueta text-xs text-suave uppercase">Propina</p>
        <div className="grid grid-cols-4 gap-2">
          {TIP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={tipCents === preset}
              onClick={() => onChangeTip(preset)}
              className={`min-h-[44px] cursor-pointer rounded-xl border font-etiqueta text-xs ${
                tipCents === preset ? 'border-acento bg-acento font-bold text-tinta' : 'border-linea bg-panel-2 text-crema'
              }`}
            >
              {preset === 0 ? '$0' : formatCop(preset)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
