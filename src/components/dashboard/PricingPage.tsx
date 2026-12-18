import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button } from '@/components/ui';
import type { CallDuration } from '@/lib/types';

export function PricingPage() {
  const { profile, saveProfile } = useApp();
  const [durations, setDurations] = useState<CallDuration[]>(profile?.call_durations ?? []);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) setDurations(profile.call_durations);
  }, [profile]);

  const update = (i: number, patch: Partial<CallDuration>) => {
    setSaved(false);
    setDurations((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  };

  const handleSave = async () => {
    const clean = durations.filter((d) => d.minutes > 0);
    if (clean.length === 0) {
      setError('Add at least one call duration.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await saveProfile({ ...profile!, call_durations: clean });
      setDurations(clean);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight">Pricing</h1>
      <p className="mt-1 text-sm text-neutral-500">Choose the call lengths and prices visitors can pick from.</p>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6">
        <div className="space-y-3">
          {durations.map((d, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3">
              <div>
                <span className="block text-xs font-medium uppercase tracking-wide text-neutral-400">Minutes</span>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={d.minutes}
                  onChange={(e) => update(i, { minutes: Number(e.target.value) })}
                  className="w-20 rounded-md border border-neutral-300 px-2 py-1.5 text-sm focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <span className="block text-xs font-medium uppercase tracking-wide text-neutral-400">Price (USD)</span>
                <input
                  type="number"
                  min={0}
                  value={d.price}
                  onChange={(e) => update(i, { price: Number(e.target.value) })}
                  className="w-24 rounded-md border border-neutral-300 px-2 py-1.5 text-sm focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div className="ml-auto flex items-center gap-1">
                <span className="text-sm text-neutral-400">${d.price} per call</span>
                <button
                  onClick={() => {
                    setSaved(false);
                    setDurations((prev) => prev.filter((_, idx) => idx !== i));
                  }}
                  className="rounded-md p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Remove option"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={() => {
            setSaved(false);
            setDurations((prev) => [...prev, { minutes: 30, price: 50 }]);
          }}
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-neutral-600 hover:text-neutral-900"
        >
          <Plus size={14} />
          Add call length
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex items-center gap-3">
          <Button onClick={handleSave} disabled={saving}>
            <Save size={15} />
            {saving ? 'Saving…' : 'Save Pricing'}
          </Button>
          {saved && <span className="text-sm text-emerald-600">Pricing saved.</span>}
        </div>
      </div>
    </div>
  );
}
