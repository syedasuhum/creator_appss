import { useRef, useState } from 'react';
import { Camera, Crop, Save, Trash2, ZoomIn, ZoomOut, Move } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button, Field, Input, Modal, Textarea } from '@/components/ui';
import { TIMEZONES } from '@/lib/time';
import type { CreatorProfile } from '@/lib/types';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function ProfilePage() {
  const { profile, saveProfile } = useApp();
  const [draft, setDraft] = useState<CreatorProfile | null>(profile);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [imgError, setImgError] = useState('');
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!draft) return null;

  const update = (patch: Partial<CreatorProfile>) => {
    setDraft({ ...draft, ...patch });
    setSaved(false);
  };

  const handleFile = (file: File) => {
    setImgError('');
    if (!ALLOWED.includes(file.type)) {
      setImgError('Please upload a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setImgError('Image is larger than 5 MB. Please choose a smaller file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const applyCrop = () => {
    if (!cropSrc) return;
    const img = new Image();
    img.onload = () => {
      const size = 480;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const scale = Math.max(size / img.width, size / img.height) * zoom;
      const w = img.width * scale;
      const h = img.height * scale;
      const maxOffX = Math.max(0, (w - size) / 2);
      const maxOffY = Math.max(0, (h - size) / 2);
      const ox = Math.min(Math.max(offset.x, -maxOffX), maxOffX);
      const oy = Math.min(Math.max(offset.y, -maxOffY), maxOffY);
      ctx.drawImage(img, (size - w) / 2 + ox, (size - h) / 2 + oy, w, h);
      update({ avatar_url: canvas.toDataURL('image/jpeg', 0.9) });
      setCropOpen(false);
      setCropSrc(null);
    };
    img.src = cropSrc;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveProfile(draft);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
      <p className="mt-1 text-sm text-neutral-500">This is what visitors see on your public page.</p>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-5">
          {draft.avatar_url ? (
            <img src={draft.avatar_url} alt="Profile" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-200 text-xl font-semibold text-neutral-500">
              {draft.full_name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
                e.target.value = '';
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" className="px-4 py-2 text-sm" onClick={() => fileRef.current?.click()}>
                <Camera size={14} />
                Upload Image
              </Button>
              {draft.avatar_url && (
                <>
                  <Button
                    variant="secondary"
                    className="px-4 py-2 text-sm"
                    onClick={() => {
                      setCropSrc(draft.avatar_url);
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                      setCropOpen(true);
                    }}
                  >
                    <Crop size={14} />
                    Crop
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    onClick={() => update({ avatar_url: null })}
                  >
                    <Trash2 size={14} />
                    Remove
                  </Button>
                </>
              )}
            </div>
            <p className="mt-2 text-xs text-neutral-400">JPG, JPEG, PNG or WEBP · max 5 MB</p>
          </div>
        </div>
        {imgError && <p className="mt-3 text-sm text-red-600">{imgError}</p>}

        <div className="mt-6 space-y-4">
          <Field label="Full Name">
            <Input value={draft.full_name} onChange={(e) => update({ full_name: e.target.value })} />
          </Field>
          <Field label="Headline">
            <Input
              value={draft.headline}
              onChange={(e) => update({ headline: e.target.value })}
              placeholder="e.g. Design Mentor & Indie Hacker"
            />
          </Field>
          <Field label="Bio">
            <Textarea rows={4} value={draft.bio} onChange={(e) => update({ bio: e.target.value })} />
          </Field>
          <Field label="Location">
            <Input
              value={draft.location}
              onChange={(e) => update({ location: e.target.value })}
              placeholder="e.g. San Francisco, USA"
            />
          </Field>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <Button onClick={handleSave} disabled={saving}>
            <Save size={15} />
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
          {saved && <span className="text-sm text-emerald-600">Profile saved.</span>}
        </div>
      </div>

      <Modal open={cropOpen} onClose={() => setCropOpen(false)} maxWidth="max-w-md">
        <h2 className="text-lg font-semibold">Crop Image</h2>
        <p className="mt-1 text-xs text-neutral-500">Zoom and drag to position your photo in the circle.</p>
        <div
          className="relative mx-auto mt-4 h-64 w-64 cursor-move overflow-hidden rounded-full border border-neutral-200 bg-neutral-100"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = { startX: e.clientX, startY: e.clientY, origX: offset.x, origY: offset.y };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            setOffset({
              x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
              y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
            });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
        >
          {cropSrc && (
            <img
              src={cropSrc}
              alt="Crop preview"
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
              style={{
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              }}
            />
          )}
          <Move size={16} className="pointer-events-none absolute bottom-2 right-2 text-white/80 drop-shadow" />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <ZoomOut size={16} className="text-neutral-400" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-neutral-900"
          />
          <ZoomIn size={16} className="text-neutral-400" />
        </div>
        <div className="mt-5 flex gap-2">
          <Button variant="secondary" className="flex-1 py-2.5" onClick={() => setCropOpen(false)}>
            Cancel
          </Button>
          <Button className="flex-1 py-2.5" onClick={applyCrop}>
            Save Crop
          </Button>
        </div>
      </Modal>
    </div>
  );
}
