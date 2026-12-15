/**
 * Datas locais no formato AAAA-MM-DD (sem fuso: o "dia" é o do usuário).
 */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(): string {
  return toISODate(new Date());
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function daysBetween(a: string, b: string): number {
  const ms = parseISODate(b).getTime() - parseISODate(a).getTime();
  return Math.round(ms / 86400000);
}

/** Segunda-feira da semana da data. */
export function weekStart(s: string): string {
  const d = parseISODate(s);
  const dow = (d.getDay() + 6) % 7; // 0 = segunda
  d.setDate(d.getDate() - dow);
  return toISODate(d);
}

export function weekDates(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

const WEEKDAY = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTH = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function weekdayName(s: string, short = false): string {
  const d = parseISODate(s).getDay();
  return short ? WEEKDAY_SHORT[d] : WEEKDAY[d];
}

export function formatDayMonth(s: string): string {
  const d = parseISODate(s);
  return `${d.getDate()} ${MONTH[d.getMonth()]}`;
}

export function relativeDayLabel(s: string, ref = today()): string {
  const diff = daysBetween(ref, s);
  if (diff === 0) return 'Hoje';
  if (diff === -1) return 'Ontem';
  if (diff === 1) return 'Amanhã';
  const w = weekdayName(s);
  return `${w.charAt(0).toUpperCase()}${w.slice(1)}, ${formatDayMonth(s)}`;
}

export function ageFrom(birthDate: string, ref = today()): number {
  const b = parseISODate(birthDate);
  const r = parseISODate(ref);
  let age = r.getFullYear() - b.getFullYear();
  const m = r.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && r.getDate() < b.getDate())) age--;
  return age;
}
