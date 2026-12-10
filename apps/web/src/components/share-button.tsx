'use client';

import { useState } from 'react';
import { Share2, Check } from 'lucide-react';

/** Share button using the phone share sheet, with a copy-link fallback. */
export function ShareButton({
  url,
  title,
  onShare,
}: {
  url: string;
  title?: string;
  onShare?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const doShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: title || 'LocalHive', url });
        setShared(true);
        onShare?.();
        setTimeout(() => setShared(false), 2000);
        return;
      } catch {
        /* user cancelled — fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onShare?.();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const icon = copied ? <Check size={15} /> : <Share2 size={15} />;
  const text = copied ? 'Link copied!' : shared ? 'Shared!' : 'Share';

  return (
    <button
      onClick={doShare}
      className="flex items-center gap-1 rounded-full border border-gray-300 px-4 py-2 font-semibold text-gray-600"
    >
      {icon} {text}
    </button>
  );
}
