'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, CalendarDays, Flag, Trash2, Send } from 'lucide-react';
import { ReportDialog } from '@/components/report-dialog';
import { DatePolls } from '@/components/date-polls';
import { ShareButton } from '@/components/share-button';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SITE_URL } from '@/lib/seo';

type Member = {
  id: string;
  display_name: string;
  suburb: string;
  avatar_url: string | null;
  role: string;
};
type Post = { id: number; body: string; created_at: string; author_name: string };
export type GroupDetailData = {
  group: {
    slug: string;
    name: string;
    description: string;
    category: string;
    suburb: string;
    visibility: string;
    owner_name: string;
  };
  members?: Member[];
  posts?: Post[];
  events: { slug: string; title: string; start_at: string; venue_text: string }[];
  isMember: boolean;
  isOwner: boolean;
  myRole: string | null;
  publicView: boolean;
  membersOnly?: boolean;
};

const POST_MAX = 1000;

export function GroupDetail({ initialData }: { initialData?: GroupDetailData }) {
  const { slug } = useParams<{ slug: string }>();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'about' | 'members' | 'posts' | 'events' | 'planning'>('about');
  const [post, setPost] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dateTexts, setDateTexts] = useState<Record<string, string>>({});

  const {
    data,
    isLoading,
    error: loadError,
  } = useQuery<GroupDetailData>({
    queryKey: ['group', slug],
    placeholderData: initialData,
    queryFn: async () => {
      const res = await fetch(`/api/groups/${slug}`);
      if (!res.ok) throw new Error('Could not load group');
      return res.json();
    },
  });

  useEffect(() => {
    if (!data?.events) return;
    const map: Record<string, string> = {};
    for (const e of data.events) {
      map[e.slug] = new Date(e.start_at).toLocaleDateString('en-AU', { dateStyle: 'medium' });
    }
    setDateTexts(map);
  }, [data]);

  const action = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await fetch(`/api/groups/${slug}`, {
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
      setPost('');
      setError(null);
      qc.invalidateQueries({ queryKey: ['group', slug] });
    },
    onError: (e) => setError(e.message),
  });

  if (isLoading) return <p className="text-gray-500">Loading…</p>;
  if (loadError || !data)
    return (
      <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">Could not load this group.</p>
    );

  const g = data.group;
  const shareUrl =
    typeof window === 'undefined' ? `${SITE_URL}/groups/${g.slug}` : window.location.href;
  const isOwner = data.isOwner;
  const isHelper = data.myRole === 'helper';
  const canModerate = isOwner || isHelper;

  const tabs = [
    { id: 'about' as const, label: 'About' },
    ...(data.publicView
      ? []
      : [{ id: 'members' as const, label: `Members (${data.members?.length ?? 0})` }]),
    ...(data.publicView ? [] : [{ id: 'posts' as const, label: 'Posts' }]),
    { id: 'events' as const, label: `Events (${data.events.length})` },
  ];

  return (
    <div>
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Groups', path: '/groups' },
          { name: g.name, path: `/groups/${g.slug}` },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{g.name}</h1>
      <div className="mt-2">
        <ShareButton url={shareUrl} title={g.name} />
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-600">
        {g.category && (
          <Link
            href={`/interests/${encodeURIComponent(g.category)}`}
            className="rounded-full bg-[#F7B32B]/25 px-2 py-0.5 font-semibold text-[#6b4e00]"
          >
            {g.category}
          </Link>
        )}
        <span className="flex items-center gap-1">
          <MapPin size={13} /> {g.suburb}
        </span>
        {g.visibility === 'members-only' && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
            Members only
          </span>
        )}
      </p>

      <div className="mt-4">
        {data.isOwner ? (
          <span className="rounded-full bg-[#0F6B5C]/10 px-4 py-2 text-sm font-bold text-[#0F6B5C]">
            You own this group
          </span>
        ) : data.isMember ? (
          <button
            onClick={() => action.mutate({ action: 'leave' })}
            className="rounded-full border-2 border-[#0F6B5C] px-5 py-2 text-sm font-bold text-[#0F6B5C]"
          >
            Leave group
          </button>
        ) : (
          <button
            onClick={() => action.mutate({ action: 'join' })}
            className="rounded-full bg-[#F7B32B] px-6 py-2.5 font-extrabold text-[#3a2c00]"
          >
            Join group
          </button>
        )}
      </div>

      {data.membersOnly && !data.isMember && (
        <p className="mt-4 rounded-xl bg-[#fffaf0] p-4 text-sm text-gray-700">
          This group is members-only. Join to see who is in it, read posts and see their events.
        </p>
      )}

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-[#eee2c8]">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 border-b-2 px-4 py-2 text-sm font-bold ${tab === t.id ? 'border-[#F7B32B] text-[#0F6B5C]' : 'border-transparent text-gray-500'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'about' && (
        <section className="mt-4">
          {g.description ? (
            <p className="text-gray-800">{g.description}</p>
          ) : (
            <p className="text-sm text-gray-500">No description yet.</p>
          )}
          <p className="mt-3 text-sm text-gray-600">Started by {g.owner_name}</p>
        </section>
      )}

      {tab === 'members' && !data.publicView && (
        <section className="mt-4">
          <ul className="flex flex-col gap-2">
            {(data.members ?? []).map((m) => {
              const roleLabel =
                m.role === 'owner' ? 'Owner' : m.role === 'helper' ? 'Helper' : 'Member';
              return (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eee2c8] p-3"
                >
                  <div>
                    <p className="font-semibold">
                      {m.display_name}{' '}
                      <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {roleLabel}
                      </span>
                    </p>
                    <p className="text-xs text-gray-500">{m.suburb}</p>
                  </div>
                  {isOwner && m.id !== g.owner_name && m.role !== 'owner' && (
                    <span className="flex gap-2">
                      <select
                        value={m.role}
                        onChange={(e) =>
                          action.mutate({ action: 'set-role', userId: m.id, role: e.target.value })
                        }
                        className="rounded-lg border border-gray-300 px-2 py-1 text-xs"
                        aria-label={`Role for ${m.display_name}`}
                      >
                        <option value="member">Member</option>
                        <option value="helper">Helper</option>
                      </select>
                      <button
                        onClick={() => {
                          if (confirm(`Remove ${m.display_name} from the group?`))
                            action.mutate({ action: 'remove-member', userId: m.id });
                        }}
                        className="flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-600"
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {tab === 'posts' && !data.publicView && (
        <section className="mt-4">
          {data.isMember && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (post.trim()) action.mutate({ action: 'post', body: post });
              }}
              className="flex flex-col gap-2"
            >
              <textarea
                value={post}
                onChange={(e) => setPost(e.target.value.slice(0, POST_MAX))}
                rows={3}
                maxLength={POST_MAX}
                placeholder="Share something with the group…"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">
                  {post.length}/{POST_MAX}
                </span>
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-full bg-[#F7B32B] px-4 py-2 font-bold text-[#3a2c00]"
                >
                  <Send size={14} /> Post
                </button>
              </div>
            </form>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          {(data.posts ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">No posts yet.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {(data.posts ?? []).map((p) => (
                <li key={p.id} className="rounded-xl border border-[#eee2c8] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F6B5C]">{p.author_name}</p>
                      <p className="text-sm text-gray-800">{p.body}</p>
                    </div>
                    <span className="flex shrink-0 gap-1">
                      {canModerate && (
                        <button
                          onClick={() => {
                            if (confirm('Remove this post?'))
                              action.mutate({ action: 'remove-post', postId: p.id });
                          }}
                          title="Remove post"
                          className="flex items-center gap-1 rounded-full border border-gray-300 px-2 py-1 text-xs text-gray-600"
                        >
                          <Trash2 size={11} /> Remove
                        </button>
                      )}
                      <ReportDialog
                        targetType="group_post"
                        targetId={String(p.id)}
                        label="Report"
                      />
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'events' && (
        <section className="mt-4">
          {data.events.length === 0 ? (
            <p className="text-sm text-gray-500">No upcoming events for this group yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.events.map((e) => (
                <li key={e.slug}>
                  <Link
                    href={`/events/${e.slug}`}
                    className="flex items-center gap-2 rounded-xl border border-[#eee2c8] p-3 hover:border-[#F7B32B]"
                  >
                    <CalendarDays size={16} className="text-[#F7B32B]" />
                    <span>
                      <span className="font-semibold">{e.title}</span>{' '}
                      <span className="text-sm text-gray-500">
                        · {dateTexts[e.slug] || ''} · {e.venue_text}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'planning' && !data.publicView && data.isMember && (
        <section className="mt-4">
          <DatePolls slug={slug} isOwner={isOwner} />
        </section>
      )}

      <p className="mt-6 text-sm text-gray-600">
        <Flag size={13} className="mr-1 inline text-[#0F6B5C]" />
        Something wrong with this group? Report it from the{' '}
        <Link href="/contact" className="underline">
          Contact page
        </Link>{' '}
        or the footer form.
      </p>
    </div>
  );
}
