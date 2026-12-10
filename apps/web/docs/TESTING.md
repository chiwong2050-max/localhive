# LocalHive — Testing

## Automated tests

Run everything with one command:

```bash
cd apps/web
npm test          # or: yarn test
```

This runs the Vitest suite in `apps/web/test/`:

| File | Covers |
|---|---|
| `api-routes.test.ts` | Groups, events, places and feedback APIs — happy path and bad input, pagination, distance rounding, spam trap |
| `unit.test.ts` | Pagination maths, distance rounding, haversine SQL, form validation, profanity filter, i18n (11 locales, RTL), SEO config |
| `admin-seo.test.ts` | Admin route refusing signed-out users, robots.txt rules, llms.txt output, sitemap contents and 5,000-URL cap |

## Manual phone checks before launch

Do these on a real phone (or the browser at ~390px wide) before publishing.

### Sign-up and profile
- [ ] Sign up with a new email — lands on the onboarding wizard
- [ ] Complete all 3 wizard steps — profile saves, lands on People nearby
- [ ] Add a profile photo from the phone — uploads and shows as a circle
- [ ] "Larger text" toggle in the Menu makes text bigger and is remembered after reload

### Location picker
- [ ] Type "carl" — suggestions appear, pick one, the field fills with "Carlton 3053"
- [ ] Tap "Near me" — if location is allowed, the suburb fills in; if denied, a friendly message appears and typing still works
- [ ] Tap "Browse" — country → region → town lists load and a town can be picked

### People, groups, events
- [ ] People nearby shows cards with name, suburb, "about X km", shared interests, Connect button
- [ ] Connect opens the note dialog; sending shows "Request sent"
- [ ] Groups list shows total count and page numbers; sort Nearest / A to Z / Newest all work
- [ ] Events list date filters (Today, This weekend, This week, This month) work
- [ ] Create an event with a capacity — RSVP Going fills it, the next person sees the waitlist note
- [ ] Add to calendar downloads an .ics file that opens
- [ ] Share opens the phone share sheet (or copies the link)

### Messaging
- [ ] Accept a connection request from the Connections page
- [ ] Send a message — appears in the thread, unread badge shows on the Menu and tab bar
- [ ] A link in a first message shows "Being checked by a moderator"
- [ ] Report, Block and End connection all work from a thread

### Admin
- [ ] First member presses "Become the first admin" — dashboard opens with real counts
- [ ] Second account sees "This area is for moderators and admins only"
- [ ] Members table search works; role and verification dropdowns save
- [ ] Export CSV downloads a file with rows
- [ ] Audit log records the actions just taken

### Public pages and SEO
- [ ] /groups, /events, /groups/category/Walking-and-hiking, /interests/Books, /near/Australia/VIC/Carlton all load with real content
- [ ] /robots.txt, /sitemap.xml, /llms.txt return 200 with the right content
- [ ] /api/health returns {"ok":true,"version":"1.0.0","db":"ok"}
- [ ] View page source — title, description, canonical and JSON-LD are in the HTML, not added by JavaScript

### Accessibility
- [ ] Tab through the home page — Skip to content link appears first, focus ring is visible on every control
- [ ] All buttons are at least 44px tall and easy to tap
- [ ] Turn on "reduce motion" in the phone settings — animations stop

### Footer form
- [ ] Submit feedback — green "Thanks, we got it" appears
- [ ] Submit with an empty message — the Send button stays disabled
- [ ] It appears in the admin Feedback tab; export CSV includes it
