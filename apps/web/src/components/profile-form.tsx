'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Camera, Search, X, Eye } from 'lucide-react';
import { PlacePicker } from '@/components/search';
import { INTERESTS, MAX_INTERESTS } from '@/lib/constants';
import useUpload from '@/utils/useUpload';

export type ProfileFormState = {
  display_name: string;
  bio: string;
  suburb: string;
  avatar_url: string | null;
  interests: string[];
  profile_visibility: string;
  max_visibility_km: number;
  show_distance: boolean;
};

export const EMPTY_FORM: ProfileFormState = {
  display_name: '',
  bio: '',
  suburb: '',
  avatar_url: null,
  interests: [],
  profile_visibility: 'everyone',
  max_visibility_km: 50,
  show_distance: true,
};

const KM_OPTIONS = [5, 10, 25, 50];

const VISIBILITY_HELP: Record<string, string> = {
  everyone: 'Anyone on LocalHive can find you in People nearby and see your profile.',
  connections: 'Only people you are connected with can see your profile. Others will not find you.',
  hidden: 'Nobody can see your profile. You can still browse quietly and change this back later.',
};

const KM_HELP: Record<number, string> = {
  5: 'Only people within about 5 km of your suburb can find you. Very local.',
  10: 'People within about 10 km — your suburb and the ones next door.',
  25: 'People within about 25 km — your wider area or township.',
  50: 'People within about 50 km — a broad area, good for regional areas.',
};

/** Resize an image file to a small square JPEG and return it as a File. */
async function resizeImage(file: File, maxSide = 400): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process image');
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.85)
  );
  if (!blob) throw new Error('Could not process image');
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}

/** Photo picker with client-side resize and a 2 MB limit. */
export function PhotoPicker({
  url,
  onChange,
}: {
  url: string | null;
  onChange: (url: string | null) => void;
}) {
  const [upload, { loading }] = useUpload();
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG or PNG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError(
        'That photo is over 2 MB. Please pick a smaller one — we shrink photos automatically, but the original must be under 2 MB.'
      );
      return;
    }
    try {
      const resized = await resizeImage(file);
      const result = await upload({ file: resized });
      if ('error' in result && result.error) {
        setError(result.error);
        return;
      }
      if ('url' in result && result.url) onChange(result.url);
    } catch {
      setError('Could not process that photo. Please try a different one.');
    }
  };

  return (
    <div>
      <p className="text-sm font-semibold text-gray-700">Photo (optional)</p>
      <div className="mt-2 flex items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Your profile photo" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <Camera size={22} />
          </span>
        )}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="rounded-full border-2 border-[#0F6B5C] px-4 py-1.5 text-sm font-bold text-[#0F6B5C] disabled:opacity-50"
          >
            {loading ? 'Uploading…' : url ? 'Change photo' : 'Add photo'}
          </button>
          {url && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="flex items-center gap-1 self-start text-xs text-gray-500 underline"
            >
              <X size={12} /> Remove photo
            </button>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pick(f);
          e.target.value = '';
        }}
      />
      <p className="mt-1 text-xs text-gray-500">
        JPG or PNG, up to 2 MB. We automatically resize it to a small square. A friendly photo helps
        people recognise you, but it is not required.
      </p>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Interest picker with a search box. Up to 12. */
export function InterestPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const visible = INTERESTS.filter((i) => i.toLowerCase().includes(search.toLowerCase()));

  const toggle = (i: string) => {
    if (selected.includes(i)) {
      onChange(selected.filter((x) => x !== i));
    } else if (selected.length < MAX_INTERESTS) {
      onChange([...selected, i]);
    }
  };

  return (
    <div>
      <p className="text-sm font-semibold text-gray-700">
        Interests — pick up to {MAX_INTERESTS}{' '}
        <span className="font-normal text-gray-500">({selected.length} picked)</span>
      </p>
      <div className="relative mt-2">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search interests, e.g. walking"
          className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-base"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {visible.map((i) => {
          const on = selected.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              className={`rounded-full border px-3 py-1 text-sm ${on ? 'border-[#0F6B5C] bg-[#0F6B5C] text-white' : 'border-gray-300 text-gray-700'}`}
            >
              {i}
            </button>
          );
        })}
        {visible.length === 0 && (
          <p className="text-sm text-gray-500">No interests match &ldquo;{search}&rdquo;.</p>
        )}
      </div>
      {selected.length >= MAX_INTERESTS && (
        <p className="mt-2 text-xs text-gray-500">
          You have picked the maximum of {MAX_INTERESTS}. Remove one to add another.
        </p>
      )}
    </div>
  );
}

