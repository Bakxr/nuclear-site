# Nuclear Pulse — Notes for Claude

The README has the human-facing tour. This file is the working brief for future Claude sessions: what's load-bearing, where the sharp edges are, conventions to follow.

## What this actually is

A Vite/React 19 editorial site with a **paid `/terminal` product** behind it. The terminal is the revenue feature — gated by Supabase auth + a Stripe subscription that flips `billing_memberships.terminal_access`. Treat anything touching auth, billing, or terminal data as production-sensitive.

Frontend: React 19, Framer Motion, Recharts, Three.js (globe), D3.
Backend: Vercel serverless functions in `api/`, Supabase (Auth + Postgres + RLS), Stripe (Checkout + Billing Portal + webhooks), Resend (newsletter).
External data: Finnhub (quotes), SEC EDGAR, NRC, nuclear RSS feeds.

## Top-level layout

```
src/                React app
  App.jsx           Editorial shell (~1.6k LOC), being incrementally split into features/
  features/access/  Auth + membership state (context.jsx is the source of truth)
  features/news/    useNewsFeed (live /api/news with curated fallback)
  features/newsletter/ useNewsletter (all sign-up forms + popup rules), SignupBand (under the nav), BriefingPreview (live look at the Sunday email), NewsletterCapture
  features/terminal Terminal UI, selectors
  components/       Globe.jsx is its own beast (~950 LOC, Three.js + raycaster)
  services/         Client-side fetchers
api/                Vercel functions
  _lib/             Shared server utils — auth, billing, http, rate limit, snapshot cache
  auth/             OTP request endpoint
  billing/          Checkout session + portal session
  stripe/           Webhook handler (raw body, signature-verified)
  terminal/         Snapshot (requires active terminal_access) + token-gated revalidate
  market/           Public quote fetch
  news.js, subscribe.js (sign-up + ?confirm= double opt-in), unsubscribe.js, alerts.js
  cron/, social/    Daily/weekly dispatch; X draft cards + posting page
supabase/migrations Billing/terminal schema, RLS policies
scripts/            Newsletter sender
tests/              Vitest setup
```

## Load-bearing invariants

**Auth + billing**
- The membership table is read by the client via RLS (`auth.uid() = user_id`) AND written by the webhook via service key. Client must never get the service key.
- `requireTerminalAccess` (`api/_lib/auth.js`) gates terminal endpoints. Don't bypass.
- The Stripe webhook (`api/stripe/webhook.js`) needs `bodyParser: false` and raw-body signature verification — do not change this.
- Webhook idempotency: `stripe_webhook_events` table with unique `event_id`. Insert event row, catch `23505` duplicate, skip reprocess.

**Secrets**
- `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_KEY`, `RESEND_API_KEY`, `FINNHUB_API_KEY`, `TERMINAL_REVALIDATE_TOKEN`, `UNSUBSCRIBE_SECRET` are server-only. Anything `VITE_*` ships to the browser.
- `UNSUBSCRIBE_SECRET` must be set — do not fall back to `SUPABASE_SERVICE_KEY` as the signing secret.
- `TERMINAL_REVALIDATE_TOKEN` is mandatory; revalidate endpoint refuses to run without it.

**Caching**
- `getTerminalSnapshot` reads from a Supabase `terminal_cache` table with in-memory fallback. Multiple concurrent misses must dedupe (in-flight promise) — do not regress that.
- `vite-plugin-pwa` is on; cache invalidation matters for service-worker behavior.

## Conventions

- ESM throughout (`"type": "module"`).
- Inline styles in the editorial sections (legacy). New components can use CSS modules or stay inline if it fits the surrounding code.
- Hooks-only React. No class components.
- Server routes export `default async function handler(req, res)` and use the helpers in `api/_lib/http.js` for CORS + method checks + no-store headers.
- Tests are Vitest + Testing Library; `tests/serverTestUtils.js` for API tests.
- `pnpm` is the preferred package manager (faster, less disk). `npm` works too.

## Sharp edges (read before changing)

