'use client';

import { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';

/**
 * One-time "Become the first admin" button.
 * Shown only when no admin exists yet. Disabled forever afterwards.
 */
export function SetupAdminButton() {
  const [available, setAvailable] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/setup');
        if (res.ok) {
          const d = await res.json();
          setAvailable(d.available === true);
        }
      } catch {
        /* not available */
      }
    })();
  }, []);

  const claim = async () => {
    setError(null);
    try {
      const res = await fetch('/api/admin/setup', { method: 'POST' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not set up admin');
      }
      setDone(true);
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not set up admin');
    }
  };

  if (!available || done) return null;

  return (
    <div className="mt-4 rounded-xl border-2 border-[#F7B32B] bg-[#fffaf0] p-4">
      <p className="flex items-center gap-2 font-bold text-[#0F6B5C]">
        <ShieldCheck size={18} /> First-time setup
      </p>
      <p className="mt-1 text-sm text-gray-700">
        No admin exists yet. The first member to press this button becomes the admin. This can only
        be done once.
      </p>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button
        onClick={claim}
        className="mt-3 rounded-full bg-[#F7B32B] px-6 py-2.5 font-extrabold text-[#3a2c00]"
      >
        Become the first admin
      </button>
    </div>
  );
}
