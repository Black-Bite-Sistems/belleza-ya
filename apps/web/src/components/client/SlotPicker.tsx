import type { TimeSlotDto } from '@belleza-ya/shared';

interface SlotPickerProps {
  readonly slots: readonly TimeSlotDto[];
  readonly selectedStartIso: string;
  readonly onSelectSlot: (slot: TimeSlotDto) => void;
  readonly loading: boolean;
}

export function SlotPicker({ slots, selectedStartIso, onSelectSlot, loading }: SlotPickerProps) {
  const freeCount = slots.filter((s) => s.available).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-etiqueta text-xs tracking-widest text-suave uppercase">
          4. Elige tu hora libre
        </h2>
        <span className="font-etiqueta text-xs text-suave">
          {freeCount} {freeCount === 1 ? 'turno libre' : 'turnos libres'}
        </span>
      </div>

      {loading ? (
        <p className="mt-2.5 rounded-xl border border-linea bg-panel-2 p-4 text-sm text-suave">
          Calculando horarios libres sin cruces...
        </p>
      ) : slots.length === 0 ? (
        <p className="mt-2.5 rounded-xl border border-dashed border-linea-fuerte bg-panel-2 p-4 text-sm text-suave">
          Selecciona un servicio y un barbero activo para ver las horas disponibles.
        </p>
      ) : (
        <>
          <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {slots.map((slot) => {
              const selected = slot.startIso === selectedStartIso && slot.available;
              return (
                <button
                  key={slot.startIso}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={selected}
                  aria-label={slot.available ? `Reservar a las ${slot.label}` : `${slot.label} ocupado`}
                  onClick={() => onSelectSlot(slot)}
                  className={`min-h-[44px] rounded-xl border px-2 py-2 font-etiqueta text-xs transition-colors ${
                    !slot.available
                      ? 'cursor-not-allowed border-linea/50 bg-canvas/40 text-suave/40 line-through'
                      : selected
                        ? 'cursor-pointer border-acento bg-acento font-bold text-tinta'
                        : 'cursor-pointer border-linea-fuerte bg-panel-2 text-crema hover:border-acento'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
          {freeCount === 0 && (
            <p className="mt-2.5 text-xs text-acento">
              No quedan horas disponibles para este barbero hoy. Prueba con otro barbero o elige mañana arriba.
            </p>
          )}
        </>
      )}
    </div>
  );
}
