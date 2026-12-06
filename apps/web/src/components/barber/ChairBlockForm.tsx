import { useState, type FormEvent } from 'react';
import { ScheduleBlockReason, UserRole, type AuthSessionUser, type BarberRosterDto, type StaffBlockDto } from '@belleza-ya/shared';
import { formatTimeFromIso, getTodayDateKey } from '../../services/format.js';
import type { ChairBlockInput } from '../../types/app.js';

interface ChairBlockFormProps {
  readonly user: AuthSessionUser;
  readonly roster: readonly BarberRosterDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly onCreateBlock: (input: ChairBlockInput) => Promise<void>;
  readonly onDeleteBlock: (blockId: string) => Promise<void>;
}

const REASONS: { value: ScheduleBlockReason; label: string }[] = [
  { value: ScheduleBlockReason.WALK_IN, label: 'Walk-in sin cita' },
  { value: ScheduleBlockReason.LUNCH, label: 'Almuerzo' },
  { value: ScheduleBlockReason.PERSONAL, label: 'Personal' },
];

export function ChairBlockForm({ user, roster, blocks, onCreateBlock, onDeleteBlock }: ChairBlockFormProps) {
  const isOwner = user.role === UserRole.OWNER;
  const selectableBarbers = roster.filter((b) => b.canAcceptAppointments);
  const [staffId, setStaffId] = useState(
    isOwner ? (selectableBarbers[0]?.id ?? user.id) : user.id,
  );
  const [startTime, setStartTime] = useState('12:30');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [reason, setReason] = useState<ScheduleBlockReason>(ScheduleBlockReason.WALK_IN);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveStaffId = isOwner
    ? selectableBarbers.some((b) => b.id === staffId) ? staffId : (selectableBarbers[0]?.id ?? user.id)
    : user.id;

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setSaving(true);
    try {
      await onCreateBlock({
        tenantId: user.tenantId,
        staffId: effectiveStaffId,
        workDate: getTodayDateKey(),
        startTime,
        durationMinutes,
        reason,
        notes: notes.trim() || REASONS.find((r) => r.value === reason)?.label || 'Bloqueo',
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Bloquear silla">
      <div className="border-b border-linea pb-3">
        <span className="font-etiqueta text-xs tracking-widest text-neon-rojo uppercase">
          Agenda sin cruces · Bloqueo rápido
        </span>
        <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
          Apartar espacio en silla
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {isOwner && (
            <label className="block space-y-1">
              <span className="font-etiqueta text-xs text-suave uppercase">Barbero</span>
              <select
                value={effectiveStaffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas px-3 text-sm text-crema"
              >
                {selectableBarbers.map((b) => (
                  <option key={b.id} value={b.id}>{b.fullName}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block space-y-1">
            <span className="font-etiqueta text-xs text-suave uppercase">Hora inicio</span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas px-3 text-sm text-crema"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-etiqueta text-xs text-suave uppercase">Duración</span>
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-canvas px-3 text-sm text-crema"
            >
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={reason === r.value}
              onClick={() => setReason(r.value)}
              className={`min-h-[44px] cursor-pointer rounded-xl border px-3 font-etiqueta text-xs uppercase transition-colors ${
                reason === r.value
                  ? 'border-neon-rojo bg-neon-rojo/20 text-crema'
                  : 'border-linea bg-panel-2 text-suave hover:text-crema'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            placeholder="Nota corta (ej. cliente directo sin cita)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[44px] flex-1 rounded-xl border border-linea-fuerte bg-canvas px-3.5 text-sm text-crema placeholder:text-suave/50"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] cursor-pointer rounded-xl bg-neon-rojo px-5 font-display text-xl tracking-wide text-crema uppercase transition-colors hover:bg-acento hover:text-tinta disabled:opacity-60"
          >
            {saving ? 'Bloqueando...' : 'Bloquear espacio'}
          </button>
        </div>
      </form>

      {blocks.length > 0 && (
        <ul className="space-y-2 border-t border-linea pt-3">
          {blocks.map((blk) => {
            const barberName = roster.find((r) => r.id === blk.staffId)?.fullName ?? 'Barbero';
            return (
              <li
                key={blk.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-linea bg-panel-2 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <strong className="text-crema">
                    {formatTimeFromIso(blk.startIso)} – {formatTimeFromIso(blk.endIso)}
                  </strong>{' '}
                  <span className="text-suave">· {barberName} · {blk.notes || blk.reason}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteBlock(blk.id)}
                  className="min-h-[44px] cursor-pointer rounded-lg border border-linea-fuerte px-3 font-etiqueta text-xs text-suave uppercase hover:border-neon-rojo hover:text-crema"
                >
                  Liberar
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
