/**
 * Feature flags for self-hosting.
 *
 * Everything here is OFF by default so a fresh deployment starts closed and the
 * admin opts in deliberately with an environment variable. Values are read from
 * the `NEXT_PUBLIC_*` copies next.config.js inlines at build time, falling back
 * to the plain name, so the same flag works in server and browser code.
 */
function isEnabled(value: string | undefined): boolean {
  const v = (value ?? '').trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes' || v === 'on';
}

/**
 * Member-to-member messages. When off, the Messages menu link, the /messages
 * page and /api/messages are all closed. Turn on with MESSAGES_ENABLED=true.
 */
export const MESSAGES_ENABLED = isEnabled(
  process.env.NEXT_PUBLIC_MESSAGES_ENABLED ?? process.env.MESSAGES_ENABLED
);
