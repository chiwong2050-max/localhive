'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Menu, Home, Users, CalendarDays, MessageCircle, Search, X, Send } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { NotificationsBell } from '@/components/notifications-bell';
import { LanguageSwitcher } from '@/components/language-switcher';
import { LargerTextToggle } from '@/components/accessibility';
import { MESSAGES_ENABLED } from '@/lib/features';
import { FALLBACK_SISTER_APPS, type SisterApp } from '@/lib/sister-apps';

function useUnreadCount(enabled: boolean) {
  const { data } = useQuery<{ unread: number }>({
    queryKey: ['messages-list'],
    queryFn: async () => {
      const res = await fetch('/api/messages');
      if (!res.ok) return { unread: 0 };
      return res.json();
    },
    enabled,
    refetchInterval: 15000,
  });
  return data?.unread ?? 0;
}

const TABS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/people', label: 'People', icon: Users },
  { href: '/groups', label: 'Groups', icon: Search },
  { href: '/events', label: 'Events', icon: CalendarDays },
  { href: '/messages', label: 'Messages', icon: MessageCircle },
];

const MENU_LINKS = [
  { href: '/people', label: 'People nearby' },
  { href: '/connections', label: 'Connections' },
  { href: '/groups', label: 'Groups' },
  { href: '/events', label: 'Events' },
  { href: '/profile', label: 'My profile and settings' },
  { href: '/invite', label: 'Invite a friend' },
  { href: '/safety', label: 'Safety Centre' },
  { href: '/guidelines', label: 'Community Guidelines' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/terms', label: 'Terms of Use' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/contact', label: 'Contact' },
  { href: '/admin', label: 'Admin dashboard' },
  { href: '/browse', label: 'Browse' },
  { href: '/interests', label: 'Interests' },
];

