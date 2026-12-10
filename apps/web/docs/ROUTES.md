# LocalHive — Routes

## Pages

| Route | Purpose | Who | Inputs |
|---|---|---|---|
| `/` | Home — what LocalHive is, how it works, search | Public | — |
| `/browse` | Hub listing all main sections | Public | — |
| `/groups` | Groups list with search, filters, sort, pagination | Public | `?q`, `?near`, `?category`, `?sort`, `?page` |
| `/groups/[slug]` | Group detail — About, Members, Posts, Planning, Events tabs | Public (members see more) | `slug` |
| `/groups/category/[category]` | Server-rendered category listing | Public | `category` |
| `/events` | Events list with date filters, search, sort, pagination | Public | `?q`, `?near`, `?category`, `?date`, `?sort`, `?page` |
| `/events/[slug]` | Event detail — RSVP, waitlist, calendar, share, cancel | Public (RSVP needs sign-in) | `slug` |
| `/events/[slug]/organiser` | Organiser tools — attendees, message all, checklist | Organiser only | `slug` |
| `/events/category/[category]` | Server-rendered category listing | Public | `category` |
| `/near/[country]/[state]/[suburb]` | Area page — nearby public groups and events | Public | `country`, `state`, `suburb` |
| `/interests/[interest]` | Interest page — matching groups and events | Public | `interest` |
| `/people` | People nearby — best match, filters, connect | Signed in | `?q`, `?interest`, `?maxkm`, `?verified`, `?sort`, `?page` |
| `/connections` | Connection requests and list | Signed in | — |
| `/messages` | Message threads and conversation view | Signed in | `?with` |
| `/profile` | My profile and settings — edit, pause, delete | Signed in | — |
| `/onboarding` | Profile set-up wizard (3 steps) | Signed in | — |
| `/invite` | Personal invite link, share, real invite count | Signed in | — |
| `/admin` | Admin dashboard — stats, tables, bulk actions, CSV | Admin + moderator | `?view`, `?q`, `?page`, `?format` |
| `/account/signup` | Create account | Public | email, password |
| `/account/signin` | Sign in | Public | email, password |
| `/account/logout` | Sign out | Signed in | — |
| `/about` | About LocalHive | Public | — |
| `/faq` | Frequently asked questions | Public | — |
| `/safety` | Safety Centre | Public | — |
| `/guidelines` | Community Guidelines | Public | — |
| `/terms` | Terms of Use | Public | — |
| `/privacy` | Privacy Policy | Public | — |
| `/contact` | Contact form | Public | — |
| `/robots.txt` | Crawler rules | Public | — |
| `/sitemap.xml` | Sitemap (splits past 5,000 URLs) | Public | — |
| `/llms.txt` | Plain description for AI crawlers | Public | — |

## API routes

| Route | Purpose | Who | Inputs |
|---|---|---|---|
| `GET/POST /api/groups` | List or create groups | Public read, signed-in write | `?q`, `?near`, `?category`, `?sort`, `?page`; body: name, description, category, suburb, visibility |
| `GET/POST /api/groups/[slug]` | Group detail or actions (join, leave, post, set-role, remove-member, remove-post) | Public read, members write | `slug`; body: action + fields |
| `GET/POST /api/groups/[slug]/polls` | Date polls — list, create, vote, pick winner, create event | Members | `slug`; body: action, dates, optionId, pollId |
| `GET/POST /api/events` | List or create events | Public read, signed-in write | `?q`, `?near`, `?category`, `?date`, `?sort`, `?page`; body: title, description, start_at, venue_text, venue_name, category, capacity |
| `GET/POST /api/events/[slug]` | Event detail or RSVP / cancel | Public read, signed-in write | `slug`; body: status or action: cancel |
| `GET/POST /api/events/[slug]/organiser` | Organiser tools — attendees, checklist, message all | Organiser only | `slug`; body: action |
| `GET /api/events/[slug]/organiser-export` | Attendee CSV export | Organiser only | `slug` |
| `GET /api/people` | People nearby with filters and best-match sort | Signed in | `?q`, `?interest`, `?maxkm`, `?verified`, `?sort`, `?page` |
| `GET/POST/PATCH/DELETE /api/connections` | List, request, respond, end connections | Signed in | body: userId, note, connectionId, status; `?with` |
| `GET/POST /api/messages` | Thread list or conversation; send message | Signed in | `?with`; body: to, body |
| `POST/DELETE /api/blocks` | Block or unblock a member | Signed in | body: blockedId; `?with` |
| `GET/POST/PATCH /api/notifications` | List, mark all read, set type prefs | Signed in | `?page`; body: type, enabled |
| `GET/POST/PATCH/DELETE /api/profile` | Get, save, update, delete profile | Signed in | body: display_name, bio, suburb, interests, avatar_url, profile_visibility, max_visibility_km, show_distance, is_paused |
| `GET /api/invite` | Get my invite code and real invite count | Signed in | — |
| `POST /api/invite/claim` | Record who invited a new member | Signed in | body: code |
| `POST /api/reports` | File a report | Signed in | body: target_type, target_id, reason, note |
| `PUT /api/reports` | Submit a suspension appeal | Signed in | body: message |
| `GET/POST /api/review-requests` | Request profile review or organisation label | Signed in | body: kind, note |
| `GET /api/places` | Suburb/postcode suggestions, reverse lookup, hierarchical browse | Public | `?q`, `?lat`, `?lng`, `?mode=countries\|regions\|towns`, `?country`, `?region` |
| `POST /api/feedback` | Save feedback from the footer form | Public | body: kind, message, email, website (spam trap), page |
| `GET /api/health` | Health check — ok, version, db status | Public | — |
| `GET/POST /api/admin/setup` | One-time first-admin setup | First member only | — |
| `GET/PATCH /api/admin` | Admin stats, tables, actions, CSV export | Admin + moderator | `?view`, `?q`, `?page`, `?format`; body: action + fields |
| `POST /api/upload` | Upload a file (photo) | Signed in | multipart form or JSON: url, base64 |
| `GET /api/session` | Current session info | Signed in | — |
