# LocalHive

LocalHive is a free, friendly, privacy-first web app that helps adults (18+) meet nearby people
through shared interests. Members join local interest groups, create or RSVP to small local
events, and message each other once connected. Profiles show suburb and approximate distance
only — never exact addresses.

## Folder map

```
apps/
  web/                     # Next.js 16 App Router web app
    src/
      app/
        (app)/             # Signed-in and public pages (with the app shell)
          page.tsx         # Home
          groups/          # Groups list, detail, category
          events/          # Events list, detail, organiser tools, category
          people/          # People nearby
          connections/     # Connection requests and list
          messages/        # Message threads
          profile/         # My profile and settings
          onboarding/      # Profile set-up wizard
          invite/          # Invite a friend
          admin/           # Admin dashboard
          browse/          # Hub page listing all sections
          about|faq|safety|guidelines|terms|privacy|contact/
        (public)/          # Server-rendered SEO pages
          groups/category/[category]/
          events/category/[category]/
          near/[country]/[state]/[suburb]/
          interests/[interest]/
        account/           # Sign up, sign in, sign out
        api/               # Backend API routes (serverless functions)
        robots.ts          # /robots.txt
        sitemap.ts         # /sitemap.xml
        llms.txt/route.ts  # /llms.txt
        layout.tsx         # Root layout — lang, dir, JSON-LD
      components/          # Shared UI components
      lib/                 # Config, auth, SEO, i18n, moderation helpers
  mobile/                  # Expo (React Native) app — not the focus of this build
docs/
  ROUTES.md                # Every page and API route with purpose and inputs
```

## Database tables

| Table | Fields |
|---|---|
| `user` | id, name, email, emailVerified, image, createdAt, updatedAt, invited_by |
| `account` | id, userId, accountId, providerId, accessToken, refreshToken, scope, idToken, password, issuer, timestamps |
| `session` | id, userId, token, expiresAt, ipAddress, userAgent, timestamps |
| `verification` | id, identifier, value, expiresAt, timestamps |
| `profiles` | id, display_name, bio, avatar_url, suburb, state_region, country, postcode, latitude, longitude, interests[], verification_level, is_organisation, profile_visibility, max_visibility_km, show_distance, role, is_suspended, suspension_reason, suspended_until, is_paused, onboarded, invite_code, created_at, last_active_at |
| `groups` | id, slug, name, description, category, suburb, latitude, longitude, visibility, owner_id, created_at |
| `group_members` | group_id, user_id, role (owner/helper/member), joined_at |
| `group_posts` | id, group_id, author_id, body, created_at |
| `events` | id, slug, title, description, start_at, end_at, venue_text, venue_name, latitude, longitude, category, group_id, organiser_id, capacity, status, cancelled_at, created_at |
| `event_rsvps` | event_id, user_id, status (going/maybe), waitlisted, created_at |
| `event_checklists` | event_id, public_place, time_note, accessibility, contact_plan, weather_backup, updated_at |
| `organiser_broadcasts` | id, event_id, sender_id, body, created_at |
| `date_polls` | id, group_id, title, created_by, status, winning_option_id, created_at |
| `date_poll_options` | id, poll_id, option_date, created_at |
| `date_poll_votes` | poll_id, option_id, user_id, created_at |
| `connections` | id, requester_id, receiver_id, status (pending/accepted/declined), note, created_at |
| `messages` | id, sender_id, receiver_id, body, read_at, held_for_review, released_at, created_at |
| `blocks` | blocker_id, blocked_id, created_at |
| `notifications` | id, user_id, type, body, link, read_at, created_at |
| `notification_prefs` | user_id, type, enabled |
| `reports` | id, reporter_id, target_type, target_id, reason, note, status, handled_by, auto_flagged, hidden_content, created_at |
| `appeals` | id, user_id, message, status, handled_by, created_at |
| `review_requests` | id, user_id, kind (profile/organisation), note, status, handled_by, created_at |
| `feedback` | id, user_id, page, kind, message, email, status, created_at |
| `audit_log` | id, actor_id, action, detail, created_at |
| `places` | id, suburb, postcode, state_region, country, latitude, longitude |

## Environment variables and secrets

Names only — never commit real values.