export function Header() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const name = session?.user?.name || '';
  const unreadCount = useUnreadCount(!!name && MESSAGES_ENABLED);

  return (
    <header className="sticky top-0 z-40 border-b border-[#eee2c8] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-[#0F6B5C]">
          <span className="inline-block h-7 w-7 rounded-full bg-[#F7B32B]" aria-hidden />
          LocalHive
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <Link
            href="/browse"
            className="relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[15px] font-medium text-[#0F6B5C] hover:bg-[#F7B32B]/10 transition-colors"
            title="Browse all sections"
          >
            <span className="material-icons text-[12px]">explore</span> Browse
          </Link>
          <Link
            href="/groups"
            className="relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[15px] font-medium text-[#0F6B5C] hover:bg-[#F7B32B]/10 transition-colors"
            title="View local groups"
          >
            <span className="material-icons text-[12px]">community</span> Groups
          </Link>
          <Link
            href="/events"
            className="relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[15px] font-medium text-[#0F6B5C] hover:bg-[#F7B32B]/10 transition-colors"
            title="View local events"
          >
            <span className="material-icons text-[12px]">event</span> Events
          </Link>
        </div>
        <div className="flex items-center gap-3">
          {name ? (
            <span className="hidden text-sm text-gray-700 sm:inline">
              Signed in as{' '}
              <Link href="/profile" className="font-semibold text-[#0F6B5C] underline">
                My account
              </Link>{' '}
              ({name})
            </span>
          ) : (
            <Link
              href="/account/signin"
              className="hidden text-sm font-semibold text-[#0F6B5C] underline sm:inline"
            >
              Sign in
            </Link>
          )}
          <NotificationsBell />
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="relative flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-3 py-1.5 text-sm font-bold text-[#0F6B5C]"
          >
            {open ? <X size={16} /> : <Menu size={16} />} Menu
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F7B32B] px-1 text-[11px] font-extrabold text-[#3a2c00]">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-[#eee2c8] bg-white px-4 py-3">
          <ul className="mx-auto grid max-w-5xl gap-1 sm:grid-cols-2">
            {MENU_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-[15px] ${pathname === l.href ? 'bg-[#F7B32B]/20 font-bold text-[#0F6B5C]' : 'text-gray-800 hover:bg-[#F7B32B]/10'}`}
                >
                  {l.label}
                  {l.href === '/messages' && unreadCount > 0 && (
                    <span className="rounded-full bg-[#F7B32B] px-2 py-0.5 text-xs font-extrabold text-[#3a2c00]">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-auto mt-2 max-w-5xl border-t border-[#eee2c8] pt-2">
            <LargerTextToggle />
            <LanguageSwitcher current="en" />
          </div>
          {name && (
            <div className="mx-auto mt-2 max-w-5xl border-t border-[#eee2c8] pt-2 text-sm text-gray-700">
              Signed in as {name} ·{' '}
              <Link href="/account/logout" className="underline text-[#0F6B5C]">
                Sign out
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

export function BottomTabs() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const unreadCount = useUnreadCount(!!session?.user?.name && MESSAGES_ENABLED);
  // Messages is hidden until the admin turns it on (MESSAGES_ENABLED).
  const tabs = MESSAGES_ENABLED ? TABS : TABS.filter((t) => t.href !== '/messages');
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#eee2c8] bg-white md:hidden"
      aria-label="Main tabs"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const active = pathname === t.href;
          const Icon = t.icon;
          const showBadge = t.href === '/messages' && unreadCount > 0;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? 'text-[#0F6B5C]' : 'text-gray-500'}`}
              >
                <span className="relative">
                  <Icon size={20} />
                  {showBadge && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F7B32B] px-1 text-[10px] font-extrabold text-[#3a2c00]">
                      {unreadCount}
                    </span>
                  )}
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function FeedbackForm({ page }: { page: string }) {
  const [message, setMessage] = useState('');
  const [kind, setKind] = useState('problem');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const send = async () => {
    if (!message.trim()) return;
    setState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, kind, page }),
      });
      if (!res.ok) throw new Error('send failed');
      setState('sent');
      setMessage('');
    } catch {
      setState('error');
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
      <p className="text-sm font-bold text-[#0F6B5C]">Report a problem / Suggest an idea</p>
      {state === 'sent' ? (
        <p className="mt-2 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Thank you — your message was sent. Our moderators will read it soon.
        </p>
      ) : (
        <>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              aria-label="Feedback type"
            >
              <option value="problem">Report a problem</option>
              <option value="idea">Suggest an idea</option>
            </select>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what happened or what you'd like to see…"
              rows={2}
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          {state === 'error' && (
            <p className="mt-2 text-sm text-red-600">Sorry, sending failed. Please try again.</p>
          )}
          <button
            onClick={send}
            disabled={state === 'sending'}
            className="mt-2 flex items-center gap-1 rounded-full bg-[#0F6B5C] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            <Send size={14} /> {state === 'sending' ? 'Sending…' : 'Send'}
          </button>
        </>
      )}
    </div>
  );
}

export function Footer({ page, sisters }: { page: string; sisters?: SisterApp[] }) {
  const sisterApps = (sisters && sisters.length > 0 ? sisters : FALLBACK_SISTER_APPS).slice(0, 5);
  return (
    <footer className="mt-10 border-t border-[#eee2c8] bg-[#fffaf0]">
      <div className="mx-auto max-w-5xl px-4 py-6 pb-24 md:pb-6">
        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
          <Link href="/about" className="underline">
            About
          </Link>
          <Link href="/safety" className="underline">
            Safety Centre
          </Link>
          <Link href="/guidelines" className="underline">
            Community Guidelines
          </Link>
          <Link href="/faq" className="underline">
            FAQ
          </Link>
          <Link href="/terms" className="underline">
            Terms of Use
          </Link>
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          <Link href="/contact" className="underline">
            Contact
          </Link>
        </div>
        <FeedbackForm page={page} />
        {sisterApps.length > 0 && (
          <nav aria-label="More helpful apps from us" className="mt-6 print:hidden">
            <h2 className="text-sm font-bold text-[#0F6B5C]">More helpful apps from us</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {sisterApps.map((app) => (
                <li key={app.domain}>
                  <a
                    href={app.url}
                    className="block min-h-[44px] rounded-xl border border-[#eee2c8] bg-white px-4 py-3 hover:border-[#F7B32B]"
                  >
                    <span className="block font-bold text-[#0F6B5C] underline">{app.name}</span>
                    {app.description && (
                      <span className="mt-1 block text-sm text-gray-700">{app.description}</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <p className="mt-4 text-xs text-gray-500">
          LocalHive — free, friendly and privacy-first. For adults 18 and over. Meet in public
          places.
        </p>
      </div>
    </footer>
  );
}
