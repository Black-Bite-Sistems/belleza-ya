import { AppointmentStatus, type TimeSlotDto } from '@belleza-ya/shared';

const CO_OFFSET_HOURS = 5;
const MS_PER_MINUTE = 60_000;
const SLOT_STEP_MINUTES = 30;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})(?::\d{2})?$/;

export interface SlotIntervalInput {
  readonly startIso: string;
  readonly endIso: string;
}

export interface SlotAppointmentInput extends SlotIntervalInput {
  readonly status: AppointmentStatus;
}

export interface ComputeSlotsInput {
  readonly workDate: string;
  readonly shiftStart: string;
  readonly shiftEnd: string;
  readonly durationMinutes: number;
  readonly blocks: readonly SlotIntervalInput[];
  readonly appointments: readonly SlotAppointmentInput[];
  readonly isWorking?: boolean;
}

const ACTIVE_APPOINTMENT_STATUSES = new Set<AppointmentStatus>([
  AppointmentStatus.PENDING,
  AppointmentStatus.CONFIRMED,
]);

export function isValidDateString(dateStr: string): boolean {
  const match = DATE_RE.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function isValidTimeString(timeStr: string): boolean {
  const match = TIME_RE.exec(timeStr);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

export function parseCoDateTimeToMs(workDate: string, timeHHMM: string): number {
  const d = DATE_RE.exec(workDate);
  const t = TIME_RE.exec(timeHHMM);
  if (!d || !t) {
    throw new Error(`Invalid Colombia date/time: ${workDate} ${timeHHMM}`);
  }
  return Date.UTC(
    Number(d[1]),
    Number(d[2]) - 1,
    Number(d[3]),
    Number(t[1]) + CO_OFFSET_HOURS,
    Number(t[2]),
    0,
  );
}

export function formatMsAsCoIso(ms: number): string {
  const coDate = new Date(ms - CO_OFFSET_HOURS * 60 * MS_PER_MINUTE);
  const y = coDate.getUTCFullYear();
  const m = String(coDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(coDate.getUTCDate()).padStart(2, '0');
  const hh = String(coDate.getUTCHours()).padStart(2, '0');
  const mm = String(coDate.getUTCMinutes()).padStart(2, '0');
  const ss = String(coDate.getUTCSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}-05:00`;
}

export function formatMsAsCoLabel(ms: number): string {
  const coDate = new Date(ms - CO_OFFSET_HOURS * 60 * MS_PER_MINUTE);
  const hh = String(coDate.getUTCHours()).padStart(2, '0');
  const mm = String(coDate.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function toCoDateString(isoOrMs: string | number): string {
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ms)) {
    throw new Error('Invalid ISO timestamp');
  }
  return formatMsAsCoIso(ms).slice(0, 10);
}

export function rangesOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number,
): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

function toOccupiedRanges(
  blocks: readonly SlotIntervalInput[],
  appointments: readonly SlotAppointmentInput[],
): readonly { startMs: number; endMs: number }[] {
  const occupied: { startMs: number; endMs: number }[] = [];
  for (const blk of blocks) {
    const startMs = Date.parse(blk.startIso);
    const endMs = Date.parse(blk.endIso);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      occupied.push({ startMs, endMs });
    }
  }
  for (const appt of appointments) {
    if (!ACTIVE_APPOINTMENT_STATUSES.has(appt.status)) continue;
    const startMs = Date.parse(appt.startIso);
    const endMs = Date.parse(appt.endIso);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      occupied.push({ startMs, endMs });
    }
  }
  return occupied;
}

/**
 * Generates a 30-minute grid of slots for a single barber on a Colombia workday.
 */
export function computeAvailableSlots(input: ComputeSlotsInput): TimeSlotDto[] {
  if (input.isWorking === false || input.durationMinutes <= 0) {
    return [];
  }
  if (!isValidDateString(input.workDate)) return [];
  if (!isValidTimeString(input.shiftStart) || !isValidTimeString(input.shiftEnd)) return [];

  const shiftStartMs = parseCoDateTimeToMs(input.workDate, input.shiftStart);
  const shiftEndMs = parseCoDateTimeToMs(input.workDate, input.shiftEnd);
  if (shiftEndMs <= shiftStartMs) return [];

  const occupied = toOccupiedRanges(input.blocks, input.appointments);
  const stepMs = SLOT_STEP_MINUTES * MS_PER_MINUTE;
  const durationMs = input.durationMinutes * MS_PER_MINUTE;
  const slots: TimeSlotDto[] = [];

  for (let cursor = shiftStartMs; cursor < shiftEndMs; cursor += stepMs) {
    const endMs = cursor + durationMs;
    const exceedsShift = endMs > shiftEndMs;
    const overlapsOccupied = occupied.some((item) =>
      rangesOverlap(cursor, endMs, item.startMs, item.endMs),
    );
    slots.push({
      startIso: formatMsAsCoIso(cursor),
      endIso: formatMsAsCoIso(endMs),
      label: formatMsAsCoLabel(cursor),
      available: !exceedsShift && !overlapsOccupied,
    });
  }
  return slots;
}
