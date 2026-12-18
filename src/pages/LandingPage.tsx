import { useEffect, useState } from 'react';
import { Calendar, Clock, Globe, MapPin, Play, BadgeCheck } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button } from '@/components/ui';
import { BookingModal } from '@/components/BookingModal';

interface Props {
  onAuthClick: () => void;
}

export function LandingPage({ onAuthClick }: Props) {
  const { profile, availability, blockedDates, bookings } = useApp();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!profile) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
      </div>
    );
  }

  const initials = profile.full_name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header
        className={`fixed top-0 z-40 w-full transition-all duration-300 ${
          scrolled ? 'bg-white/90 backdrop-blur border-b border-neutral-200' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900 text-white">
              <Play size={13} fill="currentColor" />
            </span>
            Creators.app
          </div>
          <div className="flex items-center gap-2">
             <div className="px-4 py-2 text-sm" onClick={onAuthClick}>
              Sign In
            </div>
            <Button className="px-4 py-2 text-sm" onClick={onAuthClick}>
              Join as a Creator
            </Button>
           
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="px-6 pt-32 pb-16">
        <div className="mx-auto max-w-5xl">
          <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
            <div className="h-40 bg-neutral-900 sm:h-52" />
            <div className="px-6 pb-8 sm:px-10">
              <div className="-mt-14 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-end gap-5">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name}
                      className="h-28 w-28 rounded-2xl border-4 border-white object-cover shadow-md"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl border-4 border-white bg-neutral-200 text-3xl font-semibold text-neutral-600 shadow-md">
                      {initials}
                    </div>
                  )}
                  <div className="pb-1">
                    <h1 className="flex items-center gap-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
                      {profile.full_name}
                      <BadgeCheck size={20} className="text-neutral-900" />
                    </h1>
                    <p className="text-sm text-neutral-500">{profile.headline}</p>
                  </div>
                </div>
                <Button className="px-6 py-3 text-sm" onClick={() => setBookingOpen(true)}>
                  <Calendar size={16} />
                  Book a Call
                </Button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-neutral-500">
                {profile.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} />
                    {profile.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Globe size={14} />
                  {profile.timezone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} />
                  {profile.buffer_minutes} min buffer between calls
                </span>
              </div>

              {profile.bio && <p className="mt-5 max-w-2xl leading-relaxed text-neutral-600">{profile.bio}</p>}

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {profile.call_durations.map((d) => (
                  <button
                    key={d.minutes}
                    onClick={() => setBookingOpen(true)}
                    className="group rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-left transition-all hover:border-neutral-900 hover:bg-white hover:shadow-sm"
                  >
                    <div className="text-sm font-semibold">{d.minutes} minutes</div>
                    <div className="mt-1 text-sm text-neutral-500 group-hover:text-neutral-900">${d.price} per call</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Availability strip */}
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Weekly Availability</h2>
              <ul className="mt-4 space-y-2 text-sm">
                {availability
                  .slice()
                  .sort((a, b) => (a.weekday === 0 ? 6 : a.weekday - 1) - (b.weekday === 0 ? 6 : b.weekday - 1))
                  .map((r) => (
                    <li key={r.weekday} className="flex items-center justify-between">
                      <span className="text-neutral-700">
                        {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][r.weekday]}
                      </span>
                      <span className={r.is_active ? 'text-neutral-900' : 'text-neutral-300 line-through'}>
                        {r.is_active
                          ? r.slots.map((s) => `${s.start}–${s.end}`).join(', ') || 'Available'
                          : 'Unavailable'}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Next Openings</h2>
              <p className="mt-4 text-sm leading-relaxed text-neutral-600">
                Pick a duration, choose from open time slots, and lock in your call in under a minute.
                Blocked days and booked times are hidden automatically.
              </p>
              <Button className="mt-5 w-full py-2.5 text-sm" onClick={() => setBookingOpen(true)}>
                Check Available Times
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-200 py-8 text-center text-xs text-neutral-400">
        Powered by Creators.app — one creator, unlimited conversations.
      </footer>

      <BookingModal open={bookingOpen} onClose={() => setBookingOpen(false)} />
    </div>
  );
}
