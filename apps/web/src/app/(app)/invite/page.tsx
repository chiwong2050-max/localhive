'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Share2, Copy, Check, Users, Pencil } from 'lucide-react';
import { SITE_URL } from '@/lib/seo';

export default function InvitePage() {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState(
    'Come and join me on LocalHive — a free, friendly way to meet neighbours through shared interests.'
  );

  const { data, isLoading } = useQuery<{
    inviteCode: string | null;
    invitedCount: number;
    invited: { joined: string; month: string }[];
  }>({
    queryKey: ['invite'],
    queryFn: async () => {
      const res = await fetch('/api/invite');
      if (!res.ok) throw new Error('Could not load invite');
      return res.json();
    },
  });

  const claim = useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch('/api/invite/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) throw new Error('Could not claim invite');
      return res.json();
    },
  });

  useEffect(() => {
    // If the visitor arrived via an invite link, record it once they are signed in
    const params = new URLSearchParams(window.location.search);
    const code = params.get('invite');
    if (code) claim.mutate(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const link = data?.inviteCode ? `${SITE_URL}/account/signup?invite=${data.inviteCode}` : '';

  const share = async () => {
    const text = `${message} ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'LocalHive', text: message, url: link });
        setShared(true);
        return;
      } catch {
        /* user cancelled — fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (isLoading) return <p className="text-gray-500">Loading…</p>;

  const count = data?.invitedCount ?? 0;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Invite a friend</h1>
      <p className="mt-2 text-gray-700">
        LocalHive works best when friends and neighbours join together. Share your personal link —
        no rewards or points, just a friendly way to bring people in.
      </p>

      <section className="mt-4 rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
        <p className="text-sm font-semibold text-gray-700">Your personal link</p>
        <p className="mt-1 break-all rounded-lg bg-white p-2 text-sm text-gray-800">
          {link || 'Setting up…'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={share}
            className="flex items-center gap-1 rounded-full bg-[#F7B32B] px-5 py-2.5 font-extrabold text-[#3a2c00]"
          >
            <Share2 size={16} /> {shared ? 'Shared!' : 'Share'}
          </button>
          <button
            onClick={copy}
            className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-5 py-2 font-bold text-[#0F6B5C]"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied!' : 'Copy link'}
          </button>
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-[#eee2c8] p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-700">Your friendly message</p>
          <button
            onClick={() => {
              if (editing) setMessage(message);
              setEditing(!editing);
            }}
            className="flex items-center gap-1 text-xs font-semibold text-[#0F6B5C] underline"
          >
            <Pencil size={12} /> {editing ? 'Save' : 'Edit'}
          </button>
        </div>
        {editing ? (
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 300))}
            rows={3}
            maxLength={300}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
          />
        ) : (
          <p className="mt-1 text-sm text-gray-800">{message}</p>
        )}
      </section>

      <section className="mt-4 rounded-xl border border-[#eee2c8] p-4">
        <p className="flex items-center gap-1 font-bold text-[#0F6B5C]">
          <Users size={16} /> Friends who joined through your link
        </p>
        <p className="mt-1 text-3xl font-extrabold text-[#0F6B5C]">{count}</p>
        <p className="text-xs text-gray-500">
          Only you can see this number. It counts real sign-ups through your link.
        </p>
        {count > 0 && (
          <ul className="mt-2 flex flex-col gap-1 text-sm text-gray-600">
            {data?.invited.map((i, idx) => (
              <li key={idx}>Joined in {i.month}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
