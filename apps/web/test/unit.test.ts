import { describe, it, expect } from 'vitest';
import { PAGE_SIZE } from '@/lib/constants';
import {
  maskProfanity,
  hasProfanity,
  validateEmail,
  validateLength,
  stripHtml,
} from '@/lib/moderation';
import { SITE_URL, absoluteUrl, pageMetadata } from '@/lib/seo';
import { haversineKm } from '@/lib/server';

describe('pagination maths', () => {
  it('PAGE_SIZE is a positive number', () => {
    expect(PAGE_SIZE).toBeGreaterThan(0);
    expect(Number.isInteger(PAGE_SIZE)).toBe(true);
  });

  it('computes page counts correctly', () => {
    const pages = (total: number, size = PAGE_SIZE) => Math.max(1, Math.ceil(total / size));
    expect(pages(0)).toBe(1);
    expect(pages(1)).toBe(1);
    expect(pages(20)).toBe(1);
    expect(pages(21)).toBe(2);
    expect(pages(100)).toBe(5);
    expect(pages(101)).toBe(6);
  });

  it('computes offsets correctly', () => {
    const offset = (page: number, size = PAGE_SIZE) => (page - 1) * size;
    expect(offset(1)).toBe(0);
    expect(offset(2)).toBe(PAGE_SIZE);
    expect(offset(5)).toBe(PAGE_SIZE * 4);
  });
});

describe('distance rounding', () => {
  it('rounds to the nearest km, minimum 1', () => {
    const round = (km: number | null) => (km !== null ? Math.max(1, Math.round(km)) : null);
    expect(round(0.2)).toBe(1);
    expect(round(2.4)).toBe(2);
    expect(round(2.5)).toBe(3);
    expect(round(4.6)).toBe(5);
    expect(round(null)).toBe(null);
  });
});

describe('haversine formula', () => {
  it('produces a valid SQL expression', () => {
    const expr = haversineKm(-37.8, 144.9, 'g.latitude', 'g.longitude');
    expect(expr).toContain('6371');
    expect(expr).toContain('g.latitude');
    expect(expr).toContain('g.longitude');
  });
});

describe('form validation', () => {
  it('accepts valid emails', () => {
    expect(validateEmail('a@b.co')).toBe(true);
    expect(validateEmail('user+tag@example.com')).toBe(true);
  });
  it('rejects invalid emails', () => {
    expect(validateEmail('nope')).toBe(false);
    expect(validateEmail('a@b')).toBe(false);
    expect(validateEmail('@b.com')).toBe(false);
  });
  it('enforces length limits', () => {
    expect(validateLength('hi', 1000)).toBe(true);
    expect(validateLength('x'.repeat(1001), 1000)).toBe(false);
  });
  it('strips HTML from user text', () => {
    expect(stripHtml('<script>alert(1)</script>hello')).toBe('alert(1)hello');
    expect(stripHtml('plain text')).toBe('plain text');
  });
});

describe('profanity filter', () => {
  it('detects banned words', () => {
    expect(hasProfanity('this is shit')).toBe(true);
    expect(hasProfanity('clean text')).toBe(false);
  });
  it('masks banned words in public text', () => {
    const masked = maskProfanity('this is shit');
    expect(masked).not.toContain('shit');
    expect(masked).toContain('*');
  });
  it('leaves clean text alone', () => {
    expect(maskProfanity('a lovely walk in the park')).toBe('a lovely walk in the park');
  });
});

describe('SEO config', () => {
  it('uses the single SITE_URL config value', () => {
    expect(SITE_URL).toBe('https://neighborlocal.community');
    expect(absoluteUrl('/groups')).toBe('https://neighborlocal.community/groups');
  });
  it('builds metadata with canonical, OG and Twitter tags', () => {
    const meta = pageMetadata({ title: 'Test page', description: 'A test.', path: '/test' });
    expect(meta.alternates.canonical).toBe('https://neighborlocal.community/test');
    expect(meta.openGraph.url).toBe('https://neighborlocal.community/test');
    expect(meta.twitter.card).toBe('summary_large_image');
    expect(meta.robots).toEqual({ index: true, follow: true });
  });
  it('adds a default share image with alt text when the page has none', () => {
    const meta = pageMetadata({ title: 'Test page', description: 'A test.', path: '/test' });
    expect(meta.openGraph.images).toEqual([
      {
        url: 'https://neighborlocal.community/og-image.png',
        width: 1200,
        height: 630,
        alt: 'LocalHive logo: a golden honeycomb on a teal background',
      },
    ]);
    expect(meta.twitter.images).toEqual([
      {
        url: 'https://neighborlocal.community/og-image.png',
        alt: 'LocalHive logo: a golden honeycomb on a teal background',
      },
    ]);
  });
  it('keeps a page\u2019s own share image and alt when one is passed', () => {
    const meta = pageMetadata({
      title: 'Test page',
      description: 'A test.',
      path: '/test',
      ogImage: {
        url: 'https://neighborlocal.community/_pie/x-og.jpg',
        width: 1200,
        height: 630,
        alt: 'X interest illustration',
      },
    });
    expect(meta.openGraph.images).toEqual([
      {
        url: 'https://neighborlocal.community/_pie/x-og.jpg',
        width: 1200,
        height: 630,
        alt: 'X interest illustration',
      },
    ]);
    expect(meta.twitter.images).toEqual([
      { url: 'https://neighborlocal.community/_pie/x-og.jpg', alt: 'X interest illustration' },
    ]);
  });
  it('falls back to the page title for alt text on a custom image', () => {
    const meta = pageMetadata({
      title: 'Test page',
      description: 'A test.',
      path: '/test',
      ogImage: { url: 'https://neighborlocal.community/_pie/x-og.jpg', width: 1200, height: 630 },
    });
    expect(meta.openGraph.images).toEqual([
      expect.objectContaining({ alt: 'Test page share image' }),
    ]);
  });
  it('marks pages noindex when asked', () => {
    const meta = pageMetadata({ title: 'X', description: 'X', path: '/x', noindex: true });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });
  it('keeps titles under 60 characters', () => {
    const meta = pageMetadata({ title: 'X'.repeat(100), description: 'X', path: '/x' });
    expect((meta.title as string).length).toBeLessThanOrEqual(60);
  });
});
