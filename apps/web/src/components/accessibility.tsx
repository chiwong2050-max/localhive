'use client';

import { useEffect, useState } from 'react';
import { Type } from 'lucide-react';

/** Skip to content link — first focusable element on every page. */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#0F6B5C] focus:px-4 focus:py-2 focus:font-bold focus:text-white"
    >
      Skip to content
    </a>
  );
}

/** Larger text toggle in the Menu — remembered per visitor. */
export function LargerTextToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const saved = document.cookie
      .split('; ')
      .find((c) => c.startsWith('largerText='))
      ?.split('=')[1];
    if (saved === '1') {
      setOn(true);
      document.documentElement.classList.add('larger-text');
    }
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    document.documentElement.classList.toggle('larger-text', next);
    document.cookie = `largerText=${next ? '1' : '0'}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[15px] text-gray-800 hover:bg-[#F7B32B]/10"
    >
      <span className="flex items-center gap-2">
        <Type size={16} /> Larger text
      </span>
      <span className={`text-sm font-semibold ${on ? 'text-[#0F6B5C]' : 'text-gray-400'}`}>
        {on ? 'On' : 'Off'}
      </span>
    </button>
  );
}
