import { useState } from 'react';
import { CalendarClock, Check, Mail, Phone, X } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Badge, Button, Input, Modal } from '@/components/ui';
import { rescheduleBooking, updateBookingStatus } from '@/lib/db';
import { formatDate, formatTime, getAvailableSlots, todayISO } from '@/lib/time';
import type { Booking, BookingStatus } from '@/lib/types';

const FILTERS: Array<{ id: 'all' | BookingStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'rejected', label: 'Rejected' },
];

export function BookingsPage() {
  const { bookings, profile, availability, blockedDates, refreshBookings } = useApp();
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [detail, setDetail] = useState<Booking | null>(null);
  const [reschedule, setReschedule] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const setStatus = async (b: Booking, status: BookingStatus) => {
    setBusy(true);
    try {
      await updateBookingStatus(b.id, status);
      await refreshBookings();
      setDetail(null);
    } finally {
      setBusy(false);
    }
  };

  const openReschedule = (b: Booking) => {
    setReschedule(b);
    setNewDate(b.booking_date);
    setNewTime(b.start_time.slice(0, 5));
    setError('');
  };

  const submitReschedule = async () => {
    if (!reschedule || !newDate || !newTime) return;
    const free = getAvailableSlots(
      newDate,
      availability,
      blockedDates.filter((d) => d !== newDate),
      bookings.filter((b) => b.id !== reschedule.id),
      reschedule.duration_minutes,
      profile?.buffer_minutes ?? 0
    );
    if (!free.includes(newTime)) {
      setError('That time is not free for this duration. Pick another slot.');
      return;
    }
    setBusy(true);
    try {
      await rescheduleBooking(reschedule.id, newDate, newTime);
      await refreshBookings();
      setReschedule(null);
      setDetail(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
      <p className="mt-1 text-sm text-neutral-500">Review requests, manage calls and keep your calendar clean.</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              filter === f.id
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-500'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-neutral-500">No bookings in this view.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {filtered.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <button className="text-left" onClick={() => setDetail(b)}>
                  <p className="text-sm font-medium hover:underline">{b.visitor_name}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {formatDate(b.booking_date)} · {formatTime(b.start_time.slice(0, 5))} · {b.duration_minutes} min
                  </p>
                </button>
                <div className="flex items-center gap-2">
                  <Badge status={b.status} />
                  {b.status === 'pending' && (
                    <>
                      <Button className="px-3 py-1.5 text-xs" disabled={busy} onClick={() => setStatus(b, 'accepted')}>
                        <Check size={13} />
                        Accept
                      </Button>
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={busy} onClick={() => setStatus(b, 'rejected')}>
                        <X size={13} />
                        Reject
                      </Button>
                    </>
                  )}
                  {b.status === 'accepted' && b.booking_date >= todayISO() && (
                    <>
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={busy} onClick={() => openReschedule(b)}>
                        <CalendarClock size={13} />
                        Reschedule
                      </Button>
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={busy} onClick={() => setStatus(b, 'cancelled')}>
                        Cancel
                      </Button>
                      <Button className="px-3 py-1.5 text-xs" disabled={busy} onClick={() => setStatus(b, 'completed')}>
                        Mark Completed
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Visitor details modal */}
      <Modal open={!!detail} onClose={() => setDetail(null)}>
        {detail && (
          <div>
            <h2 className="text-lg font-semibold">{detail.visitor_name}</h2>
            <div className="mt-1"><Badge status={detail.status} /></div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5">
                <Mail size={15} className="text-neutral-400" />
                <a href={`mailto:${detail.visitor_email}`} className="text-neutral-700 hover:underline">
                  {detail.visitor_email}
                </a>
              </div>
              {detail.visitor_phone && (
                <div className="flex items-center gap-2.5">
                  <Phone size={15} className="text-neutral-400" />
                  <span className="text-neutral-700">{detail.visitor_phone}</span>
                </div>
              )}
              <div className="pt-2 text-neutral-700">
                <dt className="text-xs font-medium uppercase tracking-wide text-neutral-400">Call</dt>
                <dd>
                  {formatDate(detail.booking_date)} · {formatTime(detail.start_time.slice(0, 5))} ·{' '}
                  {detail.duration_minutes} min
                </dd>
              </div>
              {detail.purpose && (
                <div className="pt-2 text-neutral-700">
                  <dt className="text-xs font-medium uppercase tracking-wide text-neutral-400">Purpose</dt>
                  <dd className="mt-1 leading-relaxed">{detail.purpose}</dd>
                </div>
              )}
            </dl>
            <div className="mt-6 flex flex-wrap gap-2">
              {detail.status === 'pending' && (
                <>
                  <Button className="flex-1 py-2" disabled={busy} onClick={() => setStatus(detail, 'accepted')}>
                    Accept
                  </Button>
                  <Button variant="secondary" className="flex-1 py-2" disabled={busy} onClick={() => setStatus(detail, 'rejected')}>
                    Reject
                  </Button>
                </>
              )}
              {detail.status === 'accepted' && (
                <>
                  <Button variant="secondary" className="flex-1 py-2" onClick={() => openReschedule(detail)}>
                    Reschedule
                  </Button>
                  <Button className="flex-1 py-2" disabled={busy} onClick={() => setStatus(detail, 'completed')}>
                    Mark Completed
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reschedule modal */}
      <Modal open={!!reschedule} onClose={() => setReschedule(null)}>
        {reschedule && (
          <div>
            <h2 className="text-lg font-semibold">Reschedule Call</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {reschedule.visitor_name} · {reschedule.duration_minutes} min call
            </p>
            <div className="mt-4 space-y-3">
              <Input type="date" min={todayISO()} value={newDate} onChange={(e) => setNewDate(e.target.value)} />
              <select
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              >
                <option value="">Select a time</option>
                {newDate &&
                  getAvailableSlots(
                    newDate,
                    availability,
                    blockedDates.filter((d) => d !== newDate),
                    bookings.filter((b) => b.id !== reschedule.id),
                    reschedule.duration_minutes,
                    profile?.buffer_minutes ?? 0
                  ).map((s) => (
                    <option key={s} value={s}>
                      {formatTime(s)}
                    </option>
                  ))}
              </select>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex gap-2 pt-1">
                <Button variant="secondary" className="flex-1 py-2.5" onClick={() => setReschedule(null)}>
                  Cancel
                </Button>
                <Button className="flex-1 py-2.5" disabled={busy || !newDate || !newTime} onClick={submitReschedule}>
                  Confirm New Time
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
