import { useMemo } from 'react';
import { useApp } from '@/lib/AppContext';
import { formatDate } from '@/lib/time';

export function EarningsPage() {
  const { bookings, profile } = useApp();

  const rows = useMemo(
    () =>
      bookings
        .filter((b) => b.status === 'completed' || b.status === 'accepted')
        .map((b) => ({
          ...b,
          amount: profile?.call_durations.find((d) => d.minutes === b.duration_minutes)?.price ?? 0,
        }))
        .sort((a, b) => (a.booking_date < b.booking_date ? 1 : -1)),
    [bookings, profile]
  );

  const total = rows.reduce((s, r) => s + r.amount, 0);
  const thisMonth = rows
    .filter((r) => r.booking_date.slice(0, 7) === new Date().toISOString().slice(0, 7))
    .reduce((s, r) => s + r.amount, 0);
  const completed = rows.filter((r) => r.status === 'completed').length;

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Earnings</h1>
      <p className="mt-1 text-sm text-neutral-500">Revenue from your accepted and completed calls.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">Total Earnings</span>
          <p className="mt-2 text-2xl font-semibold">${total}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">This Month</span>
          <p className="mt-2 text-2xl font-semibold">${thisMonth}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">Paid Calls</span>
          <p className="mt-2 text-2xl font-semibold">{completed}</p>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <h2 className="border-b border-neutral-200 px-5 py-4 font-semibold">Earnings by Call</h2>
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-neutral-500">
            No accepted or completed calls yet. Earnings appear here once calls are confirmed.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-left text-xs uppercase tracking-wide text-neutral-400">
                <th className="px-5 py-2.5 font-medium">Visitor</th>
                <th className="px-5 py-2.5 font-medium">Date</th>
                <th className="px-5 py-2.5 font-medium">Duration</th>
                <th className="px-5 py-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-3 font-medium">{r.visitor_name}</td>
                  <td className="px-5 py-3 text-neutral-500">{formatDate(r.booking_date)}</td>
                  <td className="px-5 py-3 text-neutral-500">{r.duration_minutes} min</td>
                  <td className="px-5 py-3 text-right font-medium">${r.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
