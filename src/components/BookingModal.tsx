import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button, Field, Input, Modal, Spinner, Textarea } from '@/components/ui';
import { createBooking } from '@/lib/db';
import { addDays, formatDate, formatTime, getAvailableSlots, toISODate, todayISO } from '@/lib/time';
import type { Booking } from '@/lib/types';

export function BookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, availability, blockedDates, bookings, refreshBookings } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay());
    return d;
  });
  const [duration, setDuration] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [form, setForm] = useState({ visitor_name: '', visitor_email: '', visitor_phone: '', purpose: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setDuration(profile?.call_durations[0]?.minutes ?? null);
      setDate(null);
      setSlot(null);
      setForm({ visitor_name: '', visitor_email: '', visitor_phone: '', purpose: '' });
      setError('');
      setConfirmed(null);
    }
  }, [open, profile]);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)), []);

  const slots = useMemo(() => {
    if (!date || !duration || !profile) return [];
    return getAvailableSlots(date, availability, blockedDates, bookings, duration, profile.buffer_minutes);
  }, [date, duration, availability, blockedDates, bookings, profile]);

  const submit = async () => {
    setError('');
    if (!form.visitor_name.trim() || !form.visitor_email.trim()) {
      setError('Please enter your name and email.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.visitor_email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!date || !slot || !duration) return;
    setSaving(true);
    try {
      const booking = await createBooking({
        visitor_name: form.visitor_name.trim(),
        visitor_email: form.visitor_email.trim(),
        visitor_phone: form.visitor_phone.trim(),
        booking_date: date,
        start_time: slot,
        duration_minutes: duration,
        purpose: form.purpose.trim(),
      });
      await refreshBookings();
      setConfirmed(booking);
      setStep(3);
    } catch (e) {
      setError('Something went wrong while booking. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const price = profile?.call_durations.find((d) => d.minutes === duration)?.price;

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-lg">
      {step === 3 && confirmed ? (
        <div className="py-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={28} />
          </div>
          <h2 className="mt-4 text-xl font-semibold">Booking Requested</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Your call with {profile?.full_name} has been requested. You will receive a confirmation at{' '}
            {confirmed.visitor_email}.
          </p>
          <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-neutral-500">Date</span>
              <span className="font-medium">{formatDate(confirmed.booking_date)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-neutral-500">Time</span>
              <span className="font-medium">{formatTime(confirmed.start_time.slice(0, 5))}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-neutral-500">Duration</span>
              <span className="font-medium">{confirmed.duration_minutes} minutes</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-neutral-500">Status</span>
              <span className="font-medium capitalize">{confirmed.status}</span>
            </div>
          </div>
          <Button className="mt-6 w-full py-2.5" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-5 flex items-center justify-between pr-8">
            <h2 className="text-lg font-semibold">Book a Call</h2>
            <div className="flex items-center gap-1.5 text-xs text-neutral-400">
              <span className={step === 1 ? 'font-semibold text-neutral-900' : ''}>Time</span>
              <ChevronRight size={12} />
              <span className={step === 2 ? 'font-semibold text-neutral-900' : ''}>Details</span>
            </div>
          </div>

          {step === 1 && (
            <div>
              <div className="mb-4">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Call Duration
                </span>
                <div className="flex flex-wrap gap-2">
                  {profile?.call_durations.map((d) => (
                    <button
                      key={d.minutes}
                      onClick={() => {
                        setDuration(d.minutes);
                        setSlot(null);
                      }}
                      className={`rounded-lg border px-3.5 py-2 text-sm transition-all ${
                        duration === d.minutes
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : 'border-neutral-300 bg-white hover:border-neutral-500'
                      }`}
                    >
                      {d.minutes} min · ${d.price}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">Select Date</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setWeekStart(addDays(weekStart, -7))}
                    className="rounded-md border border-neutral-200 p-1 hover:bg-neutral-100"
                    aria-label="Previous week"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    onClick={() => setWeekStart(addDays(weekStart, 7))}
                    className="rounded-md border border-neutral-200 p-1 hover:bg-neutral-100"
                    aria-label="Next week"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {weekDays.map((d) => {
                  const iso = toISODate(d);
                  const disabled = iso < todayISO();
                  const count = getAvailableSlots(
                    iso,
                    availability,
                    blockedDates,
                    bookings,
                    duration ?? 15,
                    profile?.buffer_minutes ?? 0
                  ).length;
                  return (
                    <button
                      key={iso}
                      disabled={disabled}
                      onClick={() => {
                        setDate(iso);
                        setSlot(null);
                      }}
                      className={`rounded-lg border px-1 py-2 text-center transition-all ${
                        date === iso
                          ? 'border-neutral-900 bg-neutral-900 text-white'
                          : disabled
                            ? 'border-transparent text-neutral-300'
                            : 'border-neutral-200 hover:border-neutral-500'
                      }`}
                    >
                      <span className="block text-[10px] uppercase opacity-70">
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className="block text-sm font-medium">{d.getDate()}</span>
                      {!disabled && (
                        <span className={`block text-[10px] ${date === iso ? 'opacity-70' : 'text-emerald-600'}`}>
                          {count > 0 ? `${count} open` : 'full'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {date && (
                <div className="mt-4">
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Available Times · {formatDate(date)}
                  </span>
                  {slots.length === 0 ? (
                    <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-500">
                      No open slots on this day. Try another date.
                    </p>
                  ) : (
                    <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                      {slots.map((s) => (
                        <button
                          key={s}
                          onClick={() => setSlot(s)}
                          className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-all ${
                            slot === s
                              ? 'border-neutral-900 bg-neutral-900 text-white'
                              : 'border-neutral-200 hover:border-neutral-500'
                          }`}
                        >
                          {formatTime(s)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <Button
                className="mt-5 w-full py-2.5"
                disabled={!date || !slot}
                onClick={() => setStep(2)}
              >
                Continue
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 rounded-lg bg-neutral-50 px-3.5 py-2.5 text-sm">
                <Clock size={14} className="text-neutral-500" />
                <span>
                  {date && formatDate(date)} · {slot && formatTime(slot)} · {duration} min
                  {price !== undefined && ` · $${price}`}
                </span>
              </div>
              <Field label="Full Name">
                <Input
                  value={form.visitor_name}
                  onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
                  placeholder="Jane Doe"
                />
              </Field>
              <Field label="Email Address">
                <Input
                  type="email"
                  value={form.visitor_email}
                  onChange={(e) => setForm({ ...form, visitor_email: e.target.value })}
                  placeholder="jane@example.com"
                />
              </Field>
              <Field label="Phone Number">
                <Input
                  type="tel"
                  value={form.visitor_phone}
                  onChange={(e) => setForm({ ...form, visitor_phone: e.target.value })}
                  placeholder="+1 555 000 1234"
                />
              </Field>
              <Field label="Booking Purpose (optional)">
                <Textarea
                  rows={2}
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  placeholder="What would you like to talk about?"
                />
              </Field>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex gap-2 pt-1">
                <Button variant="secondary" className="flex-1 py-2.5" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button className="flex-1 py-2.5" onClick={submit} disabled={saving}>
                  {saving ? <Spinner className="border-white/40 border-t-white" /> : 'Confirm Booking'}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
