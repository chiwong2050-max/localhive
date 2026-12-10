import { describe, it, expect } from 'vitest';
import { PAGE_SIZE } from '@/lib/constants';
import {
  maskProfanity,
  hasProfanity,
  validateEmail,
  validateLength,
  stripHtml,
} from '@/lib/moderation';
import { LOCALES, pickLocale, isRtl, t, DEFAULT_LOCALE } from '@/lib/i18n';
import { SITE_URL, absoluteUrl, pageMetadata } from '@/lib/seo';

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
  it('produces a valid SQL expression', async () => {
    const { haversineKm } = await import('@/lib/server');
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

describe('i18n', () => {
  it('supports all 11 locales', () => {
    expect(LOCALES.length).toBe(11);
    expect(LOCALES).toContain('en');
    expect(LOCALES).toContain('ar');
    expect(LOCALES).toContain('hi');
  });
  it('Arabic is right-to-left', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('en')).toBe(false);
  });
  it('falls back to English for unknown locales', () => {
    expect(pickLocale(undefined, 'xx')).toBe(DEFAULT_LOCALE);
    expect(pickLocale('fr-CA,fr;q=0.9')).toBe('fr');
    expect(pickLocale('de-DE,de;q=0.9,en;q=0.8')).toBe('de');
  });
  it('translates keys with real translations, not placeholders', () => {
    expect(t('es', 'nav.home')).toBe('Inicio');
    expect(t('fr', 'nav.home')).toBe('Accueil');
    expect(t('de', 'nav.home')).toBe('Startseite');
    expect(t('ja', 'nav.home')).toBe('ホーム');
    expect(t('ar', 'nav.home')).toBe('الرئيسية');
    expect(t('hi', 'nav.home')).toBe('होम');
    // Unknown keys fall back to the key itself
    expect(t('en', 'nonexistent.key')).toBe('nonexistent.key');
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
    expect(meta.twitter.card).toBe('summary');
    expect(meta.robots).toEqual({ index: true, follow: true });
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
