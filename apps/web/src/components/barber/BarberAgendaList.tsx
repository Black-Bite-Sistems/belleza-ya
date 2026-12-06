import { useState } from 'react';
import {
  AppointmentStatus,
  PaymentMethod,
  UserRole,
  type AppointmentDto,
  type AuthSessionUser,
  type BarberRosterDto,
  type LoyaltyState,
} from '@belleza-ya/shared';
import { formatCop, formatPhoneDisplay, formatTimeFromIso } from '../../services/format.js';

interface BarberAgendaListProps {
  readonly user: AuthSessionUser;
  readonly roster: readonly BarberRosterDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
  readonly onStartCheckout: (appointment: AppointmentDto) => void;
  readonly onUpdateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
}

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  [AppointmentStatus.PENDING]: 'Pendiente',
  [AppointmentStatus.CONFIRMED]: 'Confirmada',
  [AppointmentStatus.COMPLETED]: 'Cobrada',
  [AppointmentStatus.CANCELLED]: 'Cancelada',
  [AppointmentStatus.NO_SHOW]: 'No asistió',
};

const PAY_LABEL: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: 'Efectivo',
  [PaymentMethod.NEQUI_BUSINESS]: 'Nequi local',
  [PaymentMethod.NEQUI_STAFF]: 'Nequi barbero',
  [PaymentMethod.WOMPI]: 'Wompi',
};

export function BarberAgendaList({
  user,
  roster,
  appointments,
  loyaltyByPhone,
  onStartCheckout,
  onUpdateStatus,
}: BarberAgendaListProps) {
  const isOwner = user.role === UserRole.OWNER;
  const [barberFilter, setBarberFilter] = useState('all');

  const visibleAppointments = appointments
    .filter((a) => (isOwner ? barberFilter === 'all' || a.staffId === barberFilter : a.staffId === user.id))
    .slice()
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());

  const barbersWithSeat = roster.filter((b) => b.canAcceptAppointments);

  return (
    <section className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Agenda de hoy">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <span className="font-etiqueta text-xs tracking-widest text-acento uppercase">
            {isOwner ? 'Agenda completa de hoy' : 'Tu silla de hoy'}
          </span>
          <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
            Citas y cobro rápido
          </h2>
        </div>
        <span className="font-etiqueta text-xs text-suave">{visibleAppointments.length} turnos</span>
      </div>

      {isOwner && barbersWithSeat.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            aria-pressed={barberFilter === 'all'}
            onClick={() => setBarberFilter('all')}
            className={`min-h-[44px] shrink-0 cursor-pointer rounded-xl border px-3.5 font-etiqueta text-xs uppercase ${
              barberFilter === 'all' ? 'border-acento bg-acento text-tinta font-bold' : 'border-linea bg-panel-2 text-suave'
            }`}
          >
            Todos
          </button>
          {barbersWithSeat.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={barberFilter === b.id}
              onClick={() => setBarberFilter(b.id)}
              className={`min-h-[44px] shrink-0 cursor-pointer rounded-xl border px-3.5 font-etiqueta text-xs uppercase ${
                barberFilter === b.id ? 'border-acento bg-acento text-tinta font-bold' : 'border-linea bg-panel-2 text-suave'
              }`}
            >
              {b.fullName.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      {visibleAppointments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-linea-fuerte bg-panel-2 p-4 text-sm text-suave">
          Aún no hay citas en esta vista hoy.
        </p>
      ) : (
        <div className="space-y-3">
          {visibleAppointments.map((appt) => {
            const open = appt.status === AppointmentStatus.PENDING || appt.status === AppointmentStatus.CONFIRMED;
            const freeReady = loyaltyByPhone[`${appt.tenantId}:${appt.customerPhone}`]?.hasFreeReward;
            return (
              <article key={appt.id} className="flex flex-col gap-3 rounded-xl border border-linea bg-panel-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-etiqueta text-sm font-bold text-acento">{formatTimeFromIso(appt.startIso)}</span>
                    <strong className="text-base text-crema">{appt.customerName}</strong>
                    <span className={`rounded-full px-2.5 py-0.5 font-etiqueta text-[11px] uppercase ${open ? 'bg-neon-azul/15 text-neon-azul' : 'bg-panel text-suave'}`}>
                      {STATUS_LABEL[appt.status]}
                    </span>
                    {open && freeReady && (
                      <span className="rounded-full bg-acento/20 px-2.5 py-0.5 font-etiqueta text-[11px] text-acento uppercase">
                        6.º gratis listo
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-suave">
                    {appt.serviceName} · {appt.staffName} · {formatPhoneDisplay(appt.customerPhone)}
                  </p>
                  <p className="font-etiqueta text-xs text-suave">
                    {PAY_LABEL[appt.paymentMethod]} · <strong className="text-crema">{formatCop(appt.totalCents)}</strong>
                    {appt.freeRewardApplied ? ' (6.º corte gratis aplicado)' : ''}
                  </p>
                </div>

                {open && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onStartCheckout(appt)}
                      className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-4 font-display text-xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover"
                    >
                      Cobrar y cerrar
                    </button>
                    <button
                      type="button"
                      onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.NO_SHOW)}
                      className="min-h-[44px] cursor-pointer rounded-xl border border-linea-fuerte px-3 font-etiqueta text-xs text-suave uppercase hover:border-neon-rojo hover:text-crema"
                    >
                      No asistió
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
