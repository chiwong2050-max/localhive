'use client';

import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ShieldAlert, Send } from 'lucide-react';

type SuspensionInfo = {
  is_suspended: boolean;
  suspension_reason: string | null;
  suspended_until: string | null;
};

/** Shown when a member is suspended: plain message + appeal form. */
export function SuspendedBanner({ profile }: { profile: SuspensionInfo | null }) {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [untilLabel, setUntilLabel] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.suspended_until) {
      setUntilLabel(
        new Date(profile.suspended_until).toLocaleDateString('en-AU', { dateStyle: 'long' })
      );
    } else {
      setUntilLabel(null);
    }
  }, [profile?.suspended_until]);

  const appeal = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/reports', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not send appeal');
      }
      return res.json();
    },
    onSuccess: () => {
      setSent(true);
      setError(null);
    },
    onError: (e) => setError(e.message),
  });

  if (!profile?.is_suspended) return null;

  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
      <p className="flex items-center gap-2 font-bold text-red-700">
        <ShieldAlert size={18} /> Your account is suspended
      </p>
      <p className="mt-2 text-sm text-red-700">
        {untilLabel
          ? `Your account is suspended until ${untilLabel}.`
          : 'Your account is suspended permanently.'}{' '}
        {profile.suspension_reason ? `Reason given: ${profile.suspension_reason}.` : ''}
      </p>
      <p className="mt-1 text-sm text-red-700">
        You cannot post, message or RSVP while suspended. If you think this is a mistake, you can
        appeal below — a different moderator will read it.
      </p>
      {sent ? (
        <p className="mt-3 rounded-lg bg-white p-3 text-sm text-green-800">
          Your appeal has been sent. A moderator will read it and reply inside the app.
        </p>
      ) : (
        <div className="mt-3">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
            rows={3}
            maxLength={2000}
            placeholder="Tell us why you think this suspension is a mistake…"
            className="w-full rounded-lg border border-red-300 px-3 py-2 text-base"
          />
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
          <button
            onClick={() => appeal.mutate()}
            disabled={!message.trim() || appeal.isPending}
            className="mt-2 flex items-center gap-1 rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            <Send size={14} /> {appeal.isPending ? 'Sending…' : 'Send appeal'}
          </button>
        </div>
      )}
    </div>
  );
}
