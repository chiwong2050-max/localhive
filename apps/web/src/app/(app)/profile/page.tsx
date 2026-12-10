'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Save, Pause, Play, Trash2, Eye, ArrowLeft } from 'lucide-react';
import { PlacePicker } from '@/components/search';
import { RequestReviewSection } from '@/components/request-review';
import { SuspendedBanner } from '@/components/suspended-banner';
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

export default function ProfilePage() {
  const qc = useQueryClient();
  const { form, setForm, data, loaded } = useProfileForm();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pausedNotice, setPausedNotice] = useState(false);
  const save = useSaveProfile();

  if (!loaded) return <p className="text-gray-500">Loading…</p>;

  if (!data?.user) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">My profile</h1>
        <p className="mt-3 text-gray-700">
          Please{' '}
          <Link href="/account/signin" className="font-semibold underline">
            sign in
          </Link>{' '}
          to see your profile.
        </p>
      </div>
    );
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const isPaused = data.profile?.is_paused ?? false;

  const pause = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_paused: !isPaused }),
      });
      if (!res.ok) throw new Error('Could not change pause setting');
      return res.json();
    },
    onSuccess: () => {
      setPausedNotice(true);
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  const deleteAccount = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/profile', { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete your account');
      return res.json();
    },
    onSuccess: () => {
      window.location.href = '/';
    },
  });

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">My profile and settings</h1>
      <p className="mt-1 text-sm text-gray-600">
        Signed in as {data.user.name} · {data.user.email} ·{' '}
        {data.user.emailVerified ? 'Email verified' : 'Email not yet verified'}
      </p>

      {isPaused && (
        <p className="mt-3 rounded-lg bg-[#fffaf0] p-3 text-sm text-gray-700">
          Your profile is paused. Nobody can see you right now. Press &ldquo;Un-pause&rdquo; below
          when you are ready to rejoin.
        </p>
      )}
      <SuspendedBanner profile={data.profile} />
      {pausedNotice && (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Done — your pause setting has changed.
        </p>
      )}
      {save.isSuccess && !pausedNotice && (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">Saved.</p>
      )}
      {save.error && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{save.error}</p>
      )}

      {!editing ? (
        <>
          <div className="mt-4">
            <ProfilePreview form={form} />
          </div>
          <button
            onClick={() => setEditing(true)}
            className="mt-4 rounded-full bg-[#F7B32B] px-8 py-3 font-extrabold text-[#3a2c00]"
          >
            Edit my profile
          </button>
        </>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-4 rounded-xl border border-[#eee2c8] p-4">
            <h2 className="font-bold text-[#0F6B5C]">Your details</h2>
            <label className="text-sm font-semibold text-gray-700">
              First name or nickname
              <input
                value={form.display_name}
                onChange={(e) => set({ display_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
              />
            </label>
            <label className="text-sm font-semibold text-gray-700">
              Short bio
              <textarea
                value={form.bio}
                onChange={(e) => set({ bio: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
              />
              <span className="mt-1 block text-xs font-normal text-gray-500">
                Keep it friendly. Do not include your address, phone number or workplace.
              </span>
            </label>
            <PhotoPicker url={form.avatar_url} onChange={(url) => set({ avatar_url: url })} />
            <PlacePicker
              value={form.suburb}
              onChange={(v) => set({ suburb: v })}
              label="Your suburb"
            />
            <InterestPicker
              selected={form.interests}
              onChange={(next) => set({ interests: next })}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#eee2c8] p-4">
            <h2 className="flex items-center gap-2 font-bold text-[#0F6B5C]">
              <Shield size={18} /> Privacy and safety
            </h2>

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
                      name="vis-edit"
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
              <p className="text-sm font-semibold text-gray-700">
                How far away can people find me?
              </p>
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
          </div>

          <div className="rounded-xl border-2 border-dashed border-[#F7B32B] bg-[#fffaf0] p-4">
            <ProfilePreview form={form} />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-5 py-2 font-bold text-[#0F6B5C]"
            >
              <ArrowLeft size={16} /> Done editing
            </button>
            <button
              onClick={() => save.mutate(form)}
              disabled={save.isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F7B32B] px-6 py-3 font-extrabold text-[#3a2c00] disabled:opacity-50"
            >
              <Save size={18} /> {save.isPending ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      )}

      <section className="mt-8 flex flex-col gap-3 rounded-xl border border-gray-200 p-4">
        <h2 className="font-bold text-gray-700">Verification</h2>
        <p className="text-sm text-gray-700">
          Your current level:{' '}
          <strong>
            {data.profile?.verification_level === 'reviewed'
              ? 'Reviewed'
              : data.profile?.verification_level === 'email-verified'
                ? 'Email verified'
                : 'New'}
          </strong>
          {data.profile?.verification_level === 'new' &&
            ' Confirm your email to move up to Email verified.'}
        </p>
        <p className="text-xs text-gray-500">
          Badges are small and honest: &ldquo;Email verified&rdquo; means you confirmed your email;
          &ldquo;Reviewed&rdquo; means an admin looked at your profile and approved it. There is no
          score and no identity check.
        </p>
        <RequestReviewSection level={data.profile?.verification_level ?? 'new'} />
      </section>

      <section className="mt-8 flex flex-col gap-3 rounded-xl border border-gray-200 p-4">
        <h2 className="font-bold text-gray-700">Pause or delete</h2>
        <button
          onClick={() => pause.mutate()}
          disabled={pause.isPending}
          className="flex items-center gap-2 self-start rounded-full border-2 border-[#0F6B5C] px-5 py-2 text-sm font-bold text-[#0F6B5C] disabled:opacity-50"
        >
          {isPaused ? <Play size={15} /> : <Pause size={15} />}
          {isPaused ? 'Un-pause my profile' : 'Pause my profile (hide me temporarily)'}
        </button>
        <p className="text-xs text-gray-500">
          Pausing hides you from People nearby and search. Your connections and groups stay as they
          are.
        </p>

        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-2 self-start rounded-full border border-red-300 px-5 py-2 text-sm font-semibold text-red-600"
          >
            <Trash2 size={15} /> Delete my account and data
          </button>
        ) : (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-bold text-red-700">This cannot be undone.</p>
            <p className="mt-1 text-sm text-red-700">
              Deleting removes your profile, messages, connections, groups and event RSVPs for good.
              Type <strong>DELETE</strong> below to confirm.
            </p>
            <input
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder="Type DELETE"
              className="mt-2 w-full rounded-lg border border-red-300 px-3 py-2 text-base"
            />
            {deleteError && <p className="mt-1 text-sm text-red-600">{deleteError}</p>}
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => {
                  if (deleteText !== 'DELETE') {
                    setDeleteError('Please type DELETE exactly to confirm.');
                    return;
                  }
                  setDeleteError(null);
                  deleteAccount.mutate();
                }}
                disabled={deleteAccount.isPending}
                className="rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {deleteAccount.isPending ? 'Deleting…' : 'Delete forever'}
              </button>
              <button
                onClick={() => {
                  setConfirmDelete(false);
                  setDeleteText('');
                  setDeleteError(null);
                }}
                className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      <p className="mt-6 text-xs text-gray-500">
        <Eye size={12} className="mr-1 inline" /> The preview card above shows exactly what other
        members see — nothing more. Your email, exact address and exact location are never shown.
      </p>
    </div>
  );
}