/** Live preview card: shows exactly what other members see. */
export function ProfilePreview({ form }: { form: ProfileFormState }) {
  const initials = (form.display_name || '?').slice(0, 1).toUpperCase();
  const distanceLabel = form.show_distance ? 'about 3 km' : null;
  return (
    <div className="rounded-xl border-2 border-dashed border-[#F7B32B] bg-[#fffaf0] p-4">
      <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#0F6B5C]">
        <Eye size={13} /> What others see
      </p>
      <div className="mt-3 flex items-start gap-3">
        {form.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={form.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0F6B5C] text-lg font-extrabold text-white">
            {initials}
          </span>
        )}
        <div>
          <p className="font-bold text-[#0F6B5C]">{form.display_name || 'Your name'}</p>
          <p className="flex items-center gap-1 text-sm text-gray-600">
            <MapPin size={13} /> {form.suburb || 'Your suburb'}
            {distanceLabel && <span className="text-gray-500"> · {distanceLabel}</span>}
          </p>
        </div>
      </div>
      {form.bio && <p className="mt-2 text-sm text-gray-800">{form.bio}</p>}
      {form.interests.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {form.interests.map((i) => (
            <span
              key={i}
              className="rounded-full bg-[#F7B32B]/25 px-2 py-0.5 text-xs font-semibold text-[#6b4e00]"
            >
              {i}
            </span>
          ))}
        </div>
      )}
      {form.profile_visibility === 'hidden' && (
        <p className="mt-2 text-xs text-gray-500">
          Your profile is hidden — nobody will see this card until you unhide it.
        </p>
      )}
      <p className="mt-3 text-xs text-gray-500">
        No email, no exact address, no exact location — ever.
      </p>
    </div>
  );
}

/** Shared hook that loads the profile into form state. */
export function useProfileForm() {
  const [form, setForm] = useState<ProfileFormState>(EMPTY_FORM);
  const [loaded, setLoaded] = useState(false);

  const { data } = useQuery<{
    user: { id: string; email: string; name: string; emailVerified: boolean } | null;
    profile: {
      display_name: string;
      bio: string;
      avatar_url: string | null;
      suburb: string;
      interests: string[];
      profile_visibility: string;
      max_visibility_km: number;
      show_distance: boolean;
      is_paused: boolean;
      verification_level: string;
      is_suspended: boolean;
      suspension_reason: string | null;
      suspended_until: string | null;
    } | null;
  }>({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetch('/api/profile');
      if (!res.ok) return { user: null, profile: null };
      return res.json();
    },
  });

  useEffect(() => {
    if (data?.profile && !loaded) {
      const p = data.profile;
      setForm({
        display_name: p.display_name || data.user?.name || '',
        bio: p.bio || '',
        suburb: p.suburb || '',
        avatar_url: p.avatar_url ?? null,
        interests: p.interests || [],
        profile_visibility: p.profile_visibility || 'everyone',
        max_visibility_km: KM_OPTIONS.includes(p.max_visibility_km) ? p.max_visibility_km : 50,
        show_distance: p.show_distance !== false,
      });
      setLoaded(true);
    } else if (data && !data.profile && !loaded && data.user) {
      setForm((f) => ({ ...f, display_name: data.user!.name || '' }));
      setLoaded(true);
    }
  }, [data, loaded]);

  return { form, setForm, data, loaded };
}

/** Save mutation shared by wizard and settings. */
export function useSaveProfile(onDone?: (profile: unknown) => void) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: async (form: ProfileFormState) => {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not save your profile');
      }
      return res.json();
    },
    onSuccess: (d) => {
      setError(null);
      qc.invalidateQueries({ queryKey: ['profile'] });
      onDone?.(d.profile);
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Something went wrong'),
  });
  return { ...mutation, error, setError };
}

export { KM_OPTIONS, VISIBILITY_HELP, KM_HELP };
