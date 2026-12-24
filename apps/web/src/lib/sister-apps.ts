/**
 * Same-topic sister apps from the daily cross-app funnel feed
 * (https://tezza.dev/network.json, rebuilt daily).
 *
 * Loaded server-side only (no client fetch, so no CSP change is needed),
 * cached in memory for 24 hours, and falls back to the previously
 * hardcoded links if the feed is unavailable or has no entry for this host.
 */

export type SisterApp = {
  domain: string;
  name: string;
  description: string;
  url: string;
};

const THIS_HOST = 'neighborlocal.community';
const FEED_URL = 'https://tezza.dev/network.json';
const DAY_MS = 24 * 60 * 60 * 1000;
const FALLBACK_CACHE_MS = 60 * 60 * 1000;

/** Self and parked / AdSense-review domains that must never be linked. */
const BLOCKED_HOSTS = new Set([
  THIS_HOST,
  'neighborlocal.com',
  'localeventfinder.com',
  'listenaudio.app',
  'localaus.xyz',
  'ausstay.app',
  'aussiefinder.app',
  'localaus.app',
]);

function makeSister(domain: string, name: string, description: string): SisterApp {
  return {
    domain,
    name,
    description,
    url: `https://${domain}/?utm_source=${THIS_HOST}`,
  };
}

/** The links that were hardcoded in the footer before the feed existed. */
export const FALLBACK_SISTER_APPS: SisterApp[] = [
  makeSister('localeventfinder.community', 'EventBeacon', 'Free local events directory.'),
  makeSister(
    'kindnessnearme.org',
    'KindnessNearMe',
    'Community help and volunteer directory.',
  ),
  makeSister('groopza.com', 'Groopza', 'Plan a pizza outing with friends.'),
  makeSister('opencare.help', 'OpenCare.help', 'Free and low-cost help near you.'),
];

function cleanDomain(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const domain = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0];
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(domain)) {
    return null;
  }
  return domain;
}

function cleanText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function asRecord(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw as Record<string, unknown>;
}

/**
 * Pick this host's sister apps out of a parsed feed document.
 * Returns at most 5 valid, deduped links (possibly none, so callers can
 * fall back). Pure and defensive: any malformed shape yields [].
 */
export function sisterAppsFromFeed(feed: unknown): SisterApp[] {
  const root = asRecord(feed);
  if (!root) return [];

  const aliases = new Map<string, string>();
  const aliasRecord = asRecord(root.aliases);
  if (aliasRecord) {
    for (const [from, to] of Object.entries(aliasRecord)) {
      const fromDomain = cleanDomain(from);
      const toDomain = cleanDomain(to);
      if (fromDomain && toDomain) aliases.set(fromDomain, toDomain);
    }
  }

  const excluded = new Set<string>(BLOCKED_HOSTS);
  const excludedRecord = asRecord(root.excluded);
  if (excludedRecord) {
    for (const key of Object.keys(excludedRecord)) {
      const domain = cleanDomain(key);
      if (domain) excluded.add(domain);
    }
  }

  const sites = asRecord(root.sites);
  const site = sites ? asRecord(sites[THIS_HOST]) : null;
  const rawSisters = site?.sisters;
  if (!Array.isArray(rawSisters)) return [];

  const seen = new Set<string>();
  const apps: SisterApp[] = [];
  for (const raw of rawSisters) {
    const sister = asRecord(raw);
    if (!sister) continue;
    const cleaned =
      cleanDomain(sister.d) ?? cleanDomain(sister.domain) ?? cleanDomain(sister.u);
    if (!cleaned) continue;
    const domain = aliases.get(cleaned) ?? cleaned;
    if (excluded.has(domain) || seen.has(domain)) continue;

    const name = cleanText(sister.n ?? sister.name, 80) || domain;
    const description = cleanText(sister.p ?? sister.description, 160);
    seen.add(domain);
    apps.push(makeSister(domain, name, description));
    if (apps.length >= 5) break;
  }
  return apps;
}

let cache: { expiresAt: number; data: SisterApp[] } | null = null;
let inflight: Promise<SisterApp[]> | null = null;

/**
 * Fetch this host's sister apps from the feed, server-side, with a cached
 * copy. Never throws: on any failure it returns the fallback links.
 */
export async function getSisterApps(): Promise<SisterApp[]> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.data;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await fetch(FEED_URL, {
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 86400 },
      });
      if (!res.ok) throw new Error(`Feed request failed: ${res.status} ${res.statusText}`);
      const feed: unknown = await res.json();
      const apps = sisterAppsFromFeed(feed);
      const data = apps.length > 0 ? apps : FALLBACK_SISTER_APPS;
      cache = {
        expiresAt: Date.now() + (apps.length > 0 ? DAY_MS : FALLBACK_CACHE_MS),
        data,
      };
      return data;
    } catch {
      cache = { expiresAt: Date.now() + FALLBACK_CACHE_MS, data: FALLBACK_SISTER_APPS };
      return FALLBACK_SISTER_APPS;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}
