const COP_FORMAT = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
});

export function formatCop(cents: number): string {
  const pesos = Math.round(cents / 100);
  const sign = pesos < 0 ? '-' : '';
  return `${sign}$${COP_FORMAT.format(Math.abs(pesos))}`;
}

export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 10);
}

export function formatPhoneDisplay(raw: string): string {
  const digits = normalizePhone(raw);
  if (digits.length !== 10) return raw;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  return toLocalDateKey(new Date());
}

export interface DayOption {
  readonly dateKey: string;
  readonly shortLabel: string;
  readonly fullLabel: string;
}

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function getNextDays(count = 7): readonly DayOption[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const items: DayOption[] = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const dateKey = toLocalDateKey(d);
    const weekday = WEEKDAYS[d.getDay()] ?? '';
    const month = MONTHS[d.getMonth()] ?? '';
    const dayNum = d.getDate();
    const shortLabel = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : `${weekday} ${dayNum}`;
    const fullLabel = `${weekday} ${dayNum} ${month}`;
    items.push({ dateKey, shortLabel, fullLabel });
  }
  return items;
}

export function toLocalIso(dateKey: string, timeHHMM: string): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const [hStr, minStr] = timeHHMM.split(':');
  const d = new Date(
    Number(yStr ?? 2026),
    Number(mStr ?? 1) - 1,
    Number(dStr ?? 1),
    Number(hStr ?? 9),
    Number(minStr ?? 0),
    0,
    0,
  );
  return d.toISOString();
}

export function formatTimeFromIso(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

export function addMinutesIso(startIso: string, minutes: number): string {
  const ms = new Date(startIso).getTime() + minutes * 60_000;
  return new Date(ms).toISOString();
}
