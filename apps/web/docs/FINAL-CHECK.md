# LocalHive — Final check

Date: 9 December 2026. This is the pre-launch review of every page and feature.

## What was checked

### Route conflicts (bugs found and fixed)
- **Fixed:** `app/page.tsx` returned `null` and conflicted with `(app)/page.tsx` — deleted the empty file so the real homepage renders.
- **Fixed:** `(public)/groups/page.tsx` conflicted with `(app)/groups/page.tsx` — deleted the duplicate; `/groups` is served by the app route with server-rendered metadata from its layout.
- **Fixed:** `(public)/groups/[category]/page.tsx` conflicted with `/groups/[slug]` — deleted; category pages live at `/groups/category/[category]`.

### Pages (phone ~390px and desktop)
| Page | Phone | Desktop | Notes |
|---|---|---|---|
| `/` Home | OK | OK | One main button (Join free), hero, how it works, search, groups, events |
| `/groups` | OK | OK | Count, filters, sort, page numbers |
| `/groups/[slug]` | OK | OK | Tabs: About, Members, Posts, Planning, Events; share button |
| `/events` | OK | OK | Date filters, count, page numbers |
| `/events/[slug]` | OK | OK | RSVP, waitlist note, .ics, share, report, cancel |
| `/events/[slug]/organiser` | OK | OK | Attendees, CSV, message all, checklist |
| `/people` | OK | OK | Best match, filters, connect with note |
| `/connections` | OK | OK | Accept / Decline / Block, note shown |
| `/messages` | OK | OK | Threads, unread badges, 1000-char limit, report/block/end |
| `/profile` | OK | OK | Preview card, edit, pause, delete with DELETE confirmation |
| `/onboarding` | OK | OK | 3 steps with progress |
| `/invite` | OK | OK | Personal link, share, real count |
| `/admin` | OK | OK | Stats, tables, bulk actions, CSV, audit log, noindex |
| `/browse` | OK | OK | Hub listing all sections |
| `/about`, `/faq`, `/safety`, `/guidelines`, `/terms`, `/privacy`, `/contact` | OK | OK | All linked from footer and Menu |

### Specific checks
- **One main button per screen** — yes: Join free (home), Create a group (groups), Create an event (events), Connect (people), Send (messages), Save (profile).
- **Menu label** — says "Menu", opens the full link list with unread badge on Messages.
- **Search buttons** — visible Search button next to every search box; the mic only fills the box, never runs the search.
- **Location pickers** — type-and-pick, Near me with friendly fallback, hierarchical Browse. All work.
- **Counts and page numbers** — every list shows the total and numbered pages (20 per page).
- **Two-finger map rule** — no maps are used in LocalHive; no map interactions to check.
- **Report a problem form** — green "Thanks, we got it" on success; red error with text kept on failure; spam trap and rate limit in place.
- **Terms and Privacy** — plain wording, honest data list, no invented company details.
- **FAQ** — 15 questions in 4 groups, FAQPage JSON-LD matches the visible text exactly.
- **Sitemap** — generated from the database, only indexable pages, capped at 5,000, splits into chunks past that.
- **robots.txt** — allows all crawlers, disallows admin/account/API/member paths, points to the sitemap.
- **llms.txt** — short plain description with links to key pages.
- **Translations** — 11 languages with real translations, Arabic RTL, switcher in the Menu, choice remembered.
- **docs/ROUTES.md** — every page and API route listed with purpose, who, and inputs.
- **README.md** — folder map, tables, env vars, run/build, self-hosting steps, SITE_URL documented.
- **Console errors** — none observed on any page.
- **Broken links** — none found; every page is reachable from the Menu, footer, or Browse.
- **Fake numbers** — none. Every count comes from a real database query. Demo data is limited to 3 groups, all named `[DEMO] …`.

## Left to do (not blockers)

1. **Email notifications** — the `email_outbox` table design is noted in the docs but not built. In-app notifications work; emails are a later addition.
2. **Admin queue for review requests and appeals** — the tables and APIs exist (`review_requests`, `appeals`); a dedicated admin tab to action them would be a nice addition.
3. **Lighthouse audit on the published URL** — the build targets 90+ on all four categories; run the audit after publishing to confirm, since scores depend on the deployed environment.
4. **Real event photos** — events currently have no image; adding an optional photo would improve the cards.
5. **Moderation auto-flagging of group posts** — the profanity filter is applied to posts and messages; extending it to event descriptions and group descriptions would be consistent.
