import {
  AppointmentStatus,
  type AppointmentDto,
  type BarberRosterDto,
  type StaffBlockDto,
  type TimeSlotDto,
} from '@belleza-ya/shared';
import { addMinutesIso, formatTimeFromIso, toLocalDateKey, toLocalIso } from './format.js';

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function minutesToHHMM(total: number): string {
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export interface ComputeSlotsParams {
  readonly roster: BarberRosterDto;
  readonly workDate: string;
  readonly durationMinutes: number;
  readonly appointments: readonly AppointmentDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly nowMs?: number;
}

export function computeAvailableSlots(params: ComputeSlotsParams): readonly TimeSlotDto[] {
  const { roster, workDate, durationMinutes, appointments, blocks, nowMs = Date.now() } = params;
  if (!roster.canAcceptAppointments || !roster.isWorkingToday) {
    return [];
  }

  const startMin = toMinutes(roster.shiftStart);
  const endMin = toMinutes(roster.shiftEnd);
  if (endMin <= startMin) return [];

  const isToday = workDate === toLocalDateKey(new Date(nowMs));
  const activeAppointments = appointments.filter(
    (a) =>
      a.staffId === roster.id &&
      (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED),
  );
  const staffBlocks = blocks.filter((b) => b.staffId === roster.id);

  const slots: TimeSlotDto[] = [];
  for (let min = startMin; min + durationMinutes <= endMin; min += 30) {
    const startIso = toLocalIso(workDate, minutesToHHMM(min));
    const endIso = addMinutesIso(startIso, durationMinutes);
    const slotStartMs = new Date(startIso).getTime();
    const slotEndMs = new Date(endIso).getTime();

    const isPast = isToday && slotStartMs <= nowMs;
    const busyAppointment = activeAppointments.some((a) =>
      overlaps(slotStartMs, slotEndMs, new Date(a.startIso).getTime(), new Date(a.endIso).getTime()),
    );
    const busyBlock = staffBlocks.some((b) =>
      overlaps(slotStartMs, slotEndMs, new Date(b.startIso).getTime(), new Date(b.endIso).getTime()),
    );

    slots.push({
      startIso,
      endIso,
      label: formatTimeFromIso(startIso),
      available: !isPast && !busyAppointment && !busyBlock,
    });
  }
  return slots;
}
