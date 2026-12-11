import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeSqlMock, makeRequest } from './helpers';

vi.mock('@/app/api/utils/sql', () => ({ default: makeSqlMock() }));

import sql from '@/app/api/utils/sql';
import { GET as groupsGET, POST as groupsPOST } from '@/app/api/groups/route';
import { GET as eventsGET, POST as eventsPOST } from '@/app/api/events/route';
import { GET as placesGET } from '@/app/api/places/route';
import { POST as feedbackPOST } from '@/app/api/feedback/route';
import { GET as messagesGET, POST as messagesPOST } from '@/app/api/messages/route';
import { MESSAGES_ENABLED } from '@/lib/features';

const mock = sql as unknown as ReturnType<typeof makeSqlMock>;

beforeEach(() => {
  mock.__queries.length = 0;
  mock.__setRows([]);
});

describe('GET /api/groups', () => {
  it('returns a paginated list with total', async () => {
    mock.__setRows((text) => {
      if (text.includes('COUNT(*)')) return [{ c: 25 }];
      return [{ id: 1, slug: 'walking', name: 'Walking', member_count: 3, distance_km: 2.4 }];
    });
    const res = await groupsGET(makeRequest('http://localhost/api/groups'));
    const data = await res.json();
    expect(data.total).toBe(25);
    expect(data.page).toBe(1);
    expect(data.pageSize).toBeGreaterThan(0);
    expect(Array.isArray(data.groups)).toBe(true);
  });

  it('rounds distance to the nearest km', async () => {
    mock.__setRows((text) => {
      if (text.includes('FROM places')) return [{ latitude: -37.8, longitude: 144.96 }];
      if (text.includes('COUNT(*)::int AS c FROM groups')) return [{ c: 1 }];
      return [{ id: 1, slug: 'x', name: 'X', member_count: 1, distance_km: 4.6 }];
    });
    const res = await groupsGET(makeRequest('http://localhost/api/groups?near=Carlton 3053'));
    const data = await res.json();
    expect(data.groups[0].distance_km).toBe(5);
  });

  it('rejects a page number below 1', async () => {
    mock.__setRows([{ c: 0 }]);
    const res = await groupsGET(makeRequest('http://localhost/api/groups?page=-3'));
    const data = await res.json();
    expect(data.page).toBe(1);
  });

  it('accepts sort options without erroring', async () => {
    mock.__setRows([{ c: 0 }]);
    for (const sort of ['nearest', 'az', 'newest']) {
      const res = await groupsGET(makeRequest(`http://localhost/api/groups?sort=${sort}`));
      expect(res.status).toBe(200);
    }
  });
});

describe('POST /api/groups', () => {
  it('refuses when not signed in', async () => {
    const res = await groupsPOST(
      makeRequest('http://localhost/api/groups', { method: 'POST', body: { name: 'X' } })
    );
    expect(res.status).toBe(401);
  });
});

describe('GET /api/events', () => {
  it('returns a paginated list', async () => {
    mock.__setRows((text) => {
      if (text.includes('COUNT(*)')) return [{ c: 7 }];
      return [{ id: 1, slug: 'e', title: 'E', going_count: 2, distance_km: null }];
    });
    const res = await eventsGET(makeRequest('http://localhost/api/events'));
    const data = await res.json();
    expect(data.total).toBe(7);
    expect(data.page).toBe(1);
  });

  it('accepts the date filters', async () => {
    mock.__setRows([{ c: 0 }]);
    for (const date of ['today', 'weekend', 'week', 'month']) {
      const res = await eventsGET(makeRequest(`http://localhost/api/events?date=${date}`));
      expect(res.status).toBe(200);
    }
  });

  it('refuses event creation when not signed in', async () => {
    const res = await eventsPOST(
      makeRequest('http://localhost/api/events', {
        method: 'POST',
        body: { title: 'X', start_at: '2026-12-25T10:00' },
      })
    );
    expect(res.status).toBe(401);
  });
});

describe('GET /api/places', () => {
  it('returns an empty list for a 1-character query', async () => {
    const res = await placesGET(makeRequest('http://localhost/api/places?q=c'));
    expect(await res.json()).toEqual([]);
  });

  it('returns suggestions for a 2-character query', async () => {
    mock.__setRows([
      { id: 1, suburb: 'Carlton', postcode: '3053', state_region: 'VIC', country: 'Australia' },
    ]);
    const res = await placesGET(makeRequest('http://localhost/api/places?q=carl'));
    const data = await res.json();
    expect(data.length).toBe(1);
    expect(data[0].suburb).toBe('Carlton');
  });

  it('supports hierarchical browse modes', async () => {
    mock.__setRows([{ country: 'Australia', places: 10 }]);
    const res = await placesGET(makeRequest('http://localhost/api/places?mode=countries'));
    const data = await res.json();
    expect(data[0].country).toBe('Australia');
  });
});

describe('POST /api/feedback', () => {
  it('rejects an empty message', async () => {
    const res = await feedbackPOST(
      makeRequest('http://localhost/api/feedback', { method: 'POST', body: { message: '' } })
    );
    expect(res.status).toBe(400);
  });

  it('silently accepts when the spam trap is filled', async () => {
    const res = await feedbackPOST(
      makeRequest('http://localhost/api/feedback', {
        method: 'POST',
        body: { message: 'hi', website: 'http://spam.example' },
      })
    );
    expect(res.status).toBe(200);
    const inserts = mock.__queries.filter((q) =>
      q.text.toUpperCase().includes('INSERT INTO feedback')
    );
    expect(inserts.length).toBe(0);
  });

  it('stores a valid message', async () => {
    const res = await feedbackPOST(
      makeRequest('http://localhost/api/feedback', {
        method: 'POST',
        body: { message: 'Great app', kind: 'idea', page: '/faq' },
      })
    );
    expect(res.status).toBe(200);
    const inserts = mock.__queries.filter((q) =>
      q.text.toUpperCase().includes('INSERT INTO FEEDBACK')
    );
    expect(inserts.length).toBe(1);
  });
});

describe('messages feature flag', () => {
  it('keeps messages off while MESSAGES_ENABLED is false', async () => {
    expect(MESSAGES_ENABLED).toBe(false);

    const getRes = await messagesGET(makeRequest('http://localhost/api/messages'));
    expect(getRes.status).toBe(404);
    expect((await getRes.json()).error).toContain('turned off');

    const postRes = await messagesPOST(
      makeRequest('http://localhost/api/messages', {
        method: 'POST',
        body: { to: 'someone', body: 'hello' },
      })
    );
    expect(postRes.status).toBe(404);
    expect((await postRes.json()).error).toContain('turned off');

    // Nothing should have been written to the messages table
    const inserts = mock.__queries.filter((q) =>
      q.text.toUpperCase().includes('INSERT INTO messages')
    );
    expect(inserts.length).toBe(0);
  });
});
