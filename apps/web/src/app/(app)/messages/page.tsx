'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Ban, ArrowLeft, Unlink, ShieldAlert } from 'lucide-react';
import { ReportDialog } from '@/components/report-dialog';
import { MESSAGES_ENABLED } from '@/lib/features';

type Thread = {
  other_id: string;
  other_name: string;
  other_suburb: string;
  last_body: string;
  last_at: string;
  unread: number;
};
type Message = {
  id: number;
  sender_id: string;
  body: string;
  created_at: string;
  sender_name: string;
  held_for_review: boolean;
};

const MESSAGE_MAX = 1000;

function MessagesInner() {
  const searchParams = useSearchParams();
  const withUser = searchParams.get('with');
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: listData } = useQuery<{ threads: Thread[]; unread: number }>({
    queryKey: ['messages-list'],
    queryFn: async () => {
      const res = await fetch('/api/messages');
      if (!res.ok) throw new Error('Could not load messages');
      return res.json();
    },
    refetchInterval: 15000,
  });

  const { data: threadData } = useQuery<{ messages: Message[] }>({
    queryKey: ['messages-thread', withUser],
    queryFn: async () => {
      const res = await fetch(`/api/messages?with=${withUser}`);
      if (!res.ok) throw new Error('Could not load thread');
      return res.json();
    },
    enabled: !!withUser,
    refetchInterval: 15000,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadData]);

  const send = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: withUser, body: text }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not send');
      }
      return res.json();
    },
    onSuccess: () => {
      setText('');
      setError(null);
      qc.invalidateQueries({ queryKey: ['messages-thread', withUser] });
    },
    onError: (e) => setError(e.message),
  });

  const block = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockedId: withUser }),
      });
      if (!res.ok) throw new Error('Could not block');
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages-list'] });
      qc.invalidateQueries({ queryKey: ['messages-thread', withUser] });
    },
  });

  const endConnection = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/connections?with=${withUser}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not end connection');
      return res.json();
    },
    onSuccess: () => {
      setEnded(true);
      qc.invalidateQueries({ queryKey: ['messages-list'] });
    },
  });

  const threads = listData?.threads ?? [];
  const active = threads.find((t) => t.other_id === withUser);
  const messages = threadData?.messages ?? [];
  const lastMine = messages.length > 0 ? messages[messages.length - 1] : null;
  const heldNotice = lastMine?.held_for_review
    ? 'Your latest message has a link and is being checked by a moderator before the other person can see it. This usually takes a short while.'
    : null;

  if (!withUser) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Messages</h1>
        {(listData?.unread ?? 0) > 0 && (
          <p className="mt-2 text-sm font-bold text-[#B45309]">{listData?.unread} unread</p>
        )}
        {threads.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
            No messages yet. Messages open up once you and another member are{' '}
            <Link href="/connections" className="font-semibold underline">
              connected
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {threads.map((t) => (
              <li key={t.other_id}>
                <Link
                  href={`/messages?with=${t.other_id}`}
                  className="flex items-center justify-between rounded-xl border border-[#eee2c8] p-3 hover:border-[#F7B32B]"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F6B5C]">
                      {t.other_name}{' '}
                      {t.unread > 0 && (
                        <span className="ml-1 rounded-full bg-[#F7B32B] px-2 py-0.5 text-xs font-bold text-[#3a2c00]">
                          {t.unread} new
                        </span>
                      )}
                    </p>
                    <p className="truncate text-sm text-gray-600">{t.last_body.slice(0, 80)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col" style={{ minHeight: '60vh' }}>
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/messages"
          className="flex items-center gap-1 text-sm font-semibold text-[#0F6B5C]"
        >
          <ArrowLeft size={16} /> All messages
        </Link>
        <span className="text-sm text-gray-500">{active?.other_suburb}</span>
      </div>
      <h1 className="mt-1 text-xl font-extrabold text-[#0F6B5C]">
        {active?.other_name ?? 'Conversation'}
      </h1>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <ReportDialog targetType="user" targetId={withUser} label="Report" />
        <button
          onClick={() => {
            if (confirm('Block this person? You will not see each other anywhere on LocalHive.'))
              block.mutate();
          }}
          className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 font-semibold text-gray-600"
        >
          <Ban size={12} /> Block
        </button>
        <button
          onClick={() => {
            if (confirm('End this connection? You will no longer be able to message each other.'))
              endConnection.mutate();
          }}
          className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 font-semibold text-gray-600"
        >
          <Unlink size={12} /> End connection
        </button>
      </div>
      {block.isSuccess && (
        <p className="mt-2 rounded-lg bg-green-50 p-2 text-sm text-green-800">
          Person blocked. They can no longer contact you or see you.
        </p>
      )}
      {ended && (
        <div className="mt-2 rounded-lg bg-[#fffaf0] p-2 text-sm text-gray-700">
          Connection ended.{' '}
          <Link href="/people" className="font-semibold underline">
            Find more people
          </Link>
          .
        </div>
      )}
      {heldNotice && (
        <p className="mt-2 rounded-lg bg-[#fffaf0] p-2 text-xs text-gray-600">{heldNotice}</p>
      )}

      <div
        className="mt-3 flex-1 flex flex-col gap-2 overflow-y-auto rounded-xl border border-[#eee2c8] p-3"
        style={{ maxHeight: '50vh' }}
      >
        {messages.length === 0 && (
          <div className="mt-2 flex items-start gap-2 rounded-xl bg-[#fffaf0] p-3 text-xs text-gray-700">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[#F7B32B]" />
            <p>
              <strong>Safety tip:</strong> keep messages on LocalHive, never send money, and meet in
              public places. See the{' '}
              <Link href="/safety" className="font-semibold underline">
                Safety Centre
              </Link>
              .
            </p>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.sender_id !== withUser;
          return (
            <div
              key={m.id}
              className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? 'self-end bg-[#0F6B5C] text-white' : 'self-start bg-gray-100'}`}
            >
              {m.body}
              {m.held_for_review && (
                <span className="mt-1 block text-xs opacity-70">
                  ⏳ Being checked by a moderator
                </span>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) send.mutate();
        }}
        className="mt-3 flex flex-col gap-2"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MESSAGE_MAX))}
          placeholder="Write a message…"
          rows={2}
          maxLength={MESSAGE_MAX}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-gray-500">
            {text.length}/{MESSAGE_MAX}
          </span>
          <button
            type="submit"
            disabled={send.isPending || !text.trim()}
            className="flex items-center gap-1 rounded-full bg-[#F7B32B] px-4 py-2 font-bold text-[#3a2c00] disabled:opacity-50"
          >
            <Send size={16} /> Send
          </button>
        </div>
      </form>
    </div>
  );
}

export default function MessagesPage() {
  // Messages are off by default on a fresh self-host; the admin turns them on
  // with MESSAGES_ENABLED=true.
  if (!MESSAGES_ENABLED) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Messages</h1>
        <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          Messages are not enabled on this site yet.
        </p>
      </div>
    );
  }
  return (
    <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
      <MessagesInner />
    </Suspense>
  );
}