- **`App.jsx` and `Globe.jsx` are god-files.** Hook dependency arrays are hard to verify at this size. Prefer to extract a piece into `features/` rather than adding more inline.
- **Rate limiting is Supabase-backed** (`api/_lib/rateLimit.js`) — atomic upsert on a `rate_limits` table. If you add an endpoint that needs limiting, use `rateLimit({ key, max, windowMs })` from that module.
- **`api/market/quotes.js` is public** but allowlists tickers from `STOCKS_BASE` and caps batch size. Keep both.
- **`api/auth/request-otp.js`** uses `getUserByEmail` (not `listUsers` pagination). Do not regress to scanning all users. It provisions on first sight, then the browser triggers the actual OTP email via Supabase Auth.
- **CORS**: state-changing routes must check `ensureAllowedOrigin` — don't accept missing-origin requests for POSTs.
- **Stripe `current_period_end`**: top-level field is deprecated in newer API versions. Read `subscription.items.data[0].current_period_end` as fallback.
- **`api/market/quotes.js` imports from `src/data/constants.js` and `src/features/terminal/marketTopic.js`** — this couples serverless code to the Vite tree. If you touch those, do not introduce `import.meta.env` or anything else client-only into their dependency chain.
- The `subscribers` table was created in the dashboard (no create migration); later migrations add RLS, attribution columns and `confirmed_at`. Shape: `email` (unique), `active`, `confirmed_at`, `created_at`, attribution columns. **Senders must filter `active = true AND confirmed_at IS NOT NULL`**; `active = false` is an opt-out and also suppresses the member daily brief.

## Facts and figures (checked 2026-12-25)

- `NUCLEAR_SHARE` is yearly (WNA/PRIS; bump `NUCLEAR_SHARE_YEAR` and `NUCLEAR_SHARE_CHECKED_AT` together) and also feeds the country profiles' key facts.
- A curated plant `override` (`plantsCurated.js`) wins over PRIS; use it only where PRIS misleads.
- Every energy-comparison metric cites one source. Leave a power source out rather than fill it from elsewhere.

## Terminal architecture (2026-09 rebuild)

- `src/components/NuclearTerminal.jsx` → `features/terminal/shell/TerminalShell.jsx`. Shell = TopBar (desk tabs 1–5, ⌘K), TickerTape, KpiBand, desk grid, Inspector, StatusBar. Styles in `shell/terminal.css` (lazy with the terminal chunk); only the `--np-terminal-*` palette lives in `index.css`.
- **Selection is focus, not a filter.** `selectEntity` only sets `selectedEntityId`; workspace panels always show the full universe. Entity-scoped rows for the Inspector come from `focus` in `context.jsx`. Don't reintroduce selection → map-filter/layer side effects.
- The map filter ignores `state.query` (that belongs to the command palette).
- Prediction markets: `marketTopic.js` drops expired markets and collapses deadline variants (shared with `api/market/quotes.js`). Probabilities go through `formatProbability` (never "0%" for a live market). `compareMarkets` lists questions still in play (2 to 98%) before bigger ones that are all but decided.
- Feed health (`shell/sourceStatus.js`) is derived from what each feed delivered — an empty feed is "No data", not "Live".
- Daily price history is real (Yahoo chart API via `api/_lib/priceHistory.js`, cached 1h). Never synthesise chart data; render an empty state instead.
- Insider trades classify by Form 4 transaction code (P/S = open market; A/M/F/G are not buys/sells). Parse the raw `ownershipDocument` XML, not the `xslF345X…/` rendered page. A 4/A correction replaces the row it corrects.
- US unit status covers every operating unit from the NRC daily file (`toPlantStatusRows` over `nrcFleet.js`), lowest power first because the emails show the first four. The terminal is always dark: its gold (`--np-terminal-amber`) must not follow the site accent.
- Known dead feeds: IAEA PRIS moved to a JS app (pris-stats.iaea.org) — `iaea.js` scrape returns nothing; Senate LDA (`lda.gov`) refuses unregistered clients; SAM.gov needs `SAM_API_KEY`.

