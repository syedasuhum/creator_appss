import { useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button, Field, Input } from '@/components/ui';
import { TIMEZONES } from '@/lib/time';

export function SettingsPage() {
  const { profile, saveProfile } = useApp();
  const [timezone, setTimezone] = useState(profile?.timezone ?? 'UTC');
  const [buffer, setBuffer] = useState(profile?.buffer_minutes ?? 10);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveProfile({ ...profile!, timezone, buffer_minutes: buffer });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-neutral-500">Global preferences for your booking page.</p>

      <div className="mt-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <Field label="Timezone" hint="Shown to visitors so they book in your local time.">
          <select
            value={timezone}
            onChange={(e) => {
              setTimezone(e.target.value);
              setSaved(false);
            }}
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Buffer Time" hint="Extra breathing room kept free before and after each call.">
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={120}
              value={buffer}
              onChange={(e) => {
                setBuffer(Math.max(0, Number(e.target.value)));
                setSaved(false);
              }}
              className="w-24"
            />
            <span className="text-sm text-neutral-500">minutes</span>
          </div>
        </Field>
        <div className="flex items-center gap-3 border-t border-neutral-100 pt-4">
          <Button onClick={handleSave} disabled={saving}>
            <Save size={15} />
            {saving ? 'Saving…' : 'Save Settings'}
          </Button>
          {saved && <span className="text-sm text-emerald-600">Settings saved.</span>}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6 text-sm">
        <h2 className="font-semibold">Account</h2>
        <p className="mt-2 leading-relaxed text-neutral-500">
          You are the only account on this app. Visitors never sign up — they book directly from your public page.
        </p>
      </div>
    </div>
  );
}
