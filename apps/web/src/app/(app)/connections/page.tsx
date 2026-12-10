'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, MessageCircle, Ban, Unlink, StickyNote } from 'lucide-react';

type Connection = {
  id: number;
  status: string;
  requester_id: string;
  receiver_id: string;
  note: string;
  other_id: string;
  other_name: string;
  other_suburb: string;
};

export default function ConnectionsPage() {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ connections: Connection[] }>({
    queryKey: ['connections'],
    queryFn: async () => {
      const res = await fetch('/api/connections');
      if (!res.ok) throw new Error('Could not load connections');
      return res.json();
    },
  });

  const respond = useMutation({
    mutationFn: async ({ connectionId, status }: { connectionId: number; status: string }) => {
      const res = await fetch('/api/connections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionId, status }),
      });
      if (!res.ok) throw new Error('Could not update');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections'] }),
    onError: (e) => setError(e.message),
  });

  const block = useMutation({
    mutationFn: async (blockedId: string) => {
      const res = await fetch('/api/blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockedId }),
      });
      if (!res.ok) throw new Error('Could not block');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections'] }),
    onError: (e) => setError(e.message),
  });

  const end = useMutation({
    mutationFn: async (otherId: string) => {
      const res = await fetch(`/api/connections?with=${otherId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not end connection');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections'] }),
    onError: (e) => setError(e.message),
  });

  const connections = data?.connections ?? [];
  const requestsIn = connections.filter(
    (c) => c.status === 'pending' && c.other_id !== c.requester_id
  );
  const accepted = connections.filter((c) => c.status === 'accepted');
  const sentPending = connections.filter(
    (c) => c.status === 'pending' && c.other_id === c.requester_id
  );

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Connections</h1>
      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {isLoading && <p className="mt-4 text-gray-500">Loading…</p>}

      <section className="mt-4">
        <h2 className="font-bold text-[#0F6B5C]">Requests received</h2>
        {requestsIn.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">No requests right now.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {requestsIn.map((c) => (
              <li key={c.id} className="rounded-xl border border-[#eee2c8] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    {c.other_name}{' '}
                    <span className="text-sm font-normal text-gray-500">· {c.other_suburb}</span>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <button
                      onClick={() => respond.mutate({ connectionId: c.id, status: 'accepted' })}
                      className="rounded-full bg-[#0F6B5C] px-4 py-1.5 text-sm font-bold text-white"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => respond.mutate({ connectionId: c.id, status: 'declined' })}
                      className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-600"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Block ${c.other_name}? You will not see each other on LocalHive.`
                          )
                        )
                          block.mutate(c.other_id);
                      }}
                      className="flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600"
                    >
                      <Ban size={12} /> Block
                    </button>
                  </span>
                </div>
                {c.note && (
                  <p className="mt-2 flex items-start gap-1 rounded-lg bg-[#fffaf0] p-2 text-sm text-gray-700">
                    <StickyNote size={13} className="mt-0.5 shrink-0 text-[#F7B32B]" /> {c.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6">
        <h2 className="font-bold text-[#0F6B5C]">My connections ({accepted.length})</h2>
        {accepted.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600">
            No connections yet. Find people on the{' '}
            <Link href="/people" className="font-semibold underline">
              People nearby
            </Link>{' '}
            page and send a request.
          </p>
        ) : (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {accepted.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#eee2c8] p-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{c.other_name}</p>
                  <p className="flex items-center gap-1 text-xs text-gray-500">
                    <MapPin size={11} /> {c.other_suburb}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/messages?with=${c.other_id}`}
                    className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-3 py-1.5 text-xs font-bold text-[#0F6B5C]"
                  >
                    <MessageCircle size={13} /> Message
                  </Link>
                  <button
                    onClick={() => {
                      if (confirm(`End your connection with ${c.other_name}?`))
                        end.mutate(c.other_id);
                    }}
                    title="End connection"
                    className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600"
                  >
                    <Unlink size={12} /> End
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6">
        <h2 className="font-bold text-[#0F6B5C]">Requests I sent ({sentPending.length})</h2>
        {sentPending.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">None.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1 text-sm text-gray-600">
            {sentPending.map((c) => (
              <li key={c.id}>Waiting on {c.other_name}…</li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 rounded-xl bg-[#fffaf0] p-4 text-sm text-gray-700">
        You can report or block anyone from inside a message thread. See the{' '}
        <Link href="/safety" className="font-semibold underline">
          Safety Centre
        </Link>{' '}
        for tips.
      </p>
    </div>
  );
}
