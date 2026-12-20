'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, Users } from 'lucide-react';
import { PlacePicker, SearchBar } from '@/components/search';
import { GROUP_CATEGORIES } from '@/lib/constants';

export type Group = {
  slug: string;
  name: string;
  description: string;
  category: string;
  suburb: string;
  member_count: number;
  distance_km: number | null;
};

export type GroupsData = {
  total: number;
  page: number;
  pageSize: number;
  groups: Group[];
};

export function GroupsClient({
  initialData,
  initialQ,
  initialNear,
}: {
  initialData: GroupsData;
  initialQ: string;
  initialNear: string;
}) {
  const qc = useQueryClient();
  const [q, _setQ] = useState(initialQ);
  const [near, setNear] = useState(initialNear);
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('nearest');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: '',
    suburb: '',
    visibility: 'public',
  });
  const [createError, setCreateError] = useState<string | null>(null);

  const isInitialQuery =
    page === 1 && sort === 'nearest' && category === '' && q === initialQ && near === initialNear;

  const { data, isLoading, error } = useQuery<GroupsData>({
    queryKey: ['groups', q, near, category, sort, page],
    initialData: isInitialQuery ? initialData : undefined,
    queryFn: async () => {
      const res = await fetch(
        `/api/groups?q=${encodeURIComponent(q)}&near=${encodeURIComponent(near)}&category=${encodeURIComponent(category)}&sort=${sort}&page=${page}`
      );
      if (!res.ok) throw new Error('Could not load groups');
      return res.json();
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not create group');
      }
      return res.json();
    },
    onSuccess: (d) => {
      window.location.href = `/groups/${d.slug}`;
    },
    onError: (e) => setCreateError(e.message),
  });

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (data?.pageSize ?? 20)));

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Groups</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-4 py-2 text-sm font-bold text-[#0F6B5C]"
        >
          <Plus size={16} /> {showCreate ? 'Close' : 'Create a group'}
        </button>
      </div>

      <p className="mt-2 max-w-2xl text-gray-700">
        LocalHive groups are small, friendly circles built around one shared interest - walking,
        books, board games, gardening and more. Every group has a suburb, so you can see roughly how
        close it is before you join. Join one to see its members and posts, or start your own in
        under a minute. It is all free and for adults 18+. Prefer a one-off meet-up? Browse{' '}
        <Link
          href="/events"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          local events
        </Link>
        . Meet in public places, and read the{' '}
        <Link
          href="/safety"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          Safety Centre
        </Link>{' '}
        and{' '}
        <Link
          href="/guidelines"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          Community Guidelines
        </Link>
        .
      </p>

      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            create.mutate();
          }}
          className="mt-4 flex flex-col gap-3 rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4"
        >
          <p className="font-bold text-[#0F6B5C]">Create a group</p>
          {createError && (
            <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{createError}</p>
          )}
          <label className="text-sm font-semibold text-gray-700">
            Group name
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700">
            What is it about?
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">Choose one…</option>
              {GROUP_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <PlacePicker
            value={form.suburb}
            onChange={(v) => setForm({ ...form, suburb: v })}
            label="Suburb"
          />
          <label className="text-sm font-semibold text-gray-700">
            Who can see it?
            <select
              value={form.visibility}
              onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="public">Public — anyone can find it</option>
              <option value="members-only">Members only</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={create.isPending}
            className="self-start rounded-full bg-[#F7B32B] px-6 py-2.5 font-extrabold text-[#3a2c00] disabled:opacity-50"
          >
            {create.isPending ? 'Creating…' : 'Create group'}
          </button>
        </form>
      )}

      <div className="mt-4 flex flex-col gap-3">
        <SearchBar
          onSearch={() => {
            setPage(1);
            qc.invalidateQueries({ queryKey: ['groups'] });
          }}
          placeholder="Search groups"
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <PlacePicker
            value={near}
            onChange={(v) => {
              setNear(v);
              setPage(1);
            }}
            placeholder="Type a city, neighbourhood or postcode (e.g. London, Austin, Melbourne)"
          />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Category filter"
          >
            <option value="">All categories</option>
            {GROUP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Sort"
          >
            <option value="nearest">Nearest</option>
            <option value="az">A to Z</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold text-gray-700">
        {total} {total === 1 ? 'group' : 'groups'} found
      </p>
      {isLoading && <p className="mt-2 text-gray-500">Loading…</p>}
      {error && (
        <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          Could not load groups. Please try again.
        </p>
      )}
      {!isLoading && !error && total === 0 && (
        <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          No groups match yet. Create the first one with the button above.
        </p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {data?.groups?.map((g) => (
          <Link
            key={g.slug}
            href={`/groups/${g.slug}`}
            className="rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
          >
            <p className="font-bold text-[#0F6B5C]">{g.name}</p>
            {g.category && (
              <span className="mt-1 inline-block rounded-full bg-[#F7B32B]/25 px-2 py-0.5 text-xs font-semibold text-[#6b4e00]">
                {g.category}
              </span>
            )}
            <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
              <MapPin size={13} /> {g.suburb}
              {g.distance_km !== null && ` · about ${g.distance_km} km`}
            </p>
            <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
              <Users size={13} /> {g.member_count} member{g.member_count === 1 ? '' : 's'}
            </p>
          </Link>
        ))}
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
    </div>
  );
}
