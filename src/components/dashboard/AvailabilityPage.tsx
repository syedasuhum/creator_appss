import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button, Input, Select } from '@/components/ui';
import { formatDate, TIMEZONES, todayISO, WEEKDAYS } from '@/lib/time';
import type { AvailabilityRule, TimeSlot } from '@/lib/types';

const orderedWeekdays = [1, 2, 3, 4, 5, 6, 0];
const calendarWeekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const timeOptions = Array.from({ length: 96 }, (_, index) => {
  const hours = Math.floor(index / 4);
  const minutes = (index % 4) * 15;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
});

type BlockRange = { dates: string[]; start: string; end: string };

function timeLabel(value: string): string {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function TimePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const options = timeOptions.includes(value) ? timeOptions : [value, ...timeOptions];
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 w-[126px] appearance-none rounded-lg border border-[#dedee3] bg-white px-3 text-[11px] font-medium text-[#393943] shadow-[0_1px_2px_rgba(35,35,45,0.03)] outline-none transition hover:border-[#aaaab2] focus:border-[#33333b]"
    >
      {options.map((option) => <option key={option} value={option}>{timeLabel(option)}</option>)}
    </select>
  );
}

function toISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function datesBetween(start: string, end: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);
  while (cursor <= last) {
    dates.push(toISO(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function groupBlockedDates(dates: string[]): BlockRange[] {
  const sorted = [...dates].sort();
  const groups: BlockRange[] = [];
  sorted.forEach((date) => {
    const current = groups[groups.length - 1];
    if (!current || datesBetween(current.end, date).length !== 2) {
      groups.push({ dates: [date], start: date, end: date });
      return;
    }
    current.dates.push(date);
    current.end = date;
  });
  return groups;
}

export function AvailabilityPage({ onOpenRequests }: { onOpenRequests?: () => void }) {
  const {
    availability,
    blockedDates,
    profile,
    saveProfile,
    saveAvailability,
    addBlocked,
    removeBlocked,
    bookings,
  } = useApp();
  const [rules, setRules] = useState<AvailabilityRule[]>(availability);
  const [timezone, setTimezone] = useState(profile?.timezone ?? 'UTC');
  const [buffer, setBuffer] = useState(profile?.buffer_minutes ?? 10);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [copySource, setCopySource] = useState<number | null>(null);
  const [copyDays, setCopyDays] = useState<number[]>([]);
  const [unavailableOpen, setUnavailableOpen] = useState(false);
  const [unavailableStart, setUnavailableStart] = useState('');
  const [unavailableEnd, setUnavailableEnd] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [unavailableSaving, setUnavailableSaving] = useState(false);

  useEffect(() => setRules(availability), [availability]);
  useEffect(() => {
    if (profile) {
      setTimezone(profile.timezone);
      setBuffer(profile.buffer_minutes);
    }
  }, [profile]);

  const orderedRules = useMemo(
    () => orderedWeekdays.map((weekday) => rules.find((rule) => rule.weekday === weekday)).filter(Boolean) as AvailabilityRule[],
    [rules]
  );
  const blockRanges = useMemo(() => groupBlockedDates(blockedDates), [blockedDates]);

  const updateRule = (weekday: number, patch: Partial<AvailabilityRule>) => {
    setSaved(false);
    setRules((previous) => previous.map((rule) => (rule.weekday === weekday ? { ...rule, ...patch } : rule)));
  };

  const toggleDay = (rule: AvailabilityRule, active: boolean) => {
    updateRule(rule.weekday, {
      is_active: active,
      slots: active && rule.slots.length === 0 ? [{ start: '09:00', end: '17:00' }] : rule.slots,
    });
  };

  const updateSlot = (weekday: number, index: number, patch: Partial<TimeSlot>) => {
    setSaved(false);
    setRules((previous) =>
      previous.map((rule) =>
        rule.weekday === weekday
          ? { ...rule, slots: rule.slots.map((slot, slotIndex) => (slotIndex === index ? { ...slot, ...patch } : slot)) }
          : rule
      )
    );
  };

  const addSlot = (weekday: number) => {
    setSaved(false);
    setRules((previous) =>
      previous.map((rule) =>
        rule.weekday === weekday ? { ...rule, slots: [...rule.slots, { start: '10:00', end: '11:00' }] } : rule
      )
    );
  };

  const removeSlot = (weekday: number, index: number) => {
    setSaved(false);
    setRules((previous) =>
      previous.map((rule) =>
        rule.weekday === weekday ? { ...rule, slots: rule.slots.filter((_, slotIndex) => slotIndex !== index) } : rule
      )
    );
  };

  const handleSave = async () => {
    for (const rule of rules) {
      if (!rule.is_active) continue;
      for (const slot of rule.slots) {
        if (slot.start >= slot.end) {
          setError(`On ${WEEKDAYS[rule.weekday]}, a slot starts after it ends. Fix the times and save again.`);
          return;
        }
      }
    }
    if (!profile) {
      setError('Your creator profile is still loading. Please try again.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await saveAvailability(rules);
      await saveProfile({ ...profile, timezone, buffer_minutes: buffer });
      setSaved(true);
    } catch {
      setError('Could not save availability. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const openCopyDialog = (weekday: number) => {
    setCopySource(weekday);
    setCopyDays(orderedWeekdays.filter((day) => day !== weekday));
  };

  const copyHours = () => {
    if (copySource === null) return;
    const source = rules.find((rule) => rule.weekday === copySource);
    if (!source) return;
    setRules((previous) =>
      previous.map((rule) =>
        copyDays.includes(rule.weekday)
          ? { ...rule, is_active: source.is_active, slots: source.slots.map((slot) => ({ ...slot })) }
          : rule
      )
    );
    setSaved(false);
    setCopySource(null);
  };

  const toggleCopyDay = (weekday: number) => {
    setCopyDays((previous) =>
      previous.includes(weekday) ? previous.filter((day) => day !== weekday) : [...previous, weekday]
    );
  };

  const openUnavailableDialog = () => {
    setError('');
    setUnavailableStart('');
    setUnavailableEnd('');
    setCalendarMonth(new Date());
    setUnavailableOpen(true);
  };

  const chooseUnavailableDate = (date: string) => {
    if (date < todayISO()) return;
    if (!unavailableStart || unavailableEnd) {
      setUnavailableStart(date);
      setUnavailableEnd('');
      return;
    }
    if (date < unavailableStart) {
      setUnavailableStart(date);
    } else {
      setUnavailableEnd(date);
    }
  };

  const addUnavailableDays = async () => {
    const end = unavailableEnd || unavailableStart;
    if (!unavailableStart || !end) return;
    const dates = datesBetween(unavailableStart, end);
    if (dates.some((date) => date < todayISO())) {
      setError('Unavailable days must be today or later.');
      setUnavailableOpen(false);
      return;
    }
    setUnavailableSaving(true);
    setError('');
    try {
      await Promise.all(dates.map((date) => addBlocked(date)));
      setUnavailableOpen(false);
    } catch {
      setError('Could not add those unavailable days. Please try again.');
    } finally {
      setUnavailableSaving(false);
    }
  };

  const removeRange = async (range: BlockRange) => {
    try {
      await Promise.all(range.dates.map((date) => removeBlocked(date)));
    } catch {
      setError('Could not remove those unavailable days. Please try again.');
    }
  };

  const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const calendarCells: Array<string | null> = [
    ...Array.from({ length: monthStart.getDay() }, () => null),
    ...Array.from(
      { length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate() },
      (_, index) => toISO(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1))
    ),
  ];
  const selectedUnavailableDates = unavailableStart
    ? datesBetween(unavailableStart, unavailableEnd || unavailableStart)
    : [];
  const unavailableBookings = bookings.filter(
    (booking) => selectedUnavailableDates.includes(booking.booking_date) && ['pending', 'accepted'].includes(booking.status)
  );

  return (
    <div className="max-w-[1050px]">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <button type="button" onClick={onOpenRequests} className="mb-4 inline-flex items-center gap-1.5 text-[11px] text-neutral-400 hover:text-neutral-800">
            <ArrowLeft size={13} /> Booking requests
          </button>
          <h1 className="text-[25px] font-semibold tracking-[-0.04em] text-[#25252c]">Availability</h1>
          <p className="mt-1 text-[12px] text-neutral-500">Set when people can book you, and what each call costs.</p>
        </div>
        <div className="flex items-center gap-2 pt-8">
          <Select
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
            className="h-9 w-[145px] rounded-lg border-[#e0e0e4] bg-white px-3 text-[11px]"
          >
            {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </Select>
          <Button onClick={() => void handleSave()} disabled={saving} className="h-9 rounded-lg px-3.5 text-[11px]">
            <Save size={13} /> {saving ? 'Saving…' : 'Save availability'}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-xl border border-[#e2e2e5] bg-white p-4 sm:p-5">
          <div className="flex items-start justify-between border-b border-[#eeeeef] pb-4">
            <div>
              <h2 className="text-[13px] font-semibold text-[#30303a]">Weekly hours</h2>
              <p className="mt-1 max-w-[520px] text-[10px] leading-4 text-neutral-500">Set when you're free. Fans and brands book from these hours — you approve every request. Brand calls follow your AI agent's hours.</p>
            </div>
          </div>
          <div className="divide-y divide-[#eeeeef]">
            {orderedRules.map((rule) => (
              <div key={rule.weekday} className="py-3">
                <div className="grid grid-cols-[76px_minmax(0,1fr)_34px] items-start gap-2 sm:grid-cols-[82px_minmax(0,1fr)_40px]">
                  <label className="flex items-center gap-2 pt-1 text-[11px] font-medium text-[#42424c]">
                    <input type="checkbox" checked={rule.is_active} onChange={(event) => toggleDay(rule, event.target.checked)} className="h-3.5 w-3.5 accent-[#202027]" />
                    {WEEKDAYS[rule.weekday]}
                  </label>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {rule.is_active ? rule.slots.map((slot, index) => (
                      <div key={`${rule.weekday}-${index}`} className="flex items-center gap-1">
                        <TimePicker value={slot.start} onChange={(value) => updateSlot(rule.weekday, index, { start: value })} />
                        <span className="text-[10px] text-neutral-400">–</span>
                        <TimePicker value={slot.end} onChange={(value) => updateSlot(rule.weekday, index, { end: value })} />
                        <button type="button" onClick={() => removeSlot(rule.weekday, index)} className="rounded p-1 text-neutral-300 hover:bg-red-50 hover:text-red-500" aria-label="Remove time slot"><Trash2 size={12} /></button>
                      </div>
                    )) : <span className="pt-1 text-[10px] text-neutral-400">Unavailable</span>}
                    {rule.is_active && <button type="button" onClick={() => addSlot(rule.weekday)} className="inline-flex h-7 items-center rounded-md border border-dashed border-[#d7d7dc] px-2 text-[10px] text-neutral-500 hover:border-neutral-900 hover:text-neutral-900"><Plus size={12} /></button>}
                  </div>
                  <button type="button" onClick={() => openCopyDialog(rule.weekday)} className="pt-1 text-[10px] text-neutral-400 hover:text-neutral-900">Copy</button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#f4f4f2] px-3 py-2.5 text-[10px] leading-4 text-neutral-500">
            <Info size={13} className="mt-0.5 shrink-0 text-neutral-400" />
            <span>Changes to your hours only apply to new bookings — calls already booked won't change. Every request needs your approval, and unanswered requests expire after 48 hours.</span>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-[#e2e2e5] bg-white p-4">
            <h2 className="text-[13px] font-semibold text-[#30303a]">Unavailable days</h2>
            <p className="mt-1 text-[10px] leading-4 text-neutral-500">No one can book you on these days. If your AI agent is on, it still takes brand calls.</p>
            <div className="mt-3 space-y-2">
              {blockRanges.slice(0, 3).map((range) => (
                <div key={`${range.start}-${range.end}`} className="rounded-lg bg-[#f4f4f2] px-2.5 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold text-[#44444e]">{range.start === range.end ? formatDate(range.start) : `${formatDate(range.start)} – ${formatDate(range.end)}`}</p>
                      <p className="mt-0.5 text-[10px] text-neutral-500">Unavailable all day</p>
                    </div>
                    <button type="button" onClick={() => void removeRange(range)} className="text-neutral-400 hover:text-neutral-900" aria-label="Remove unavailable days"><X size={13} /></button>
                  </div>
                </div>
              ))}
              {blockRanges.length === 0 && <p className="py-2 text-[10px] text-neutral-400">No unavailable days added.</p>}
            </div>
            <button type="button" onClick={openUnavailableDialog} className="mt-3 flex h-8 w-full items-center justify-center rounded-lg border border-[#e0e0e4] text-[10px] font-medium text-[#44444e] hover:border-[#222229] hover:text-[#222229]">Add unavailable days</button>
          </section>

          <section className="rounded-xl border border-[#e2e2e5] bg-white p-4">
            <h2 className="text-[13px] font-semibold text-[#30303a]">Booking rules</h2>
            <p className="mt-1 text-[10px] text-neutral-500">Recommended settings — most creators keep these.</p>
            <div className="mt-3 space-y-3 text-[10px] text-[#4b4b55]">
              <div className="flex items-center justify-between gap-2"><span>Break between calls</span><span className="rounded-md bg-[#f2f2f0] px-2 py-1">{buffer} min</span></div>
              <div className="flex items-center justify-between gap-2"><span>Notice before a booking</span><span className="rounded-md bg-[#f2f2f0] px-2 py-1">24 hours</span></div>
              <div className="flex items-center justify-between gap-2"><span>Book up to</span><span className="rounded-md bg-[#f2f2f0] px-2 py-1">30 days ahead</span></div>
              <div className="flex items-center justify-between gap-2"><span>Reset to recommended</span><button type="button" onClick={() => setBuffer(15)} className="text-[10px] font-medium text-neutral-700 hover:underline">Reset</button></div>
            </div>
          </section>
        </aside>
      </div>

      {error && <p className="mt-4 text-[12px] text-red-600">{error}</p>}
      {saved && <p className="mt-4 text-[12px] text-emerald-600">Availability saved.</p>}

      {copySource !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-sm">
          <button type="button" className="absolute inset-0 cursor-default" aria-label="Close copy hours dialog" onClick={() => setCopySource(null)} />
          <div className="relative w-full max-w-[390px] rounded-xl border border-[#dedee3] bg-white p-5 shadow-2xl">
            <button type="button" onClick={() => setCopySource(null)} className="absolute right-4 top-4 text-neutral-400 hover:text-neutral-900" aria-label="Close"><X size={16} /></button>
            <div className="flex items-center gap-2"><Copy size={15} /><h2 className="text-[15px] font-semibold text-[#2f3038]">Copy hours</h2></div>
            <p className="mt-1 text-[11px] text-neutral-500">Copy {WEEKDAYS[copySource]}'s hours to the days below.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {orderedWeekdays.filter((day) => day !== copySource).map((day) => (
                <label key={day} className="flex items-center gap-2 rounded-lg border border-[#e5e5e8] px-3 py-2 text-[12px] text-[#4b4b55] hover:bg-[#f7f7f6]">
                  <input type="checkbox" checked={copyDays.includes(day)} onChange={() => toggleCopyDay(day)} className="h-3.5 w-3.5 accent-neutral-900" />
                  {WEEKDAYS[day]}
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setCopySource(null)} className="h-9 px-3 text-[11px]">Cancel</Button><Button onClick={copyHours} disabled={copyDays.length === 0} className="h-9 px-3 text-[11px]">Copy hours</Button></div>
          </div>
        </div>
      )}

      {unavailableOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-sm">
          <button type="button" className="absolute inset-0 cursor-default" aria-label="Close unavailable days dialog" onClick={() => setUnavailableOpen(false)} />
          <div className="relative w-full max-w-[430px] rounded-xl border border-[#dedee3] bg-white p-5 shadow-2xl">
            <button type="button" onClick={() => setUnavailableOpen(false)} className="absolute right-4 top-4 text-neutral-400 hover:text-neutral-900" aria-label="Close"><X size={16} /></button>
            <h2 className="text-[15px] font-semibold text-[#2f3038]">Add unavailable days</h2>
            <p className="mt-1 text-[11px] text-neutral-500">Pick the days you're not available. No one can book you on these days.</p>
            <div className="mt-4 rounded-lg border border-[#e5e5e8] p-3">
              <div className="flex items-center justify-between px-1"><button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))} className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900" aria-label="Previous month"><ChevronLeft size={15} /></button><span className="text-[11px] font-semibold text-[#363640]">{calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span><button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))} className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900" aria-label="Next month"><ChevronRight size={15} /></button></div>
              <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">{calendarWeekdays.map((day) => <span key={day} className="py-1 text-[9px] text-neutral-400">{day}</span>)}{calendarCells.map((date, index) => date ? <button type="button" key={date} disabled={date < todayISO()} onClick={() => chooseUnavailableDate(date)} className={`h-8 rounded-md text-[10px] transition-colors ${date < todayISO() ? 'text-neutral-200' : selectedUnavailableDates.includes(date) ? 'bg-[#27272d] font-semibold text-white' : 'text-[#555560] hover:bg-[#f0f0ef]'}`}>{new Date(`${date}T12:00:00`).getDate()}</button> : <span key={`empty-${index}`} />)}</div>
            </div>
            {unavailableStart && <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#f1f1ef] px-3 py-2 text-[10px] font-medium text-[#484851]"><CalendarDays size={13} />{unavailableEnd ? `${formatDate(unavailableStart)} – ${formatDate(unavailableEnd)}` : `${formatDate(unavailableStart)} selected — pick an end date`}</div>}
            <div className="mt-4"><label className="text-[10px] font-medium text-[#555560]">Note for yourself (optional)</label><Input placeholder="e.g. Traveling" className="mt-1 h-9 rounded-lg text-[11px]" /></div>
            {unavailableBookings.length > 0 && (
              <div className="mt-3 rounded-lg bg-orange-50 p-3 text-[10px] text-orange-800">
                <p className="font-semibold">{unavailableBookings.length} booked call{unavailableBookings.length === 1 ? '' : 's'} fall on these days</p>
                <p className="mt-1 leading-4">These calls stay booked. If you can't make one, cancel it from Upcoming — they'll get your booking link to pick another time.</p>
                <div className="mt-2 space-y-1 text-[9px]">
                  {unavailableBookings.slice(0, 3).map((booking) => (
                    <p key={booking.id}>{booking.visitor_name} · {formatDate(booking.booking_date)} · {timeLabel(booking.start_time)}</p>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setUnavailableOpen(false)} className="h-9 px-3 text-[11px]">Cancel</Button><Button onClick={() => void addUnavailableDays()} disabled={!unavailableStart || unavailableSaving} className="h-9 px-3 text-[11px]">{unavailableSaving ? 'Adding…' : 'Add unavailable days'}</Button></div>
          </div>
        </div>
      )}
    </div>
  );
}
