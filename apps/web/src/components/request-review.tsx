'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Building2, Send } from 'lucide-react';

/** "Request review" button + Organisation label request, with honest wording. */
export function RequestReviewSection({ level }: { level: string }) {
  const qc = useQueryClient();
  const [orgNote, setOrgNote] = useState('');
  const [showOrg, setShowOrg] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data } = useQuery<{ requests: { kind: string; status: string }[] }>({
    queryKey: ['review-requests'],
    queryFn: async () => {
      const res = await fetch('/api/review-requests');
      if (!res.ok) return { requests: [] };
      return res.json();
    },
  });

  const request = useMutation({
    mutationFn: async (body: { kind: string; note: string }) => {
      const res = await fetch('/api/review-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not send request');
      }
      return res.json();
    },
    onSuccess: (d, vars) => {
      setError(null);
      setDone(vars.kind === 'organisation' ? 'Organisation label requested.' : 'Review requested.');
      qc.invalidateQueries({ queryKey: ['review-requests'] });
    },
    onError: (e) => {
      setDone(null);
      setError(e.message);
    },
  });

  const pendingProfile = (data?.requests ?? []).some(
    (r) => r.kind === 'profile' && r.status === 'pending'
  );
  const pendingOrg = (data?.requests ?? []).some(
    (r) => r.kind === 'organisation' && r.status === 'pending'
  );

  return (
    <div className="flex flex-col gap-3">
      {done && <p className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{done}</p>}
      {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{error}</p>}

      {level !== 'reviewed' && (
        <div>
          {pendingProfile ? (
            <p className="text-sm text-gray-600">
              A review is already pending — an admin will look at it soon.
            </p>
          ) : (
            <>
              <p className="text-xs text-gray-500">
                An admin will look at your profile and, if it looks genuine, mark it Reviewed.
              </p>
              <button
                onClick={() => request.mutate({ kind: 'profile', note: orgNote })}
                disabled={request.isPending}
                className="mt-1 flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-4 py-1.5 text-sm font-bold text-[#0F6B5C] disabled:opacity-50"
              >
                <BadgeCheck size={14} /> {request.isPending ? 'Sending…' : 'Request review'}
              </button>
            </>
          )}
        </div>
      )}

      <div>
        {pendingOrg ? (
          <p className="text-sm text-gray-600">Your Organisation label request is pending.</p>
        ) : showOrg ? (
          <div className="rounded-lg bg-[#fffaf0] p-3">
            <p className="text-sm font-semibold text-gray-700">
              Tell the admins about your organisation
            </p>
            <textarea
              value={orgNote}
              onChange={(e) => setOrgNote(e.target.value.slice(0, 500))}
              rows={3}
              maxLength={500}
              placeholder="e.g. We are a local neighbourhood house running free community events."
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
            />
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => setShowOrg(false)}
                className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => request.mutate({ kind: 'organisation', note: orgNote })}
                disabled={request.isPending}
                className="flex items-center gap-1 rounded-full bg-[#F7B32B] px-4 py-1.5 text-sm font-extrabold text-[#3a2c00] disabled:opacity-50"
              >
                <Send size={13} /> Send request
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowOrg(true)}
            className="flex items-center gap-1 self-start rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-700"
          >
            <Building2 size={14} /> Ask for an &ldquo;Organisation&rdquo; label
          </button>
        )}
      </div>
    </div>
  );
}
