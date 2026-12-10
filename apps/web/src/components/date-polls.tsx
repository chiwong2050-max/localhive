'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Vote, CalendarPlus, CheckCircle2 } from 'lucide-react';

type PollOption = { id: number; option_date: string; votes: number };
type Poll = {
  id: number;
  title: string;
  status: string;
  winning_option_id: number | null;
  options: PollOption[];
};

/** Date-picker poll for group planning: members vote, the owner picks the winner. */
export function DatePolls({ slug, isOwner }: { slug: string; isOwner: boolean }) {
  const qc = useQueryClient();
  const [dates, setDates] = useState<string[]>(['', '']);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const { data } = useQuery<{ polls: Poll[] }>({
    queryKey: ['polls', slug],
    queryFn: async () => {
      const res = await fetch(`/api/groups/${slug}/polls`);
      if (!res.ok) return { polls: [] };
      return res.json();
    },
  });

  const act = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await fetch(`/api/groups/${slug}/polls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Action failed');
      }
      return res.json();
    },
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ['polls', slug] });
    },
    onError: (e) => setError(e.message),
  });

  const setDate = (i: number, v: string) => setDates((d) => d.map((x, j) => (j === i ? v : x)));

  const polls = data?.polls ?? [];

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {created && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Event created!{' '}
          <a href={`/events/${created}`} className="font-semibold underline">
            View it
          </a>
          .
        </p>
      )}

      {isOwner && (
        <div className="rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
          <p className="flex items-center gap-1 font-bold text-[#0F6B5C]">
            <Vote size={16} /> Start a date poll
          </p>
          <label className="mt-2 block text-sm font-semibold text-gray-700">
            What are you planning?
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Monthly catch-up"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
            />
          </label>
          <p className="mt-2 text-sm font-semibold text-gray-700">Date options (2 to 5)</p>
          {dates.map((d, i) => (
            <input
              key={i}
              type="datetime-local"
              value={d}
              onChange={(e) => setDate(i, e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
            />
          ))}
          <div className="mt-2 flex gap-2">
            {dates.length < 5 && (
              <button
                onClick={() => setDates([...dates, ''])}
                className="rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600"
              >
                Add another date
              </button>
            )}
            {dates.length > 2 && (
              <button
                onClick={() => setDates(dates.slice(0, -1))}
                className="rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600"
              >
                Remove last
              </button>
            )}
          </div>
          <button
            onClick={() => {
              const filled = dates.filter(Boolean);
              if (filled.length < 2) {
                setError('Please fill in at least 2 dates.');
                return;
              }
              act.mutate({ action: 'create-poll', title, dates: filled });
              setTitle('');
              setDates(['', '']);
            }}
            disabled={act.isPending}
            className="mt-3 rounded-full bg-[#F7B32B] px-5 py-2 text-sm font-extrabold text-[#3a2c00] disabled:opacity-50"
          >
            Create poll
          </button>
        </div>
      )}

      {polls.length === 0 && <p className="text-sm text-gray-500">No polls yet.</p>}

      {polls.map((poll) => {
        const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
        const closed = poll.status === 'closed';
        return (
          <div key={poll.id} className="rounded-xl border border-[#eee2c8] p-4">
            <p className="font-bold text-[#0F6B5C]">{poll.title || 'Date poll'}</p>
            <p className="text-xs text-gray-500">
              {closed ? 'Closed' : 'Open'} · {totalVotes} vote{totalVotes === 1 ? '' : 's'}
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {poll.options.map((o) => {
                const isWinner = poll.winning_option_id === o.id;
                const label = new Date(o.option_date).toLocaleString('en-AU', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                return (
                  <li
                    key={o.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg p-2 text-sm ${isWinner ? 'bg-[#F7B32B]/20' : 'bg-gray-50'}`}
                  >
                    <span>
                      {label}{' '}
                      <span className="text-gray-500">
                        · {o.votes} vote{o.votes === 1 ? '' : 's'}
                      </span>
                      {isWinner && (
                        <CheckCircle2 size={14} className="ml-1 inline text-[#0F6B5C]" />
                      )}
                    </span>
                    <span className="flex gap-1">
                      {!closed && (
                        <button
                          onClick={() => act.mutate({ action: 'vote', optionId: o.id })}
                          className="rounded-full border-2 border-[#0F6B5C] px-3 py-1 text-xs font-bold text-[#0F6B5C]"
                        >
                          Vote
                        </button>
                      )}
                      {isOwner && !closed && (
                        <button
                          onClick={() => act.mutate({ action: 'pick-winner', optionId: o.id })}
                          className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600"
                        >
                          Pick this
                        </button>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {isOwner && closed && poll.winning_option_id && (
              <button
                onClick={() =>
                  act.mutate(
                    { action: 'create-event-from-poll', pollId: poll.id, title: poll.title },
                    { onSuccess: (d) => setCreated((d as { slug: string }).slug) }
                  )
                }
                className="mt-2 flex items-center gap-1 rounded-full bg-[#0F6B5C] px-4 py-2 text-sm font-bold text-white"
              >
                <CalendarPlus size={14} /> Create the event
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
