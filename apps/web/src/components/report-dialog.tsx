'use client';

import { useState } from 'react';
import { Flag, Send } from 'lucide-react';

export const REPORT_REASONS = ['Harassment', 'Spam', 'Unsafe', 'Fake', 'Not appropriate', 'Other'];

/** Reusable report dialog for profiles, messages, groups, posts and events. */
export function ReportDialog({
  targetType,
  targetId,
  label = 'Report',
}: {
  targetType: string;
  targetId: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const send = async () => {
    if (!reason) return;
    setState('sending');
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_type: targetType, target_id: targetId, reason, note }),
      });
      if (!res.ok) throw new Error('failed');
      setState('sent');
    } catch {
      setState('error');
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600"
      >
        <Flag size={12} /> {label}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {state === 'sent' ? (
              <>
                <p className="font-bold text-[#0F6B5C]">Thank you</p>
                <p className="mt-1 text-sm text-gray-700">
                  Your report has been sent to our moderators. They will look at it soon.
                </p>
                <button
                  onClick={() => {
                    setOpen(false);
                    setState('idle');
                    setReason('');
                    setNote('');
                  }}
                  className="mt-3 rounded-full bg-[#0F6B5C] px-5 py-2 text-sm font-bold text-white"
                >
                  Close
                </button>
              </>
            ) : (
              <>
                <p className="font-bold text-[#0F6B5C]">What is wrong?</p>
                <div className="mt-2 flex flex-col gap-1">
                  {REPORT_REASONS.map((r) => (
                    <label key={r} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="reason"
                        checked={reason === r}
                        onChange={() => setReason(r)}
                      />
                      {r}
                    </label>
                  ))}
                </div>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 2000))}
                  rows={3}
                  placeholder="Add a short note (optional)…"
                  className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
                />
                {state === 'error' && (
                  <p className="mt-1 text-sm text-red-600">Could not send. Please try again.</p>
                )}
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={send}
                    disabled={!reason || state === 'sending'}
                    className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#F7B32B] px-4 py-2 text-sm font-extrabold text-[#3a2c00] disabled:opacity-50"
                  >
                    <Send size={14} /> {state === 'sending' ? 'Sending…' : 'Send report'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
