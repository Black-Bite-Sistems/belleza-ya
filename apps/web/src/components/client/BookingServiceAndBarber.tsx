import { UserRole, type BarberRosterDto, type CatalogItemDto } from '@belleza-ya/shared';
import { formatCop, type DayOption } from '../../services/format.js';

interface BookingServiceAndBarberProps {
  readonly days: readonly DayOption[];
  readonly selectedDate: string;
  readonly onSelectDate: (dateKey: string) => void;
  readonly services: readonly CatalogItemDto[];
  readonly selectedServiceId: string;
  readonly onSelectService: (serviceId: string) => void;
  readonly roster: readonly BarberRosterDto[];
  readonly selectedBarberId: string;
  readonly onSelectBarber: (barberId: string) => void;
}

export function BookingServiceAndBarber({
  days,
  selectedDate,
  onSelectDate,
  services,
  selectedServiceId,
  onSelectService,
  roster,
  selectedBarberId,
  onSelectBarber,
}: BookingServiceAndBarberProps) {
  const activeBarbers = roster.filter((b) => b.canAcceptAppointments && b.isWorkingToday);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-etiqueta text-xs tracking-widest text-suave uppercase">
          1. Elige el día
        </h2>
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
          {days.map((day) => {
            const active = day.dateKey === selectedDate;
            return (
              <button
                key={day.dateKey}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDate(day.dateKey)}
                className={`flex min-h-[44px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-3.5 py-2 text-center transition-colors ${
                  active
                    ? 'border-acento bg-acento text-tinta'
                    : 'border-linea bg-panel-2 text-crema hover:border-linea-fuerte'
                }`}
              >
                <span className="text-sm font-semibold leading-tight">{day.shortLabel}</span>
                <span className={`font-etiqueta text-[11px] ${active ? 'text-tinta/80' : 'text-suave'}`}>
                  {day.fullLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-etiqueta text-xs tracking-widest text-suave uppercase">
          2. Qué te vas a hacer
        </h2>
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {services.map((svc) => {
            const active = svc.id === selectedServiceId;
            return (
              <button
                key={svc.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectService(svc.id)}
                className={`flex min-h-[44px] cursor-pointer flex-col justify-between gap-1.5 rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-neon-rojo bg-neon-rojo/15 text-crema'
                    : 'border-linea bg-panel-2 text-crema hover:border-linea-fuerte'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold">{svc.name}</span>
                  <span className="font-etiqueta text-sm font-bold text-acento">
                    {formatCop(svc.salePriceCents)}
                  </span>
                </div>
                <span className="font-etiqueta text-xs text-suave">
                  {svc.durationMinutes ?? 30} min
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-etiqueta text-xs tracking-widest text-suave uppercase">
          3. Quién te atiende hoy
        </h2>
        {activeBarbers.length === 0 ? (
          <p className="mt-2.5 rounded-xl border border-dashed border-linea-fuerte bg-panel-2 p-4 text-sm text-suave">
            Ningún barbero está activo en turno para esta fecha. Prueba otro día o activa el turno desde el Panel Barbero.
          </p>
        ) : (
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {activeBarbers.map((barber) => {
              const active = barber.id === selectedBarberId;
              const isOwner = barber.role === UserRole.OWNER;
              return (
                <button
                  key={barber.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectBarber(barber.id)}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-neon-azul bg-neon-azul/15 text-crema'
                      : 'border-linea bg-panel-2 text-crema hover:border-linea-fuerte'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-panel font-display text-xl text-acento">
                    {barber.fullName.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{barber.fullName}</p>
                    <p className="font-etiqueta text-[11px] text-suave">
                      {isOwner ? 'Dueño · Barbero' : 'Barbero'} · {barber.shiftStart}–{barber.shiftEnd}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
