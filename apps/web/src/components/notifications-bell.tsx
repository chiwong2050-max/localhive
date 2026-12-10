'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { PAGE_SIZE } from '@/lib/constants';

const TYPE_LABELS: Record<string, string> = {
  connection_request: 'Connection requests',
  connection_accepted: 'Requests accepted',
  new_message: 'New messages',
  event_rsvp: 'Event RSVPs',
  event_changed: 'Event changes',
  group_join: 'Group joins',
  report_outcome: 'Report outcomes',
};

export function NotificationsBell() {
  const { data: session } = useSession();
  const signedIn = !!session?.user?.name;
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const qc = useQueryClient();

  const { data } = useQuery<{
    notifications: {
      id: number;
      type: string;
      body: string;
      link: string;
      read_at: string | null;
      created_at: string;
    }[];
    unread: number;
    total: number;
    prefs: { type: string; enabled: boolean }[];
  }>({
    queryKey: ['notifications', page],
    queryFn: async () => {
      const res = await fetch(`/api/notifications?page=${page}`);
      if (!res.ok) return { notifications: [], unread: 0, total: 0, prefs: [] };
      return res.json();
    },
    enabled: signedIn && open,
    refetchInterval: 30000,
  });

  const markAll = useMutation({
    mutationFn: async () => {
      await fetch('/api/notifications', { method: 'POST' });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const setPref = useMutation({
    mutationFn: async ({ type, enabled }: { type: string; enabled: boolean }) => {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, enabled }),
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (!signedIn) return null;

  const unread = data?.unread ?? 0;
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const notifications = data?.notifications ?? [];
  const prefs = data?.prefs ?? [];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="relative flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-3 py-1.5 text-sm font-bold text-[#0F6B5C]"
      >
        <Bell size={16} />
        <span className="hidden sm:inline">Notifications</span>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F7B32B] px-1 text-[11px] font-extrabold text-[#3a2c00]">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-[#eee2c8] bg-white p-3 shadow-lg sm:w-96">
          <div className="flex items-center justify-between">
            <p className="font-bold text-[#0F6B5C]">Notifications</p>
            <button
              onClick={() => markAll.mutate()}
              className="flex items-center gap-1 text-xs font-semibold text-[#0F6B5C] underline"
            >
              <Check size={12} /> Mark all read
            </button>
          </div>

          {showSettings ? (
            <div className="mt-2">
              <button
                onClick={() => setShowSettings(false)}
                className="text-xs font-semibold text-[#0F6B5C] underline"
              >
                ← Back to list
              </button>
              <p className="mt-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                Choose what you get notified about
              </p>
              <ul className="mt-1 flex flex-col">
                {Object.entries(TYPE_LABELS).map(([type, label]) => {
                  const pref = prefs.find((p) => p.type === type);
                  const enabled = pref ? pref.enabled : true;
                  return (
                    <li key={type} className="flex items-center justify-between py-1.5 text-sm">
                      <span>{label}</span>
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(e) => setPref.mutate({ type, enabled: e.target.checked })}
                        />
                        {enabled ? 'On' : 'Off'}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <>
              <ul className="mt-2 max-h-80 overflow-auto">
                {notifications.length === 0 && (
                  <li className="py-4 text-center text-sm text-gray-500">No notifications yet.</li>
                )}
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`border-b border-gray-100 py-2 last:border-0 ${!n.read_at ? 'font-semibold' : ''}`}
                  >
                    <Link
                      href={n.link || '/'}
                      onClick={() => setOpen(false)}
                      className="block text-sm"
                    >
                      {n.body}
                      <span className="mt-0.5 block text-xs font-normal text-gray-400">
                        {n.read_at ? 'Read' : 'New'} · {n.type.replace(/_/g, ' ')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {pages > 1 && (
                <nav
                  className="mt-2 flex flex-wrap items-center justify-center gap-1"
                  aria-label="Notification pages"
                >
                  {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      className={`h-7 w-7 rounded-full text-xs font-bold ${n === page ? 'bg-[#0F6B5C] text-white' : 'border border-gray-300 text-gray-700'}`}
                    >
                      {n}
                    </button>
                  ))}
                </nav>
              )}
              <button
                onClick={() => setShowSettings(true)}
                className="mt-2 w-full text-center text-xs font-semibold text-[#0F6B5C] underline"
              >
                Notification settings
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
