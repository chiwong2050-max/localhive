import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeSqlMock, makeRequest } from './helpers';

vi.mock('@/app/api/utils/sql', () => ({ default: makeSqlMock() }));

import sql from '@/app/api/utils/sql';
import { GET as adminGET } from '@/app/api/admin/route';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { GET as llmsGET } from '@/app/llms.txt/route';

const mock = sql as unknown as ReturnType<typeof makeSqlMock>;

beforeEach(() => {
  mock.__queries.length = 0;
  mock.__setRows([]);
});

describe('admin access control', () => {
  it('refuses signed-out visitors', async () => {
    // getFullUser returns null without a session — the route must not leak data
    const res = await adminGET(makeRequest('http://localhost/api/admin?view=stats'));
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.authorised).toBe(false);
  });
});

describe('robots.txt output', () => {
  it('allows all crawlers and disallows private areas', () => {
    const r = robots();
    expect(r.sitemap).toBe('https://neighborlocal.community/sitemap.xml');
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const main = rules[0] as { allow: string; disallow: string[] };
    expect(main.allow).toBe('/');
    for (const path of ['/admin', '/account', '/api']) {
      expect(main.disallow).toContain(path);
    }
  });
});

describe('llms.txt output', () => {
  it('returns plain text describing LocalHive', async () => {
    const res = await llmsGET();
    expect(res.headers.get('content-type')).toContain('text/plain');
    const text = await res.text();
    expect(text).toContain('# LocalHive');
    expect(text).toContain('https://neighborlocal.community');
  });
});

describe('sitemap.xml output', () => {
  it('lists only indexable pages with real content', async () => {
    mock.__setRows((text) => {
      if (text.includes('FROM groups')) return [{ slug: 'walking-club', created_at: '2026-01-01' }];
      if (text.includes('FROM events')) return [{ slug: 'park-walk', created_at: '2026-01-02' }];
      return [];
    });
    const urls = await sitemap();
    const all = urls as { url: string; priority: number }[];
    // Static pages present
    expect(all.some((u) => u.url.endsWith('/'))).toBe(true);
    expect(all.some((u) => u.url.endsWith('/groups'))).toBe(true);
    expect(all.some((u) => u.url.endsWith('/faq'))).toBe(true);
    // Database pages present
    expect(all.some((u) => u.url.endsWith('/groups/walking-club'))).toBe(true);
    expect(all.some((u) => u.url.endsWith('/events/park-walk'))).toBe(true);
    // No private pages
    for (const u of all) {
      expect(u.url).not.toContain('/admin');
      expect(u.url).not.toContain('/account');
      expect(u.url).not.toContain('/api');
      expect(u.url).not.toContain('/people');
      expect(u.url).not.toContain('/messages');
      expect(u.url).not.toContain('/profile');
    }
  });

  it('only lists interest pages that have public groups or upcoming events', async () => {
    mock.__setRows((text) => {
      if (text.includes('SELECT DISTINCT category FROM groups')) return [{ category: 'Crafts' }];
      if (text.includes('SELECT DISTINCT category FROM events')) {
        return [{ category: 'Board games' }];
      }
      return [];
    });
    const urls = await sitemap();
    const all = urls as { url: string }[];
    expect(all.some((u) => u.url.endsWith('/interests/Crafts'))).toBe(true);
    expect(all.some((u) => u.url.endsWith('/interests/Board%20games'))).toBe(true);
    expect(all.some((u) => u.url.endsWith('/interests/Pets'))).toBe(false);
    expect(all.some((u) => u.url.endsWith('/interests/Languages'))).toBe(false);
  });

  it('caps at 5,000 URLs', async () => {
    mock.__setRows((text) => {
      if (text.includes('FROM groups')) {
        return Array.from({ length: 3000 }, (_, i) => ({
          slug: `g${i}`,
          created_at: '2026-01-01',
        }));
      }
      if (text.includes('FROM events')) {
        return Array.from({ length: 3000 }, (_, i) => ({
          slug: `e${i}`,
          created_at: '2026-01-01',
        }));
      }
      return [];
    });
    const urls = await sitemap();
    expect((urls as unknown[]).length).toBeLessThanOrEqual(5000);
  });

  it('falls back to static pages when the database is unavailable', async () => {
    mock.__setRows(() => {
      throw new Error('db down');
    });
    const urls = await sitemap();
    expect((urls as unknown[]).length).toBeGreaterThan(0);
  });
});
