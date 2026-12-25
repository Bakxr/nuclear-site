/**
 * Client for the nuclear news feed.
 *
 * RSS aggregation, validation and scoring happen server-side in
 * api/_lib/newsFeed.js (served at /api/news). If that endpoint is unavailable
 * the UI keeps the curated set below — there is intentionally no in-browser
 * RSS path: the public CORS proxies it relied on (allorigins.win, corsproxy.io)
 * now time out or require API keys, and they routed readers through third parties.
 */

const CACHE_TTL = 15 * 60 * 1000; // 15-min cache

const cache = new Map();

// ---------------------------------------------------------------------------
// Curated Fallback  (shown instantly, and kept if /api/news is unavailable)
// ---------------------------------------------------------------------------

// Headlines and dates as published; each was checked on 2026-12-25.
const CURATED = [
  { title: "OPG set to revise timeline and cost of first SMR unit", source: "World Nuclear News", tag: "Expansion", url: "https://www.world-nuclear-news.org/articles/opg-to-revise-timeline-and-cost-of-first-smr-unit", date: "Nov 2026" },
  { title: "Poland begins ordering long-lead components for first AP1000", source: "World Nuclear News", tag: "Expansion", url: "https://www.world-nuclear-news.org/articles/poland-begins-ordering-long-lead-components-for-first-ap1000", date: "Oct 2026" },
  { title: "NRC completes environmental review of Crane restart", source: "World Nuclear News", tag: "Policy", url: "https://www.world-nuclear-news.org/articles/nrc-completes-environmental-review-of-crane-restart", date: "Sep 2026" },
  { title: "Palisades enters final stage of work before restart", source: "World Nuclear News", tag: "Industry", url: "https://www.world-nuclear-news.org/articles/palisades-enters-final-stage-of-work-before-restart", date: "Jul 2026" },
  { title: "Kashiwazaki-Kariwa 6 resumes commercial operation", source: "World Nuclear News", tag: "Industry", url: "https://www.world-nuclear-news.org/articles/kashiwazaki-kariwa-6-resumes-commercial-operation", date: "Apr 2026" },
  { title: "China and Brazil among new signatories to tripling nuclear goal", source: "World Nuclear News", tag: "Policy", url: "https://www.world-nuclear-news.org/articles/china-and-brazil-sign-up-to-tripling-nuclear-goal", date: "Mar 2026" },
  { title: "NRC issues construction permit for first Natrium plant", source: "World Nuclear News", tag: "Innovation", url: "https://www.world-nuclear-news.org/articles/nrc-issues-construction-permit-for-first-natrium-plant", date: "Mar 2026" },
];

function buildFallback() {
  return CURATED.map(item => ({
    ...item,
    pubDate:         null,
    relevanceScore:  10,
    engagementScore: 35,
    curiosityHook:   null,
    whyItMatters:    '',
    newsletterCTA:   'Get weekly updates on the nuclear renaissance',
    _feedId:         'curated',
    _isFallback:     true,
  }));
}

// ---------------------------------------------------------------------------
// Main Export
// ---------------------------------------------------------------------------

// One request serves both the news list and the hero's side payloads
// (uranium, NRC fleet): concurrent callers share the in-flight promise.
let payloadRequest = null;

/**
 * Raw /api/news payload ({ articles, uranium, fleet, fetchedAt }), or null if
 * the endpoint is unavailable. Cached for CACHE_TTL.
 */
export function fetchNewsPayload() {
  const cached = cache.get('payload');
  if (cached && Date.now() - cached.ts < CACHE_TTL) return Promise.resolve(cached.data);
  if (payloadRequest) return payloadRequest;

  payloadRequest = fetch('/api/news', { headers: { Accept: 'application/json' } })
    .then((res) => (res.ok ? res.json() : null))
    .then((payload) => {
      if (payload) cache.set('payload', { data: payload, ts: Date.now() });
      return payload;
    })
    .catch((error) => {
      if (import.meta.env.DEV) console.warn('[newsAPI] /api/news unavailable:', error?.message || error);
      return null;
    })
    .finally(() => { payloadRequest = null; });
  return payloadRequest;
}

// "5h ago" from the article's own timestamp, so a cached payload never shows
// a stale age.
export function relativeDate(date) {
  const hours = Math.floor((Date.now() - date.getTime()) / 3_600_000);
  const days = Math.floor(hours / 24);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: days > 365 ? 'numeric' : undefined });
}

/**
 * Fetch scored nuclear news from /api/news. Falls back to curated articles
 * if the endpoint fails or returns nothing; the fallback isn't cached so the
 * next call retries the API.
 *
 * @returns {Promise<Article[]>}
 */
export async function fetchNuclearNews() {
  const payload = await fetchNewsPayload();
  if (Array.isArray(payload?.articles) && payload.articles.length > 0) {
    return payload.articles.map((article) => {
      const pubDate = article.pubDate ? new Date(article.pubDate) : null;
      return {
        ...article,
        pubDate,
        date: pubDate && !Number.isNaN(pubDate.getTime()) ? relativeDate(pubDate) : article.date,
      };
    });
  }
  return buildFallback();
}

/**
 * Returns curated articles instantly (no network call).
 * Used to populate the UI immediately while live feeds load in the background.
 */
export function getInstantNews() {
  return buildFallback();
}

/**
 * Force a fresh fetch on next call.
 */
export function clearNewsCache() {
  cache.delete('payload');
}
