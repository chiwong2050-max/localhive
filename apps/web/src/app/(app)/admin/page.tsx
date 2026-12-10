'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Download,
  ShieldCheck,
  Flag,
  MessageSquare,
  Users,
  CalendarDays,
  Users2,
  FileText,
} from 'lucide-react';
import { PAGE_SIZE } from '@/lib/constants';
import { SetupAdminButton } from '@/components/setup-admin-button';

type Stats = {
  members: number;
  newThisWeek: number;
  suspended: number;
  groups: number;
  eventsUpcoming: number;
  reportsOpen: number;
  feedbackUnread: number;
};
type Row = Record<string, unknown>;

const VIEWS = [
  { id: 'members', label: 'Members', icon: Users, adminOnly: true },
  { id: 'groups', label: 'Groups', icon: Users2, adminOnly: false },
  { id: 'events', label: 'Events', icon: CalendarDays, adminOnly: false },
  { id: 'reports', label: 'Reports', icon: Flag, adminOnly: false },
  { id: 'feedback', label: 'Feedback', icon: MessageSquare, adminOnly: false },
  { id: 'audit', label: 'Audit log', icon: FileText, adminOnly: true },
];

export default function AdminPage() {
  const qc = useQueryClient();
  const [view, setView] = useState('stats');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { data: statsData, error: statsError } = useQuery<{
    authorised: boolean;
    role?: string;
    stats?: Stats;
  }>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await fetch('/api/admin?view=stats');
      if (!res.ok) return { authorised: false };
      return res.json();
    },
  });

  const { data: tableData, isLoading } = useQuery<{ total: number; rows: Row[] }>({
    queryKey: ['admin-table', view, q, page],
    queryFn: async () => {
      const res = await fetch(`/api/admin?view=${view}&q=${encodeURIComponent(q)}&page=${page}`);
      if (!res.ok) throw new Error('Could not load');
      return res.json();
    },
    enabled: view !== 'stats' && view !== 'feedback',
  });

  const { data: feedbackData } = useQuery<{ rows: Row[] }>({
    queryKey: ['admin-feedback'],
    queryFn: async () => {
      const res = await fetch('/api/admin?view=feedback');
      if (!res.ok) return { rows: [] };
      return res.json();
    },
    enabled: view === 'feedback',
  });

  const act = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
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
      setSelected([]);
      qc.invalidateQueries({ queryKey: ['admin-table', view] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      qc.invalidateQueries({ queryKey: ['admin-feedback'] });
    },
    onError: (e) => setError(e.message),
  });

  if (statsError || statsData?.authorised === false) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Admin dashboard</h1>
        <p className="mt-3 text-gray-700">This area is for moderators and admins only.</p>
        <SetupAdminButton />
      </div>
    );
  }

  const isAdmin = statsData?.role === 'admin';
  const stats = statsData?.stats;
  const rows = tableData?.rows ?? [];
  const total = tableData?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Admin dashboard</h1>
      <p className="mt-1 text-sm text-gray-600">Signed in as {statsData?.role}</p>

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Members', value: stats?.members ?? 0 },
          { label: 'New this week', value: stats?.newThisWeek ?? 0 },
          { label: 'Suspended', value: stats?.suspended ?? 0 },
          { label: 'Groups', value: stats?.groups ?? 0 },
          { label: 'Events upcoming', value: stats?.eventsUpcoming ?? 0 },
          { label: 'Reports open', value: stats?.reportsOpen ?? 0 },
          { label: 'Feedback unread', value: stats?.feedbackUnread ?? 0 },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-[#eee2c8] p-3 text-center">
            <p className="text-xl font-extrabold text-[#0F6B5C]">{s.value}</p>
            <p className="text-xs text-gray-600">{s.label}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap gap-1 border-b border-[#eee2c8]">
        {VIEWS.filter((v) => !v.adminOnly || isAdmin).map((v) => (
          <button
            key={v.id}
            onClick={() => {
              setView(v.id);
              setPage(1);
              setQ('');
              setSelected([]);
            }}
            className={`flex items-center gap-1 border-b-2 px-3 py-2 text-sm font-bold ${view === v.id ? 'border-[#F7B32B] text-[#0F6B5C]' : 'border-transparent text-gray-500'}`}
          >
            <v.icon size={14} /> {v.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {view !== 'stats' && view !== 'feedback' && (
        <>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search…"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-base"
              />
              <button
                onClick={() => {
                  setPage(1);
                  qc.invalidateQueries({ queryKey: ['admin-table', view] });
                }}
                className="flex items-center gap-1 rounded-lg bg-[#F7B32B] px-4 py-2 font-bold text-[#3a2c00]"
              >
                <Search size={15} /> Search
              </button>
            </div>
            {isAdmin &&
              (view === 'members' ||
                view === 'groups' ||
                view === 'events' ||
                view === 'reports') && (
                <a
                  href={`/api/admin?view=${view}&format=csv${q ? `&q=${encodeURIComponent(q)}` : ''}`}
                  className="flex items-center gap-1 rounded-lg border-2 border-[#0F6B5C] px-4 py-2 text-sm font-bold text-[#0F6B5C]"
                >
                  <Download size={15} /> Export CSV
                </a>
              )}
          </div>

          {selected.length > 0 && view === 'members' && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-[#fffaf0] p-3">
              <span className="text-sm font-semibold">{selected.length} selected</span>
              <button
                onClick={() => act.mutate({ action: 'bulk-verify', userIds: selected })}
                className="rounded-full bg-[#0F6B5C] px-4 py-1.5 text-xs font-bold text-white"
              >
                Mark reviewed
              </button>
              <button
                onClick={() => {
                  if (confirm(`Suspend ${selected.length} members?`))
                    act.mutate({
                      action: 'bulk-suspend',
                      userIds: selected,
                      reason: 'Bulk suspended by admin',
                    });
                }}
                className="rounded-full border border-red-300 px-4 py-1.5 text-xs font-semibold text-red-600"
              >
                Suspend
              </button>
              <button onClick={() => setSelected([])} className="text-xs underline text-gray-600">
                Clear
              </button>
            </div>
          )}

          <p className="mt-3 text-sm font-semibold text-gray-700">
            {total} {total === 1 ? 'row' : 'rows'}
          </p>
          {isLoading && <p className="mt-2 text-gray-500">Loading…</p>}

          <div className="mt-2 overflow-x-auto">
            {view === 'members' && (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="p-2">Name</th>
                    <th className="p-2">Email</th>
                    <th className="p-2">Suburb</th>
                    <th className="p-2">Role</th>
                    <th className="p-2">Verified</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const id = String(r.id);
                    const suspended = r.is_suspended === true;
                    return (
                      <tr key={id} className="border-b border-gray-100">
                        <td className="p-2">
                          <input
                            type="checkbox"
                            checked={selected.includes(id)}
                            onChange={() => toggle(id)}
                            className="mr-2"
                          />
                          {String(r.display_name)}
                        </td>
                        <td className="p-2 text-gray-600">{String(r.email)}</td>
                        <td className="p-2">{String(r.suburb)}</td>
                        <td className="p-2">
                          <select
                            value={String(r.role)}
                            onChange={(e) =>
                              act.mutate({ action: 'set-role', userId: id, role: e.target.value })
                            }
                            className="rounded border border-gray-300 px-1 py-0.5 text-xs"
                          >
                            <option value="member">member</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="p-2">
                          <select
                            value={String(r.verification_level)}
                            onChange={(e) =>
                              act.mutate({
                                action: 'set-verification',
                                userId: id,
                                level: e.target.value,
                              })
                            }
                            className="rounded border border-gray-300 px-1 py-0.5 text-xs"
                          >
                            <option value="new">new</option>
                            <option value="email-verified">email-verified</option>
                            <option value="reviewed">reviewed</option>
                          </select>
                        </td>
                        <td className="p-2">
                          {suspended ? (
                            <span className="text-red-600">Suspended</span>
                          ) : r.is_paused === true ? (
                            <span className="text-gray-500">Paused</span>
                          ) : (
                            <span className="text-green-700">Active</span>
                          )}
                        </td>
                        <td className="p-2">
                          {suspended ? (
                            <button
                              onClick={() => act.mutate({ action: 'unsuspend', userId: id })}
                              className="text-xs underline text-[#0F6B5C]"
                            >
                              Unsuspend
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                if (confirm(`Suspend ${String(r.display_name)}?`))
                                  act.mutate({
                                    action: 'suspend',
                                    userId: id,
                                    reason: 'Suspended by admin',
                                  });
                              }}
                              className="text-xs underline text-red-600"
                            >
                              Suspend
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {view === 'groups' && (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="p-2">Name</th>
                    <th className="p-2">Suburb</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Visibility</th>
                    <th className="p-2">Members</th>
                    <th className="p-2">Owner</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="border-b border-gray-100">
                      <td className="p-2 font-semibold">{String(r.name)}</td>
                      <td className="p-2">{String(r.suburb)}</td>
                      <td className="p-2">{String(r.category)}</td>
                      <td className="p-2">{String(r.visibility)}</td>
                      <td className="p-2">{String(r.member_count)}</td>
                      <td className="p-2 text-gray-600">{String(r.owner_name)}</td>
                      <td className="p-2">
                        <button
                          onClick={() => {
                            if (confirm(`Hide "${String(r.name)}" from public?`))
                              act.mutate({ action: 'hide-group', id: r.id });
                          }}
                          className="text-xs underline text-red-600"
                        >
                          Hide
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {view === 'events' && (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="p-2">Title</th>
                    <th className="p-2">When</th>
                    <th className="p-2">Where</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Organiser</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="border-b border-gray-100">
                      <td className="p-2 font-semibold">{String(r.title)}</td>
                      <td className="p-2 text-gray-600">{String(r.start_at).slice(0, 16)}</td>
                      <td className="p-2">{String(r.venue_text)}</td>
                      <td className="p-2">{String(r.status)}</td>
                      <td className="p-2 text-gray-600">{String(r.organiser_name)}</td>
                      <td className="p-2">
                        <button
                          onClick={() => {
                            if (confirm(`Hide "${String(r.title)}"?`))
                              act.mutate({ action: 'hide-event', id: r.id });
                          }}
                          className="text-xs underline text-red-600"
                        >
                          Hide
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {view === 'reports' && (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="p-2">Target</th>
                    <th className="p-2">Reason</th>
                    <th className="p-2">Note</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="border-b border-gray-100">
                      <td className="p-2">
                        {String(r.target_type)} #{String(r.target_id)}
                      </td>
                      <td className="p-2 font-semibold">{String(r.reason)}</td>
                      <td className="p-2 text-gray-600">{String(r.note)}</td>
                      <td className="p-2">
                        {r.status === 'open' ? (
                          <span className="text-red-600 font-semibold">Open</span>
                        ) : (
                          <span className="text-green-700">{String(r.status)}</span>
                        )}
                      </td>
                      <td className="p-2">
                        {r.status === 'open' && (
                          <button
                            onClick={() =>
                              act.mutate({ action: 'resolve-report', id: r.id, status: 'resolved' })
                            }
                            className="text-xs underline text-[#0F6B5C]"
                          >
                            Mark resolved
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {view === 'audit' && (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="p-2">When</th>
                    <th className="p-2">Actor</th>
                    <th className="p-2">Action</th>
                    <th className="p-2">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="border-b border-gray-100">
                      <td className="p-2 text-gray-600">{String(r.created_at).slice(0, 16)}</td>
                      <td className="p-2 text-gray-600">{String(r.actor_id).slice(0, 8)}…</td>
                      <td className="p-2 font-semibold">{String(r.action)}</td>
                      <td className="p-2 text-gray-600">{String(r.detail)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {pages > 1 && (
            <nav
              className="mt-4 flex flex-wrap items-center justify-center gap-2"
              aria-label="Pages"
            >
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
        </>
      )}

      {view === 'feedback' && (
        <div className="mt-4">
          {(feedbackData?.rows ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">No feedback yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {(feedbackData?.rows ?? []).map((f) => (
                <li key={String(f.id)} className="rounded-xl border border-[#eee2c8] p-3 text-sm">
                  <p className="font-semibold">
                    {f.kind === 'idea' ? 'Idea' : 'Problem'} · from page {String(f.page)} ·{' '}
                    <span className={f.status === 'new' ? 'text-red-600' : 'text-green-700'}>
                      {String(f.status)}
                    </span>
                  </p>
                  <p className="text-gray-700">{String(f.message)}</p>
                  {f.status === 'new' && (
                    <button
                      onClick={() => act.mutate({ action: 'feedback-done', id: f.id })}
                      className="mt-2 rounded-full border border-gray-300 px-4 py-1.5 text-xs font-semibold text-gray-600"
                    >
                      Mark done
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="mt-6 rounded-xl bg-[#fffaf0] p-4 text-sm text-gray-700">
        <ShieldCheck size={15} className="mr-1 inline text-[#0F6B5C]" /> Handle reports kindly and
        fairly. See the{' '}
        <Link href="/guidelines" className="font-semibold underline">
          Community Guidelines
        </Link>
        .
      </p>
    </div>
  );
}
