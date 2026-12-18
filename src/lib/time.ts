import type { AvailabilityRule, Booking, TimeSlot } from './types';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const TIMEZONES = [
  'UTC',
  'America/Los_Angeles',
  'America/New_York',
  'America/Chicago',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Compute free 15-minute-aligned start times for a given date, based on
 * weekly availability rules, blocked dates, buffer time and existing bookings.
 */
export function getAvailableSlots(
  dateISO: string,
  availability: AvailabilityRule[],
  blocked: string[],
  bookings: Booking[],
  durationMinutes: number,
  bufferMinutes: number
): string[] {
  if (blocked.includes(dateISO)) return [];
  const d = new Date(dateISO + 'T00:00:00');
  const weekday = d.getDay();
  const rule = availability.find((r) => r.weekday === weekday);
  if (!rule || !rule.is_active) return [];

  const now = new Date();
  const busy: Array<[number, number]> = bookings
    .filter((b) => b.booking_date === dateISO && ['pending', 'accepted'].includes(b.status))
    .map((b) => {
      const start = timeToMinutes(b.start_time.slice(0, 5)) - bufferMinutes;
      const end = timeToMinutes(b.start_time.slice(0, 5)) + b.duration_minutes + bufferMinutes;
      return [start, end];
    });

  const free: string[] = [];
  for (const slot of rule.slots as TimeSlot[]) {
    const slotStart = timeToMinutes(slot.start);
    const slotEnd = timeToMinutes(slot.end);
    for (let t = slotStart; t + durationMinutes <= slotEnd; t += 15) {
      const overlaps = busy.some(([bs, be]) => t < be && t + durationMinutes > bs);
      if (overlaps) continue;
      const dateNow = now.toISOString().slice(0, 10);
      if (dateISO === dateNow && t <= now.getHours() * 60 + now.getMinutes()) continue;
      free.push(minutesToTime(t));
    }
  }
  return free;
}
