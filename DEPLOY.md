# Deploying LocalHive

Short guide for self-hosting on your own Linux server (Node 22 + PostgreSQL + nginx).

## Requirements

- Node.js 22 (see `.nvmrc`) and Corepack for Yarn 4 (`packageManager` in `package.json`).
- A PostgreSQL database.
- (Optional) S3-compatible storage for uploads.

## Install

From the project root:

```bash
corepack enable
YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install
```

## Build

```bash
cd apps/web && yarn build
```

## Start

```bash
cd apps/web && yarn start -p "${PORT:-4000}"
```

`yarn start` runs `next start`; it uses the port you pass with `-p` (or a `PORT` value).
Put nginx in front and proxy to that port. Run it under a process manager (systemd, pm2, …).

## Environment variables

Names only — set the values on the server. Required to run: `DATABASE_URL`, `APP_URL`,
`BETTER_AUTH_SECRET`.

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `APP_URL` | The app's public URL, no trailing slash (required) |
| `BETTER_AUTH_SECRET` | Session signing secret (required) |
| `BETTER_AUTH_URL` | Auth base URL if it differs from `APP_URL` |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Extra trusted origins, comma-separated |
| `GOOGLE_CLIENT_ID` | Google sign-in (only enabled when set) |
| `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `NEXT_PUBLIC_AUTH_PROVIDERS` | Providers shown on the sign-in buttons, e.g. `google,apple` |
| `APPLE_CLIENT_ID` | Apple sign-in (only enabled when set) |
| `APPLE_CLIENT_SECRET` | Apple sign-in |
| `APPLE_APP_BUNDLE_IDENTIFIER` | Apple native sign-in |
| `MESSAGES_ENABLED` | Member messages; off unless `true` |
| `SITE_URL` | Optional SEO fallback; `APP_URL` wins |
| `S3_BUCKET` | Optional S3-compatible upload bucket |
| `S3_ACCESS_KEY_ID` | Optional |
| `S3_SECRET_ACCESS_KEY` | Optional |
| `S3_REGION` | Optional |
| `S3_ENDPOINT` | Optional (S3-compatible stores, e.g. Cloudflare R2) |
| `S3_PUBLIC_URL` | Optional public base URL for the bucket |

Google/Apple sign-in and S3 uploads stay off until their keys are set; the rest of the
app works without them. Uploads fall back to the database when `S3_BUCKET` is unset.
