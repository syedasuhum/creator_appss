import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Move, Plus, UserRound, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { PointerEvent } from 'react';
import { Button, Input, Spinner } from '@/components/ui';
import { useApp } from '@/lib/AppContext';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function ProfileSetupPage() {
  const { profile, saveProfile, completeProfileSetup } = useApp();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [imageError, setImageError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  useEffect(() => {
    if (!profile) return;
    const names = profile.full_name.trim().split(/\s+/).filter(Boolean);
    setFirstName(names[0] ?? '');
    setLastName(names.slice(1).join(' '));
    setUsername(profile.username ?? '');
    setAvatarUrl(profile.avatar_url);
  }, [profile]);

  if (!profile) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#f8f8f8]">
        <Spinner />
      </div>
    );
  }

  const displayName = [firstName, lastName].filter(Boolean).join(' ') || 'Your Name';
  const canContinue = Boolean(firstName.trim() && lastName.trim() && username.trim());

  const handleFile = (file: File) => {
    setImageError('');
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError('Upload a PNG, JPG, JPEG, or WEBP image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setImageError('Your image must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCropSource(reader.result as string);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const saveCrop = () => {
    if (!cropSource) return;
    const image = new Image();
    image.onload = () => {
      const outputSize = 640;
      const canvas = document.createElement('canvas');
      canvas.width = outputSize;
      canvas.height = outputSize;
      const context = canvas.getContext('2d');
      if (!context) return;
      const scale = Math.max(outputSize / image.width, outputSize / image.height) * zoom;
      const width = image.width * scale;
      const height = image.height * scale;
      const maxX = Math.max(0, (width - outputSize) / 2);
      const maxY = Math.max(0, (height - outputSize) / 2);
      const x = Math.min(Math.max(offset.x * 2, -maxX), maxX);
      const y = Math.min(Math.max(offset.y * 2, -maxY), maxY);
      context.drawImage(image, (outputSize - width) / 2 + x, (outputSize - height) / 2 + y, width, height);
      setAvatarUrl(canvas.toDataURL('image/jpeg', 0.9));
      setCropOpen(false);
      setCropSource(null);
    };
    image.src = cropSource;
  };

  const handleContinue = async () => {
    if (!canContinue) {
      setFormError('Complete your first name, last name, and username to continue.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await saveProfile({
        ...profile,
        full_name: displayName,
        username: username.trim().toLowerCase().replace(/\s+/g, '-'),
        avatar_url: avatarUrl,
      });
      completeProfileSetup();
    } catch {
      setFormError('Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startY: event.clientY, originX: offset.x, originY: offset.y };
  };

  const moveImage = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.originX + event.clientX - dragRef.current.startX,
      y: dragRef.current.originY + event.clientY - dragRef.current.startY,
    });
  };

  const stopDrag = () => {
    dragRef.current = null;
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-white/75 px-4 py-8 backdrop-blur-[8px]">
      <div className="w-full max-w-[360px] rounded-[14px] border border-[#e1e1e5] bg-white px-8 py-8 shadow-[0_14px_35px_rgba(28,28,36,0.12)] sm:px-8">
        <div className="text-center">
          <h1 className="text-[23px] font-semibold tracking-[-0.03em] text-[#373741]">Complete your profile</h1>
          <p className="mt-4 text-[13px] text-[#74747e]">This is how fans will see you.</p>
        </div>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative flex h-[72px] w-[72px] items-center justify-center overflow-visible rounded-full bg-[#d9d9da] transition-transform hover:scale-[1.03]"
            aria-label="Upload profile photo"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="h-full w-full rounded-full object-cover" />
            ) : (
              <UserRound size={37} strokeWidth={1.8} className="text-[#83838b]" />
            )}
            <span className="absolute -bottom-0.5 -right-0.5 flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[#353540] text-white shadow-sm">
              <Plus size={12} strokeWidth={2.5} />
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleFile(file);
              event.target.value = '';
            }}
          />
        </div>
        {imageError && <p className="mt-2 text-center text-[11px] text-red-600">{imageError}</p>}

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Input
            value={firstName}
            onChange={(event) => {
              setFirstName(event.target.value);
              setFormError('');
            }}
            placeholder="First name"
            className="h-[47px] rounded-[7px] border-[#dfdfe4] px-3 text-[13px] shadow-none placeholder:text-[#888892] focus:border-[#8b8b95] focus:ring-0"
          />
          <Input
            value={lastName}
            onChange={(event) => {
              setLastName(event.target.value);
              setFormError('');
            }}
            placeholder="Last name"
            className="h-[47px] rounded-[7px] border-[#dfdfe4] px-3 text-[13px] shadow-none placeholder:text-[#888892] focus:border-[#8b8b95] focus:ring-0"
          />
        </div>
        <label className="mt-5 block">
          <span className="mb-2 block text-[12px] font-medium text-[#5e5e69]">Username</span>
          <Input
            value={username}
            onChange={(event) => {
              setUsername(event.target.value.replace(/\s/g, '-'));
              setFormError('');
            }}
            placeholder="Choose a username"
            className="h-[47px] rounded-[7px] border-[#dfdfe4] px-3 text-[13px] shadow-none placeholder:text-[#888892] focus:border-[#8b8b95] focus:ring-0"
          />
        </label>
        <p className="mt-4 text-center text-[11px] text-[#85858e]">creators.app/{username.trim() || 'username'}</p>
        {formError && <p className="mt-3 text-center text-[12px] text-red-600">{formError}</p>}
        <Button
          disabled={!canContinue || saving}
          onClick={() => void handleContinue()}
          className="mt-5 h-[40px] w-full rounded-[7px] bg-[#dedee2] text-[13px] font-semibold text-[#a4a4ad] shadow-none hover:bg-[#d4d4d8] disabled:bg-[#dedee2] disabled:text-[#a4a4ad]"
        >
          {saving ? <Spinner className="border-[#b9b9be] border-t-[#88888f]" /> : 'Continue'}
        </Button>
      </div>

      {cropOpen && cropSource && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-white/78 px-4 py-6 backdrop-blur-[8px]">
          <div className="relative w-full max-w-[380px] rounded-[16px] bg-white px-7 pb-7 pt-8 shadow-[0_16px_40px_rgba(28,28,36,0.18)]">
            <button
              type="button"
              onClick={() => setCropOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1 text-[#9999a2] hover:bg-[#f5f5f6] hover:text-[#363641]"
              aria-label="Close crop dialog"
            >
              <X size={16} />
            </button>
            <h2 className="text-center text-[20px] font-semibold tracking-[-0.02em] text-[#373741]">Crop your photo</h2>
            <p className="mx-auto mt-3 max-w-[280px] text-center text-[12px] leading-4 text-[#777781]">
              For best results, use a PNG or JPG image at least 300 × 300px.
            </p>
            <div
              className="relative mt-4 h-[300px] cursor-move overflow-hidden rounded-[9px] bg-[#e9e9e8]"
              onPointerDown={startDrag}
              onPointerMove={moveImage}
              onPointerUp={stopDrag}
              onPointerCancel={stopDrag}
              style={{ touchAction: 'none' }}
            >
              <img
                src={cropSource}
                alt="Crop preview"
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                style={{ transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
              />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[232px] w-[232px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.28)]" />
              <Move size={17} className="pointer-events-none absolute bottom-3 right-3 text-white drop-shadow" />
            </div>
            <div className="mt-5 flex items-center gap-3">
              <ZoomOut size={15} className="text-[#777781]" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="flex-1 accent-[#373741]"
                aria-label="Zoom photo"
              />
              <ZoomIn size={15} className="text-[#777781]" />
              <ImageIcon size={15} className="ml-1 text-[#777781]" />
            </div>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCropOpen(false)}
                className="flex-1 rounded-[7px] py-2.5 text-[13px] font-medium text-[#555560] transition-colors hover:bg-[#f5f5f6]"
              >
                Cancel
              </button>
              <Button className="h-[40px] flex-1 rounded-[7px] text-[13px]" onClick={saveCrop}>
                Save Photo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
