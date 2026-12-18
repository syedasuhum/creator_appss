
import { useApp } from '@/lib/AppContext';
import {
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  HeartHandshake,
  Sparkles,
} from 'lucide-react';
import type { PageId } from '@/components/Dashboard';

export function DashboardHome({
  onNavigate,
}: {
  onNavigate: (id: PageId) => void;
}) {
  const { profile, availability, blockedDates } = useApp();

  const activeDays = availability.filter(
    (a) => a.is_active
  ).length;

  const hasPricing = profile?.call_durations?.some(
    (d) => d.price > 0
  );

  return (
    <div className="min-h-screen bg-white">

      {/* Page Heading */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
          Bookings
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Get booked for 1:1 calls by fans and brands.
        </p>
      </div>

      {/* Hero Banner */}
      <section className="relative min-h-[245px] overflow-hidden rounded-2xl bg-[#171719] px-8 py-9 text-white md:px-9">

        {/* Background Circles */}
        <div className="pointer-events-none absolute -right-5 -top-32 h-[430px] w-[430px] rounded-full border border-white/[0.07]" />
        <div className="pointer-events-none absolute right-12 -top-16 h-[320px] w-[320px] rounded-full border border-white/[0.07]" />
        <div className="pointer-events-none absolute right-24 top-4 h-[220px] w-[220px] rounded-full border border-white/[0.08]" />

        <div className="relative z-10 grid items-center gap-8 md:grid-cols-[1fr_300px]">

          {/* Hero Content */}
          <div>
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-400">
              Bookings · 1:1 Calls
            </p>

            <h2 className="max-w-[520px] text-3xl font-semibold leading-tight tracking-tight md:text-[34px]">
              Get paid for your time,
              <br />
              and let brands come to you
            </h2>

            <p className="mt-3 max-w-[490px] text-xs leading-6 text-neutral-300">
              Fans book paid video or voice calls with you.
              Brands book calls to talk collabs. You set the
              hours and prices — and approve every request.
            </p>

            <button
              onClick={() => onNavigate('availability')}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-200"
            >
              Set up bookings
              <ArrowUpRight size={15} />
            </button>

            <p className="mt-3 text-[10px] text-neutral-500">
              Takes about 3 minutes. Nothing goes live until you share your link.
            </p>
          </div>

          {/* Booking Preview */}
          <div className="relative hidden h-[190px] items-center justify-center md:flex">

            <div className="absolute h-52 w-52 rounded-full border border-white/[0.08]" />
            <div className="absolute h-40 w-40 rounded-full border border-white/[0.08]" />
            <div className="absolute h-28 w-28 rounded-full border border-white/[0.08]" />

            <div className="relative z-10 w-[235px] rotate-[3deg] rounded-xl bg-white p-3 text-neutral-900 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 text-[9px] font-bold">
                    P
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold">
                      Priya Sharma
                    </p>
                    <p className="text-[8px] text-neutral-500">
                      Video · 30 min · Thu 4:00 PM
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold">₹1,500</span>
              </div>

              <div className="mt-3 flex gap-2">
                <button className="flex-1 rounded-md border border-neutral-200 py-1.5 text-[9px] font-medium">
                  Decline
                </button>
                <button className="flex-1 rounded-md bg-neutral-900 py-1.5 text-[9px] font-medium text-white">
                  Accept
                </button>
              </div>
            </div>

            <div className="absolute bottom-0 right-2 rounded-full bg-white px-3 py-1.5 text-[9px] font-medium text-neutral-900">
              ♡ Nike wants a collab call
            </div>
          </div>
        </div>
      </section>

      {/* Getting Started */}
      <section className="mt-3 overflow-hidden rounded-2xl border border-neutral-200">

        {/* Section Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-500">
            Get started · 2 steps + 2 optional
          </p>

          <div className="flex items-center gap-2">
            <div className="h-1 w-9 rounded-full bg-neutral-200">
              <div
                className="h-1 rounded-full bg-neutral-900"
                style={{
                  width: `${
                    (Number(activeDays > 0) +
                      Number(hasPricing)) * 50
                  }%`,
                }}
              />
            </div>
            <span className="text-[9px] text-neutral-500">
              {Number(activeDays > 0) + Number(hasPricing)} of 2 done
            </span>
          </div>
        </div>

        {/* Setup Cards */}
        <div className="grid divide-y divide-neutral-200 md:grid-cols-2 md:divide-x md:divide-y-0">

          {/* Step 1 */}
          <div className="p-5">
            <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-md bg-neutral-100 text-xs font-semibold text-neutral-700">
              {activeDays > 0 ? (
                <Check size={15} />
              ) : (
                '1'
              )}
            </div>

            <h3 className="text-sm font-semibold text-neutral-900">
              Set your hours & prices
            </h3>

            <p className="mt-1 max-w-sm text-xs leading-5 text-neutral-500">
              Pick when people can book you and what each call
              costs — all on one page.
            </p>

            <button
              onClick={() => onNavigate('availability')}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-2 text-[10px] font-medium text-white transition hover:bg-neutral-700"
            >
              <CalendarDays size={12} />
              Set hours & prices
            </button>

            <p className="mt-2 text-[10px] text-neutral-400">
              {activeDays} active days · {blockedDates.length} blocked dates
            </p>
          </div>

          {/* Step 2 */}
          <div className="p-5">
            <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-md bg-neutral-100 text-xs font-semibold text-neutral-700">
              2
            </div>

            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">
                Let AI take brand calls
              </h3>
              <span className="rounded-full border border-neutral-200 px-2 py-0.5 text-[9px] text-neutral-500">
                Optional
              </span>
            </div>

            <p className="mt-1 max-w-sm text-xs leading-5 text-neutral-500">
              Your AI agent talks in your voice, finds out budget
              and timeline, and sends you a summary.
            </p>

            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-900"
            >
              <Sparkles size={12} />
              Explore AI calls
              <ArrowRight size={11} />
            </button>
          </div>

        </div>
      </section>

      {/* Optional Additional Information */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">

        <button
          onClick={() => onNavigate('availability')}
          className="group flex items-center justify-between rounded-xl border border-neutral-200 p-4 text-left transition hover:border-neutral-900"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-100">
              <Clock size={17} />
            </div>
            <div>
              <p className="text-xs font-semibold">
                Manage availability
              </p>
              <p className="mt-1 text-[10px] text-neutral-500">
                Update your available hours
              </p>
            </div>
          </div>
          <ChevronRight
            size={16}
            className="text-neutral-400 transition group-hover:translate-x-1"
          />
        </button>

        <button
          onClick={() => onNavigate('pricing')}
          className="group flex items-center justify-between rounded-xl border border-neutral-200 p-4 text-left transition hover:border-neutral-900"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-100">
              <HeartHandshake size={17} />
            </div>
            <div>
              <p className="text-xs font-semibold">
                Update pricing
              </p>
              <p className="mt-1 text-[10px] text-neutral-500">
                Manage your call prices
              </p>
            </div>
          </div>
          <ChevronRight
            size={16}
            className="text-neutral-400 transition group-hover:translate-x-1"
          />
        </button>

      </div>
    </div>
  );
}
