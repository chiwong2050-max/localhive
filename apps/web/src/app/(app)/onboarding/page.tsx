'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Heart, Shield, ArrowLeft, ArrowRight } from 'lucide-react';
import { PlacePicker } from '@/components/search';
import {
  PhotoPicker,
  InterestPicker,
  ProfilePreview,
  useProfileForm,
  useSaveProfile,
  KM_OPTIONS,
  VISIBILITY_HELP,
  KM_HELP,
} from '@/components/profile-form';

export default function OnboardingPage() {
  const router = useRouter();
  const { form, setForm, loaded } = useProfileForm();
  const [step, setStep] = useState(1);
  const save = useSaveProfile(() => {
    router.push('/people');
  });

  if (!loaded) return <p className="text-gray-500">Loading…</p>;

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Set up your profile</h1>
      <p className="mt-1 text-sm text-gray-600">
        Step {step} of 3 —{' '}
        {step === 1
          ? 'your name and bio'
          : step === 2
            ? 'your area and interests'
            : 'your privacy choices'}
      </p>

      {save.error && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{save.error}</p>
      )}

      {step === 1 && (
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-[#eee2c8] p-4">
          <div className="flex items-center gap-2 font-bold text-[#0F6B5C]">
            <UserPlus size={20} /> Your name and bio
          </div>
          <label className="text-sm font-semibold text-gray-700">
            First name or nickname
            <input
              value={form.display_name}
              onChange={(e) => set({ display_name: e.target.value })}
              placeholder="e.g. Sam"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
            />
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Use your real first name or a friendly nickname. Your email stays private.
            </span>
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Short bio (optional)
            <textarea
              value={form.bio}
              onChange={(e) => set({ bio: e.target.value })}
              rows={3}
              placeholder="A sentence or two about you and what you enjoy…"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
            />
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Keep it friendly. Do not include your address, phone number or workplace.
            </span>
          </label>
          <PhotoPicker url={form.avatar_url} onChange={(url) => set({ avatar_url: url })} />
          <button
            onClick={() => {
              if (!form.display_name.trim()) {
                save.setError('Please add your name to continue.');
                return;
              }
              save.setError(null);
              setStep(2);
            }}
            className="flex items-center justify-center gap-2 rounded-full bg-[#F7B32B] px-6 py-3 font-extrabold text-[#3a2c00]"
          >
            Next <ArrowRight size={18} />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-[#eee2c8] p-4">
          <div className="flex items-center gap-2 font-bold text-[#0F6B5C]">
            <Heart size={20} /> Your area and interests
          </div>
          <PlacePicker
            value={form.suburb}
            onChange={(v) => set({ suburb: v })}
            label="Your suburb"
          />
          <p className="text-xs text-gray-500">
            We use your suburb only to work out approximate distances. Your exact location is never
            shown.
          </p>
          <InterestPicker selected={form.interests} onChange={(next) => set({ interests: next })} />
          <div className="flex gap-2">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-5 py-2 font-bold text-[#0F6B5C]"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <button
              onClick={() => {
                if (!form.suburb.trim()) {
                  save.setError('Please pick your suburb to continue.');
                  return;
                }
                if (form.interests.length === 0) {
                  save.setError('Please pick at least one interest so people can find you.');
                  return;
                }
                save.setError(null);
                setStep(3);
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F7B32B] px-6 py-3 font-extrabold text-[#3a2c00]"
            >
              Next <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-[#eee2c8] p-4">
          <div className="flex items-center gap-2 font-bold text-[#0F6B5C]">
            <Shield size={20} /> Your privacy choices
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-700">Who can see me?</p>
            <div className="mt-2 flex flex-col gap-2">
              {[
                { v: 'everyone', label: 'Everyone on LocalHive' },
                { v: 'connections', label: 'Only my connections' },
                { v: 'hidden', label: 'Hidden (nobody)' },
              ].map((o) => (
                <label
                  key={o.v}
                  className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm"
                >
                  <input
                    type="radio"
                    name="vis"
                    checked={form.profile_visibility === o.v}
                    onChange={() => set({ profile_visibility: o.v })}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-semibold">{o.label}</span>
                    <span className="block text-xs text-gray-500">{VISIBILITY_HELP[o.v]}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-700">How far away can people find me?</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {KM_OPTIONS.map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => set({ max_visibility_km: km })}
                  className={`rounded-lg border px-2 py-2 text-sm font-bold ${form.max_visibility_km === km ? 'border-[#0F6B5C] bg-[#0F6B5C] text-white' : 'border-gray-300 text-gray-700'}`}
                >
                  {km} km
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-gray-500">{KM_HELP[form.max_visibility_km]}</p>
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm">
            <input
              type="checkbox"
              checked={form.show_distance}
              onChange={(e) => set({ show_distance: e.target.checked })}
              className="mt-1"
            />
            <span>
              <span className="font-semibold">Show my approximate distance</span>
              <span className="block text-xs text-gray-500">
                Shows &ldquo;about 3 km&rdquo; next to your suburb. Rounded to the nearest km —
                never an exact location.
              </span>
            </span>
          </label>

          <ProfilePreview form={form} />

          <div className="flex gap-2">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-5 py-2 font-bold text-[#0F6B5C]"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <button
              onClick={() => save.mutate(form)}
              disabled={save.isPending}
              className="flex-1 rounded-full bg-[#F7B32B] px-6 py-3 font-extrabold text-[#3a2c00] disabled:opacity-50"
            >
              {save.isPending ? 'Saving…' : 'Finish and find people'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
