import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Badge } from '@/components/ui';
import { formatTime, toISODate, todayISO } from '@/lib/time';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function CalendarPage() {
  const { bookings, availability, blockedDates } = useApp();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const byDate = useMemo(() => {
    const map = new Map<string, typeof bookings>();
    for (const b of bookings) {
      if (['pending', 'accepted', 'completed'].includes(b.status)) {
        const list = map.get(b.booking_date) ?? [];
        list.push(b);
        map.set(b.booking_date, list);
      }
    }
    return map;
  }, [bookings]);

  const firstWeekday = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthPrefix = toISODate(cursor).slice(0, 8);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="mt-1 text-sm text-neutral-500">Your month at a glance: bookings, blocked days and availability.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            className="rounded-lg border border-neutral-200 p-2 hover:bg-neutral-100"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="w-36 text-center text-sm font-medium">
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </span>
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            className="rounded-lg border border-neutral-200 p-2 hover:bg-neutral-100"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white p-4">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wide text-neutral-400">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <span key={d} className="py-1">{d}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} className="min-h-[84px] rounded-lg" />;
            const iso = toISODate(d);
            const dayBookings = byDate.get(iso) ?? [];
            const blocked = blockedDates.includes(iso);
            const weekday = d.getDay();
            const rule = availability.find((r) => r.weekday === weekday);
            const open = rule?.is_active && !blocked;
            return (
              <div
                key={iso}
                className={`min-h-[84px] rounded-lg border p-1.5 text-left transition-colors ${
                  iso === todayISO() ? 'border-neutral-900' : 'border-neutral-100'
                } ${blocked ? 'bg-neutral-100' : open ? 'bg-white' : 'bg-neutral-50'}`}
              >
                <span className={`text-xs ${iso === todayISO() ? 'font-bold' : 'text-neutral-500'}`}>{d.getDate()}</span>
                {blocked && <span className="block truncate text-[10px] text-neutral-400">Blocked</span>}
                {dayBookings.slice(0, 2).map((b) => (
                  <span
                    key={b.id}
                    className={`mt-0.5 block truncate rounded px-1 py-0.5 text-[10px] ${
                      b.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-neutral-900 text-white'
                    }`}
                  >
                    {b.start_time.slice(0, 5)} {b.visitor_name}
                  </span>
                ))}
                {dayBookings.length > 2 && (
                  <span className="block text-[10px] text-neutral-400">+{dayBookings.length - 2} more</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white">
        <h2 className="border-b border-neutral-200 px-5 py-4 font-semibold">
          {MONTHS[cursor.getMonth()]} Bookings
        </h2>
        {bookings.filter((b) => b.booking_date.startsWith(monthPrefix)).length === 0 ? (
          <p className="px-5 py-8 text-sm text-neutral-500">No bookings this month.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {bookings
              .filter((b) => b.booking_date.startsWith(monthPrefix))
              .map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                  <span>
                    <span className="font-medium">{b.visitor_name}</span>
                    <span className="text-neutral-500">
                      {' '}
                      · {b.booking_date} · {formatTime(b.start_time.slice(0, 5))} · {b.duration_minutes} min
                    </span>
                  </span>
                  <Badge status={b.status} />
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}