| Name | What it is for |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon serverless). Required. |
| `AUTH_SECRET` / `BETTER_AUTH_SECRET` | Secret used to sign session tokens. Required. |
| `AUTH_URL` / `BETTER_AUTH_URL` | The app's own URL, used by better-auth for CSRF and redirects. Required. |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Comma-separated list of extra origins to trust (published domains). Optional. |
| `SITE_URL` | Canonical base URL used for SEO tags, sitemap and robots. Set in `src/lib/seo.ts`. |
| `ANYTHING_PROJECT_TOKEN` | Platform token for integration calls. Anything-only. |
| `NEXT_PUBLIC_CREATE_BASE_URL` | Platform integration root domain. Anything-only. |
| `NEXT_PUBLIC_CREATE_HOST` | Platform host for the published app. Anything-only. |
| `NEXT_PUBLIC_CREATE_APP_URL` | Platform app URL. Anything-only. |
| `EXPO_PUBLIC_*` | Mobile app variables (upload, maps, proxy). Not used by the web app. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google sign-in. Optional — only if social sign-in is enabled. |
| `APPLE_CLIENT_ID` / `APPLE_CLIENT_SECRET` | Apple sign-in. Optional. |
| `STRIPE_SECRET_KEY` | Not used — LocalHive has no payments. |

## How to run it locally

1. Install Node.js 20+ and PostgreSQL 17 (or use a Neon free tier).
2. `cd apps/web`
3. `yarn install`
4. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` and `BETTER_AUTH_SECRET`.
5. Create the tables: `psql "$DATABASE_URL" < db/schema.sql`
6. Optionally seed demo data: `npx tsx db/seed.ts`
7. `yarn dev` — the app runs at http://localhost:3000.

## How to build it

1. `cd apps/web`
2. `yarn build`
3. `yarn start` — serves the production build.

## Tests

```bash
cd apps/web
npm test
```

See `docs/TESTING.md` for what is covered and the manual phone checks to do before launch.

## Health check

`GET /api/health` returns `{"ok":true,"version":"1.0.0","db":"ok"}` — used by uptime monitors.

## Becoming the first admin

The admin area at `/admin` is closed until an admin exists.

1. Sign up normally.
2. Visit `/admin` — a "First-time setup" panel appears.
3. Press **Become the first admin**. This works exactly once; afterwards the endpoint is permanently disabled.

To change who is admin afterwards, run SQL on the server:

```sql
UPDATE profiles SET role = 'admin' WHERE id = '<new-admin-user-id>';
UPDATE profiles SET role = 'member' WHERE id = '<old-admin-user-id>';
```

Every admin action is written to the `audit_log` table with who and when. Admin pages are
`noindex` and never appear in the sitemap.

## Moving to our own server

Step-by-step for a plain Linux VPS (Ubuntu 22.04+) with Node and PostgreSQL.

### 1. Install Node and PostgreSQL

```bash
sudo apt update
sudo apt install -y nodejs npm postgresql
sudo -u postgres createuser --superuser $USER
createdb localhive
```

### 2. Import the database

Export from Neon (or the current host):

```bash
pg_dump "$NEON_DATABASE_URL" --no-owner --no-privileges > localhive.sql
```

Import into the VPS:

```bash
psql -d localhive < localhive.sql
```

### 3. Set the environment

Create `/opt/localhive/.env.local`:

```
DATABASE_URL=postgresql://localhost/localhive
BETTER_AUTH_SECRET=<generate with: openssl rand -base64 32>
BETTER_AUTH_URL=https://your-domain.example
SITE_URL=https://your-domain.example
```

### 4. Build and run

```bash
git clone <your-repo> /opt/localhive/app
cd /opt/localhive/app/apps/web
yarn install
yarn build
yarn start  # listens on port 3000
```

### 5. Reverse proxy with nginx

```nginx
server {
  server_name your-domain.example;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Then get a certificate: `sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx`.

### 6. Keep it running

```bash
sudo npm install -g pm2
pm2 start yarn --name localhive -- start
pm2 save
pm2 startup
```

### Anything-only features and what to replace them with

| Anything-only | What it does | Replace with |
|---|---|---|
| `@/app/api/utils/sql` | Neon serverless driver | `pg` or `postgres` npm package with the same tagged-template API |
| `ANYTHING_PROJECT_TOKEN` + `NEXT_PUBLIC_CREATE_BASE_URL` | Platform integration calls | Not used by LocalHive — safe to remove |
| `@/utils/useUpload` | Platform file upload (Uploadcare) | S3 presigned uploads or a local `/uploads` folder |
| `@/lib/auth.ts` (platform-managed OAuth env vars) | Social sign-in credentials injected by the platform | Set `GOOGLE_CLIENT_ID`/`SECRET` yourself |
| `process.env.NEXT_PUBLIC_CREATE_*` | Platform routing and hosting | Your own domain and `SITE_URL` |

## Settings

### SITE_URL

`SITE_URL` is the canonical base URL used for every SEO tag, the sitemap, robots.txt and
llms.txt. It is defined once in `apps/web/src/lib/seo.ts`:

```ts
export const SITE_URL = 'https://neighborlocal.community';
```

Change this single value when self-hosting under your own domain. Every canonical URL, Open Graph
tag, sitemap entry and breadcrumb updates automatically.
