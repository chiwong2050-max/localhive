/**
 * Mock for the sql utility. Tests import this via vi.mock('@/app/api/utils/sql').
 * The mock exposes `__setRows` to control what queries return and `__queries`
 * to inspect what was executed.
 */
export function makeSqlMock() {
  const state = {
    queries: [] as { text: string; values: unknown[] }[],
    // Default: any SELECT returns [], INSERT/UPDATE/DELETE returns [{ id: 1 }]
    handler: null as null | ((text: string, values: unknown[]) => unknown[]),
  };

  const sqlMock = Object.assign(
    async (strings: TemplateStringsArray | string, ...values: unknown[]) => {
      const text = typeof strings === 'string' ? strings : strings.join('?');
      state.queries.push({ text, values });
      if (state.handler) return state.handler(text, values);
      const t = text.trim().toUpperCase();
      if (t.startsWith('SELECT')) return [];
      return [{ id: 1 }];
    },
    {
      query: null as unknown,
      transaction: async (queries: unknown[]) => {
        if (Array.isArray(queries)) {
          return Promise.all(queries);
        }
        return queries;
      },
      __setRows: (rows: unknown[] | ((text: string, values: unknown[]) => unknown[])) => {
        state.handler = typeof rows === 'function' ? rows : () => rows;
      },
      __queries: state.queries,
      __state: state,
    }
  );
  sqlMock.query = sqlMock;
  return sqlMock;
}

/** A Request builder for API route handlers. */
export function makeRequest(
  url: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}
): Request {
  const { method = 'GET', body, headers = {} } = init;
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/** Standard route params promise. */
export function makeParams(params: Record<string, string>) {
  return Promise.resolve(params);
}
