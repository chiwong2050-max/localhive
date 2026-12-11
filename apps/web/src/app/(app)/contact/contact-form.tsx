'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';

export function ContactForm() {
  const [message, setMessage] = useState('');
  const [topic, setTopic] = useState<'problem' | 'idea' | 'safety'>('problem');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const send = async () => {
    if (!message.trim()) return;
    setState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Safety concerns and problems are stored as "problem", ideas as "idea".
          kind: topic === 'idea' ? 'idea' : 'problem',
          message,
          page: '/contact',
        }),
      });
      if (!res.ok) throw new Error('send failed');
      setState('sent');
      setMessage('');
    } catch {
      setState('error');
    }
  };

  if (state === 'sent') {
    return (
      <div
        role="status"
        className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
      >
        <p className="font-bold">Message sent</p>
        <p className="mt-1">Thank you — your message was sent. Our moderators will read it soon.</p>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
      <label htmlFor="contact-topic" className="text-sm font-bold text-[#0F6B5C]">
        What is this about?
      </label>
      <select
        id="contact-topic"
        value={topic}
        onChange={(e) => setTopic(e.target.value as 'problem' | 'idea' | 'safety')}
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:w-auto"
      >
        <option value="problem">Report a problem</option>
        <option value="idea">Suggest an idea</option>
        <option value="safety">Report a safety concern</option>
      </select>

      <label htmlFor="contact-message" className="mt-3 block text-sm font-bold text-[#0F6B5C]">
        Your message
      </label>
      <textarea
        id="contact-message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={5}
        placeholder="Tell us what happened or what you would like to see…"
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />

      {state === 'error' && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          Sorry, sending failed. Please try again.
        </p>
      )}

      <button
        type="button"
        onClick={send}
        disabled={state === 'sending' || !message.trim()}
        className="mt-3 flex items-center gap-1 rounded-full bg-[#0F6B5C] px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
      >
        <Send size={14} /> {state === 'sending' ? 'Sending…' : 'Send'}
      </button>
    </div>
  );
}
