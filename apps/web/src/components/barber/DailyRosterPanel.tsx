import { UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import type { RosterUpdateInput } from '../../types/app.js';

interface DailyRosterPanelProps {
  readonly tenantId: string;
  readonly roster: readonly BarberRosterDto[];
  readonly onUpdateRoster: (input: RosterUpdateInput) => Promise<void>;
}

export function DailyRosterPanel({ tenantId, roster, onUpdateRoster }: DailyRosterPanelProps) {
  const handleToggle = (member: BarberRosterDto): void => {
    const nextWorking = !member.isWorkingToday;
    void onUpdateRoster({
      tenantId,
      staffId: member.id,
      workDate: member.workDate,
      isWorkingToday: nextWorking,
      canAcceptAppointments: member.role === UserRole.OWNER ? nextWorking : member.canAcceptAppointments,
      shiftStart: member.shiftStart,
      shiftEnd: member.shiftEnd,
    });
  };

  const handleShiftChange = (
    member: BarberRosterDto,
    field: 'shiftStart' | 'shiftEnd',
    value: string,
  ): void => {
    const shiftStart = field === 'shiftStart' ? value : member.shiftStart;
    const shiftEnd = field === 'shiftEnd' ? value : member.shiftEnd;
    if (!shiftStart || !shiftEnd || shiftEnd <= shiftStart) return;

    void onUpdateRoster({
      tenantId,
      staffId: member.id,
      workDate: member.workDate,
      isWorkingToday: member.isWorkingToday,
      canAcceptAppointments: member.canAcceptAppointments,
      shiftStart,
      shiftEnd,
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Turno de hoy">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <span className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">
            Solo dueño · Roster de hoy
          </span>
          <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
            Quién motila hoy y horarios
          </h2>
        </div>
        <span className="font-etiqueta text-xs text-suave">
          Refleja al instante en reservas
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {roster.map((member) => {
          const isOwner = member.role === UserRole.OWNER;
          const active = member.isWorkingToday && member.canAcceptAppointments;

          return (
            <article
              key={member.id}
              className={`flex flex-col gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                active ? 'border-linea-fuerte bg-panel-2' : 'border-linea/60 bg-canvas/50 opacity-85'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-base font-semibold text-crema">{member.fullName}</strong>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-etiqueta text-[11px] uppercase ${
                      isOwner ? 'bg-acento/20 text-acento' : 'bg-panel text-suave'
                    }`}
                  >
                    {isOwner ? 'Dueño' : 'Ayudante'}
                  </span>
                </div>
                <p className="font-etiqueta text-xs text-suave">
                  Comisión: {Math.round(member.serviceCommissionBps / 100)}% servicios ·{' '}
                  {Math.round(member.productCommissionBps / 100)}% productos
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-1.5 text-xs text-suave">
                  <span>De</span>
                  <input
                    type="time"
                    aria-label={`Inicio turno de ${member.fullName}`}
                    value={member.shiftStart}
                    onChange={(e) => handleShiftChange(member, 'shiftStart', e.target.value)}
                    className="min-h-[44px] rounded-lg border border-linea-fuerte bg-canvas px-2 font-etiqueta text-xs text-crema"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs text-suave">
                  <span>a</span>
                  <input
                    type="time"
                    aria-label={`Fin turno de ${member.fullName}`}
                    value={member.shiftEnd}
                    onChange={(e) => handleShiftChange(member, 'shiftEnd', e.target.value)}
                    className="min-h-[44px] rounded-lg border border-linea-fuerte bg-canvas px-2 font-etiqueta text-xs text-crema"
                  />
                </label>

                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => handleToggle(member)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 font-etiqueta text-xs uppercase transition-colors ${
                    active
                      ? 'border-acento bg-acento text-tinta font-bold'
                      : 'border-linea-fuerte bg-canvas text-suave hover:text-crema'
                  }`}
                >
                  <span>{isOwner ? '¿También motilas hoy?' : 'En turno hoy'}</span>
                  <span>{active ? 'Sí' : 'No'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
