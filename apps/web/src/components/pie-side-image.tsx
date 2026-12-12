'use client';

import type { SyntheticEvent } from 'react';

/**
 * Illustrated header image for text-heavy pages. The file is rendered by a
 * background worker on the server, so it may not exist yet: on a load error we
 * hide the whole figure instead of showing a broken-image icon.
 */
export function PieSideImage({ src, alt }: { src: string; alt: string }) {
  return (
    <figure style={{ margin: '0 0 1rem' }}>
      <img
        src={src}
        width={800}
        height={500}
        decoding="async"
        fetchPriority="high"
        alt={alt}
        style={{ width: '100%', height: 'auto', borderRadius: 14, display: 'block' }}
        onError={(e: SyntheticEvent<HTMLImageElement>) => {
          const figure = e.currentTarget.closest('figure');
          if (figure) (figure as HTMLElement).style.display = 'none';
        }}
      />
    </figure>
  );
}
