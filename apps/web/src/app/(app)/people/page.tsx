'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, UserPlus, Check, BadgeCheck, ShieldCheck } from 'lucide-react';
import { SearchBar, VoiceButton } from '@/components/search';
import { INTERESTS } from '@/lib/constants';

type Person = {
  id: string;
  display_name: string;
  suburb: string;
  avatar_url: string | null;
  interests: string[];
  distance_km: number | null;
  shared_count: number;
  verification_level: string;
};

const KM_FILTERS = [
  { v: 0, label: 'Any distance' },
  { v: 5, label: 'Within 5 km' },
  { v: 10, label: 'Within 10 km' },
  { v: 25, label: 'Within 25 km' },
  { v: 50, label: 'Within 50 km' },
];

export default function PeoplePage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [interest, setInterest] = useState('');
  const [maxKm, setMaxKm] = useState(0);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState('best');
  const [page, setPage] = useState(1);
  const [noteFor, setNoteFor] = useState<Person | null>(null);
  const [noteText, setNoteText] = useState('');

  const { data, isLoading, error } = useQuery<{
    total: number;
    page: number;
    pageSize: number;
    people: Person[];
  }>({
    queryKey: ['people', q, interest, maxKm, verifiedOnly, sort, page],
    queryFn: async () => {
      const res = await fetch(
        `/api/people?q=${encodeURIComponent(q)}&interest=${encodeURIComponent(interest)}&maxkm=${maxKm}&verified=${verifiedOnly ? '1' : '0'}&sort=${sort}&page=${page}`
      );
      if (!res.ok) throw new Error('Could not load people');
      return res.json();
    },
  });

  const connect = useMutation({
    mutationFn: async (args: { userId: string; note: string }) => {
      const res = await fetch('/api/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not send request');
      }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  });

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (data?.pageSize ?? 20)));

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">People nearby</h1>

      <p className="mt-2 max-w-2xl text-gray-700">
        People nearby shows LocalHive members who have chosen to be discoverable. You only ever see
        what they share: a display name, suburb, approximate distance and any interests you have in
        common - never an exact address or location. Send a connection request with a short note;
        chat opens only after they accept. Use the filters to narrow by interest, distance or
        verification, or browse{' '}
        <Link
          href="/groups"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          groups
        </Link>{' '}
        and{' '}
        <Link
          href="/events"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          events
        </Link>{' '}
        instead. Everyone is 18+; read the{' '}
        <Link
          href="/safety"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          Safety Centre
        </Link>{' '}
        before meeting in person.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <SearchBar
          onSearch={() => {
            setPage(1);
            qc.invalidateQueries({ queryKey: ['people'] });
          }}
          placeholder="Search by name or suburb"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <VoiceButton
            onText={(t) => {
              setQ(t);
              setPage(1);
            }}
          />
          <select
            value={interest}
            onChange={(e) => {
              setInterest(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Filter by interest"
          >
            <option value="">All interests</option>
            {INTERESTS.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
          <select
            value={maxKm}
            onChange={(e) => {
              setMaxKm(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Filter by distance"
          >
            {KM_FILTERS.map((k) => (
              <option key={k.v} value={k.v}>
                {k.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => {
                setVerifiedOnly(e.target.checked);
                setPage(1);
              }}
            />
            Verified only
          </label>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Sort"
          >
            <option value="best">Best match</option>
            <option value="nearest">Nearest</option>
            <option value="az">A to Z</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold text-gray-700">
        {total} {total === 1 ? 'person' : 'people'} found
      </p>

      {isLoading && <p className="mt-4 text-gray-500">Loading…</p>}
      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          Could not load people. Please try again.
        </p>
      )}

      {!isLoading && !error && total === 0 && (
        <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          No people match your search yet. Try a different interest or widen your filters.
        </p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {data?.people?.map((p) => {
          const shared = (p.interests ?? []).slice(0, 3);
          const justConnected =
            connect.isSuccess &&
            (connect.variables as { userId: string } | undefined)?.userId === p.id;
          const verified =
            p.verification_level === 'email-verified' || p.verification_level === 'reviewed';
          return (
            <div key={p.id} className="rounded-xl border border-[#eee2c8] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-bold text-[#0F6B5C]">
                    <span className="truncate">{p.display_name}</span>
                    {verified &&
                      (p.verification_level === 'reviewed' ? (
                        <ShieldCheck
                          size={15}
                          className="shrink-0 text-[#0F6B5C]"
                          aria-label="Reviewed by moderators"
                        />
                      ) : (
                        <BadgeCheck
                          size={15}
                          className="shrink-0 text-[#F7B32B]"
                          aria-label="Email verified"
                        />
                      ))}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-600">
                    <MapPin size={13} /> {p.suburb}
                    {p.distance_km !== null && (
                      <span className="text-gray-500"> · about {p.distance_km} km</span>
                    )}
                  </p>
                </div>
                {justConnected ? (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
                    <Check size={13} /> Request sent
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setNoteFor(p);
                      setNoteText('');
                    }}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-[#F7B32B] px-4 py-2 text-sm font-extrabold text-[#3a2c00]"
                  >
                    <UserPlus size={14} /> Connect
                  </button>
                )}
              </div>
              {shared.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {shared.map((i) => (
                    <span
                      key={i}
                      className="rounded-full bg-[#F7B32B]/30 px-2 py-0.5 text-xs font-semibold text-[#6b4e00]"
                    >
                      {i}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {pages > 1 && (
        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="Pages">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => setPage(n)}
              className={`h-9 w-9 rounded-full text-sm font-bold ${n === page ? 'bg-[#0F6B5C] text-white' : 'border border-gray-300 text-gray-700'}`}
            >
              {n}
            </button>
          ))}
        </nav>
      )}

      {noteFor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setNoteFor(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-bold text-[#0F6B5C]">Connect with {noteFor.display_name}</p>
            <p className="mt-1 text-xs text-gray-500">
              Add a short note (optional, up to 200 characters) so they know who you are.
            </p>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value.slice(0, 200))}
              rows={3}
              maxLength={200}
              placeholder="e.g. Hi! We are both in the walking group…"
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
            />
            <p className="mt-1 text-right text-xs text-gray-500">{noteText.length}/200</p>
            {connect.error && <p className="mt-1 text-sm text-red-600">{connect.error.message}</p>}
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => setNoteFor(null)}
                className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  connect.mutate(
                    { userId: noteFor.id, note: noteText },
                    { onSuccess: () => setNoteFor(null) }
                  )
                }
                disabled={connect.isPending}
                className="flex-1 rounded-full bg-[#F7B32B] px-4 py-2 text-sm font-extrabold text-[#3a2c00] disabled:opacity-50"
              >
                {connect.isPending ? 'Sending…' : 'Send request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