## Reactor visuals (2026-09)

- Schematics: `src/components/reactorDiagrams/ReactorSchematic.jsx` + `schematic/kit.jsx` (primitives, `FLUID` colours) + `schematic/layouts.jsx` (one drawing + `parts` copy per design: PWR, BWR, PHWR, VVER, SMR, Other=HTGR). Pure SVG, themed via `--np-*` vars.
- 3D: `Reactor3D.jsx` (viewer shell) + `three/build.js` (procedural cutaway models). Group-local convention: ground y=0, reactor at origin, turbine hall +x, camera from +z, shells cut open on +z. Hotspot ids must exist in the design's `parts` (enforced by `reactorDiagrams.test.jsx`).
- Both views share the `parts` descriptions and the `FLUID` legend — edit copy in `layouts.jsx` only.

## Recent work

- 2026-09-26: Billing/email/perf pass —
  - Stripe `customer.subscription.*` events re-fetch the live subscription (out-of-order safety), and a cancelled *superseded* subscription no longer revokes access.
  - `BillingError` marks user-safe messages; anything else from `api/billing/session` is generic (502).
  - Unsubscribe is now GET = confirm page, POST = opt-out (mail-scanner safe, RFC 8058 one-click). It upserts `subscribers.active=false`, and the daily member brief skips those emails.
  - All sends carry `List-Unsubscribe` headers.
  - Per-IP rate limits on OTP and subscribe.
  - Supabase client is lazy-loaded (`useBrowserSupabaseClient`), off the entry bundle.
  - Reactor schematics converted to WebP and runtime-cached, not precached (precache 10.4 MB → 2 MB).
  - Browser-side RSS/CORS-proxy news path removed — `/api/news` or the curated fallback only.
- 2026-05-13: Security pass — locked down `revalidate` token requirement, rewrote `request-otp` to drop user enumeration, replaced in-memory rate limiter with Supabase-backed limiter, tightened `/api/market/quotes`, fixed `news.js` error leak, switched unsubscribe HMAC to dedicated `UNSUBSCRIBE_SECRET`, added in-flight dedup for terminal snapshot.

- 2026-10-27: Audit pass — alerts/watchlist inserts require an active membership at the RLS level and the alert cron skips lapsed members; security headers + CSP in `vercel.json` (no inline scripts on pages: the theme bootstrap is `public/theme-init.js`); newsletter double opt-in; news "why it matters" lines written by Claude (`api/_lib/newsTakes.js`, cached by URL) instead of canned text; feed health in the owner's morning email; `/api/news` CDN-cached; uranium SPUT row validated + daily change.

- 2026-12-25: First visit pass — sign-up band under the nav plus a live preview of the Sunday email. `personalizeWeekly` (email) and `BriefingPreview` (site) share `pickFront` and `weekChange`; change them together, because the forms promise what the email sends. Quotes carry `asOf`: say "today" only through `quoteDay`.
  - `accessState` is "loading" only for a user's first membership lookup. Re-reads (token refresh, tab focus, the post-checkout poll) are silent; making them count as loading unmounts the page and turned that poll into an endless loop.

## Design system ("Broadsheet", 2026-10)

