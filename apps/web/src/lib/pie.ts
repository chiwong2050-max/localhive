/**
 * Helpers for the server-generated illustrated header images served under
 * `/_pie/` by nginx (same origin). Nothing here generates images; it only
 * builds the file names and reads the manifest the worker writes.
 *
 * Server-only: `pieSlug` uses Node's SHA-1 for very long paths.
 */
import { createHash } from 'node:crypto';
import { absoluteUrl } from '@/lib/seo';

/** One entry from `/_pie/manifest.json`. Fields are best-effort. */
export type PieManifestEntry = {
  url?: string;
  side?: string;
  og?: string;
  alt?: string;
};

export type PieManifest = Record<string, PieManifestEntry>;

/**
 * Build the `/_pie/` slug for a page path. Must match the generator exactly:
 * strip leading/trailing slashes, collapse non-alphanumeric runs to "-",
 * trim "-", lowercase; fall back to "home". Over 80 chars, keep the first 70
 * and append the first 8 hex characters of the SHA-1 of the original path.
 */
export function pieSlug(pathname: string): string {
  let s =
    pathname
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'home';
  if (s.length > 80) {
    const sha1 = createHash('sha1').update(pathname).digest('hex');
    s = s.slice(0, 70) + '-' + sha1.slice(0, 8);
  }
  return s;
}

/** Same-origin path to the 800x500 WebP side image. */
export function pieSideUrl(slug: string): string {
  return `/_pie/${slug}-side.webp`;
}

/** Absolute URL to the 1200x630 JPG link-preview image. */
export function pieOgUrl(slug: string): string {
  return absoluteUrl(`/_pie/${slug}-og.jpg`);
}

let cached: { at: number; value: PieManifest | null } | null = null;
const CACHE_MS = 10 * 60 * 1000;

async function loadManifest(): Promise<PieManifest | null> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  try {
    const res = await fetch(absoluteUrl('/_pie/manifest.json'), { next: { revalidate: 600 } });
    const value = res.ok ? ((await res.json()) as PieManifest) : null;
    const safe = value && typeof value === 'object' ? value : null;
    cached = { at: Date.now(), value: safe };
    return safe;
  } catch {
    // Do not cache failures, so the next request can pick the cards up.
    return null;
  }
}

/**
 * Read `/_pie/manifest.json`, caching the result in memory for ~10 minutes.
 * Returns null when it cannot be read, so callers can simply skip the image
 * instead of blocking the page.
 */
export async function getPieManifest(): Promise<PieManifest | null> {
  if (process.env.NEXT_PHASE === 'phase-production-build') return null;
  return loadManifest();
}
