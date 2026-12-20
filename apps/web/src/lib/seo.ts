/**
 * Single source of truth for the canonical site URL.
 *
 * Reads `APP_URL` first, then `SITE_URL`, falling back to the production
 * canonical host. Any trailing slash is stripped so URLs never double up.
 */
function resolveSiteUrl(): string {
  const raw = process.env.APP_URL || process.env.SITE_URL || 'https://neighborlocal.community';
  return raw.replace(/\/+$/, '');
}

export const SITE_URL = resolveSiteUrl();

export const SITE_NAME = 'LocalHive';

export const SITE_DESCRIPTION =
  'Meet nearby people through shared interests, join local groups, and create small local events. Free, friendly and privacy-first. For adults 18+.';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Stable default social share image (1200x630, served from `public/`). Used by
 * every page that does not pass its own artwork, so shared links always show a
 * preview picture.
 */
export const DEFAULT_OG_IMAGE = {
  url: absoluteUrl('/og-image.png'),
  width: 1200,
  height: 630,
  alt: 'LocalHive logo: a golden honeycomb on a teal background',
} as const;

export type PageSeo = {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  ogType?: 'website' | 'article' | 'profile';
  /** Absolute social image. Overrides the site default when the page has its own. */
  ogImage?: { url: string; width: number; height: number; alt?: string };
};

/** Build Next.js metadata for a page, with canonical, OG and Twitter tags. */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
  ogType = 'website',
  ogImage,
}: PageSeo) {
  const url = absoluteUrl(path);
  const fullTitle = title.length < 60 ? title : title.slice(0, 57) + '…';
  const fullDesc = description.length < 155 ? description : description.slice(0, 152) + '…';
  const image = ogImage ?? DEFAULT_OG_IMAGE;
  const imageAlt = image.alt ?? `${fullTitle} share image`;
  return {
    title: fullTitle,
    description: fullDesc,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description: fullDesc,
      url,
      siteName: SITE_NAME,
      type: ogType,
      locale: 'en_AU',
      images: [{ url: image.url, width: image.width, height: image.height, alt: imageAlt }],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: fullTitle,
      description: fullDesc,
      images: [{ url: image.url, alt: imageAlt }],
    },
  };
}