- Paper and ink with one blue accent; Newsreader (display), Public Sans (UI), JetBrains Mono (numbers). Tokens in `src/index.css` (`--np-*`, both themes); use `rgba(var(--np-accent-rgb), a)` for tints, never hard-coded hex. Theme follows the OS until the reader toggles (`np-theme-v2`).
- Never append hex alpha to a color token (`color + "18"`): tokens are `var()`s. Use `color-mix(in srgb, X 10%, transparent)`.
- Three.js / canvas code (Globe, Reactor3D, `STATUS_COLORS_HEX`, `SUPPLY_STAGE_COLORS`) needs real hex values, not `var()`.
- No tinted bands, pills or big radii: sections sit on the page with ruled lines (`--np-rule` / `--np-hairline`), corners use `--np-r-sm`. The `--np-band-*` tokens now resolve to the page tokens. The editorial site's map defaults to an engraved canvas globe (`features/front/PrintGlobe.jsx`, d3 orthographic, theme colours read from CSS tokens, pure helpers in `globeMath.js`) with a flat SVG option (`PrintMap.jsx`); the Three.js `Globe.jsx` is terminal-only. The /terminal sign-up page remaps the terminal tokens to site tokens in `access.css` (`.npt.npa`); its product picture is a real screenshot of the Overview desk (`public/images/terminal-overview*.webp`, dated in the caption); retake it with real data when the terminal changes. The plan picked on the home page travels as `/terminal?plan=month|year`.
- Home page = front page (`src/features/front/`): Masthead, FrontPage (lead + rail + secondary, chosen by `pickFront`), MarketsTable, then the wire (NewsSection), map, Pro, SMR. `/learn` holds reactor types, country data and the timeline. The news API clusters same-story articles (`clusterArticles`, `related`).

## Search pages (2026-12)

- `/reactor-outages`, `/reactor-outages/<plant>` and `/uranium-stocks` are server-rendered so the figures are in the HTML: `vercel.json` rewrites → `api/news.js?view=outages` and `api/market/quotes.js?view=stocks` → `api/_lib/searchPages/`. They share existing functions because the Hobby plan caps a deployment at 12 and we are at 12. Never write static files to those paths: a file wins over the rewrite.
- `/nuclear-plant-restarts` (`searchPages/restarts.js`, `api/news.js?view=restarts`) reads its facts from `src/data/plantRestarts.js`. The NRC daily report decides whether a plant is running, so don't mark one as restarted by hand. Recheck the rows and move `RESTARTS_REVIEWED_AT` together.
- `/smr-tracker` and `sitemap.xml` are generated by `scripts/build-seo-pages.mjs` (git-ignored). `/learn` and `/terminal` get their own HTML head from `scripts/build-route-pages.mjs` after `vite build`; copy lives in `src/data/pageMeta.js`.
- Each page pitches the newsletter in its own words (`offer` in `layout()`), under the answer and again at the end. Promise only what `buildWeeklyEmail` sends. Forms run from `public/seo/live.js`; Learn uses `SignupBand` with `surface="learn"`.
- Link previews: `/share/<page>` and `/share/reactor-outages/<plant>` are drawn by `api/_lib/shareCards.js` through `api/social/card.js?view=share`, and fall back to `og.png`. The `v` in the image address is the data's date, so networks fetch a new picture when the figures change. Raise it by hand for Learn (`pageMeta.js`).
- `src/data/usPlants.js` maps NRC unit names to plants. A new or renamed unit still shows in the outages table, but has no page until it is added there.
- Outage history comes from the NRC's yearly status file. It has power levels only, so never state a reason for an outage.

## Site check

- `.github/workflows/site-check.yml` runs `scripts/check-site.mjs` on GitHub four times a day: key pages, prices, news and outage dates, and the JavaScript pages in Chrome at both sizes. A fault seen three times in a row becomes a comment on the open pull request titled "Site alarm: keep this open", which wakes the Claude session watching the site. Do not merge or close that pull request.
- If you rename a page or change text the script looks for (`PAGES`), update the script.

## CSP

`vercel.json` sets a Content-Security-Policy on every non-`/api` path. A new third-party script, font, image host or fetch target must be added there, or it will be blocked in production (it still works in `vite dev`, which doesn't send the header). `/api` HTML pages (unsubscribe, confirm, posting page) are exempt because they use inline styles/scripts.

## When you change things

- Membership and billing changes need a webhook test (see `api/stripe/webhook.test.js`) and a Stripe shape test for `syncMembershipFromSubscription`.
- Don't introduce client-side calls to anything in `api/_lib/`.
- Never log full Stripe error objects — they can leak structure on field changes.
- Keep migrations forward-only and dated; existing ones use `YYYYMMDD_description.sql`.
