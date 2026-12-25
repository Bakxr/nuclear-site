import { attachTakes } from "./newsTakes.js";

// `official`: government or intergovernmental source (shown with an Official badge).
const FEEDS = [
  { id: "wnn", name: "World Nuclear News", url: "https://www.world-nuclear-news.org/rss", reputation: 10, topicFiltered: true },
  { id: "iaea", name: "IAEA", url: "https://www.iaea.org/feeds/topnews", reputation: 10, topicFiltered: false, official: true },
  { id: "nrc_news", name: "US Nuclear Regulatory Commission", url: "https://www.nrc.gov/public-involve/rss?feed=news", reputation: 10, topicFiltered: true, official: true },
  { id: "cnsc", name: "Canadian Nuclear Safety Commission", url: "https://api.io.canada.ca/io-server/gc/news/en/v2?dept=canadiannuclearsafetycommission&type=newsreleases&sort=publishedDate&orderBy=desc&pick=20&format=atom", reputation: 10, topicFiltered: true, official: true },
  { id: "doe_ne", name: "US Department of Energy", url: "https://www.energy.gov/ne/rss.xml", reputation: 9, topicFiltered: true, official: true },
  { id: "eia", name: "EIA Today in Energy", url: "https://www.eia.gov/rss/todayinenergy.xml", reputation: 8, topicFiltered: false, official: true },
  { id: "ans", name: "ANS Nuclear Newswire", url: "https://www.ans.org/news/feed/", reputation: 9, topicFiltered: true },
  { id: "nucnet", name: "NucNet", url: "https://www.nucnet.org/feed", reputation: 9, topicFiltered: true },
  // The site-wide /feed/ stopped updating in June 2026; /news/feed/ is current.
  { id: "nei_mag", name: "Nuclear Engineering International", url: "https://www.neimagazine.com/news/feed/", reputation: 8, topicFiltered: true },
  { id: "power_mag", name: "Power Magazine", url: "https://www.powermag.com/feed/", reputation: 7, topicFiltered: false },
  { id: "atomic_insights", name: "Atomic Insights", url: "https://atomicinsights.com/feed/", reputation: 7, topicFiltered: true },
  { id: "neutron_bytes", name: "Neutron Bytes", url: "https://neutronbytes.com/feed/", reputation: 7, topicFiltered: true },
];

const CACHE_TTL = 10 * 60 * 1000;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
// Per source: newest items parsed, then newest kept after merging. Sources
// order their feeds differently (World Nuclear News lists oldest first), so
// everything is sorted by date before any cap applies.
const MAX_PER_FEED = 12;
const MAX_DIVERSITY = 8;
const MAX_TOTAL = 60;
const CACHE_KEY = "news";
const cache = globalThis.__nuclearNewsCache ?? new Map();
globalThis.__nuclearNewsCache = cache;

const NUCLEAR_KW = [
  "nuclear", "reactor", "uranium", "fission", "fusion", "smr", "haleu",
  "enrichment", "thorium", "westinghouse", "nuscale", "oklo", "cameco",
  "centrus", "iter", "tokamak", "kairos", "terrapower", "x-energy",
  "darlington", "vogtle", "iaea", "nrc", "decommission", "spent fuel",
  "fast reactor", "microreactor", "baseload",
];

const TAG_RULES = [
  { tag: "Policy", re: /policy|regulat|legislation|government|nrc|iaea|permit|licens|approval/i },
  { tag: "Expansion", re: /construction|build|new reactor|new plant|smr|deploy|commission|startup|ground/i },
  { tag: "Markets", re: /uranium.*price|price.*uranium|stock|market|invest|deal|revenue|earnings|funding/i },
  { tag: "Research", re: /fusion|research|study|scientist|breakthrough|experiment|iter|plasma|prototype/i },
  { tag: "Safety", re: /safety|incident|shutdown|leak|radiation|risk|inspection|accident/i },
  { tag: "Innovation", re: /advanced|microreactor|molten salt|thorium|fast reactor|generation iv|gen[- ]?4/i },
];

function safeFromCodePoint(code) {
  try {
    return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
  } catch {
    return "";
  }
}

const ACCENTS = {
  acute: "\u0301", grave: "\u0300", circ: "\u0302", uml: "\u0308", tilde: "\u0303", cedil: "\u0327", caron: "\u030c", ring: "\u030a",
};

function decodeEntities(text = "") {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    // Numeric entities (WordPress feeds emit &#038;, &#8217; …), including
    // double-encoded ones that the &amp; pass above has just unwrapped.
    .replace(/&#(\d+);/g, (_, code) => safeFromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeFromCodePoint(parseInt(hex, 16)))
    .replace(/&(rsquo|lsquo);/g, "'")
    .replace(/&(rdquo|ldquo);/g, '"')
    .replace(/&(mdash|ndash);/g, (_, name) => (name === "mdash" ? "—" : "–"))
    .replace(/&hellip;/g, "…")
    // Accented letters by name (&eacute; &uuml; &ccedil; …).
    .replace(/&([a-z])(acute|grave|circ|uml|tilde|cedil|caron|ring);/gi, (_, letter, mark) => (letter + ACCENTS[mark.toLowerCase()]).normalize("NFC"))
    // Entity-encoded markup (&lt;p&gt;) only becomes a tag after decoding.
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Feed excerpts carry leftovers that readers shouldn't see: pasted style rules
// ("p.p1 {margin: 0px}"), WordPress's "The post X appeared first on Y." and
// half an entity where the feed itself cut the text ("Le&oa").
export function cleanExcerpt(text = "") {
  return text
    .replace(/(?:^|\s)[\w.#-]+(?:\s*,\s*[\w.#-]+)*\s*\{[^{}]*:[^{}]*\}/g, " ")
    .replace(/\s*The post .{1,300}? appeared first on .*$/i, "")
    .replace(/&[a-z]{1,8}$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchTag(block, pattern) {
  const names = pattern.split("|");
  for (const name of names) {
    const escaped = name.replace(":", "\\:");
    const regex = new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, "i");
    const match = block.match(regex);
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return "";
}

function matchAtomLink(block) {
  return block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i)?.[1] || "";
}

function matchRssLink(block) {
  return decodeEntities(block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || "");
}

function canonicalize(raw = "") {
  try {
    const url = new URL(raw.replace(/\/amp\/?$/, ""));
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "fbclid", "gclid"].forEach((param) => {
      url.searchParams.delete(param);
    });
    return url.toString();
  } catch {
    return raw;
  }
}

function isArticleURL(raw = "") {
  try {
    const url = new URL(raw);
    const path = url.pathname.toLowerCase();
    if (!path || path === "/") return false;
    if (/\/(feed|rss)(\/|$)/i.test(path)) return false;
    if (/\/(tag|tags|topic|topics|category|categories|author|authors|about|contact|subscribe|newsletter|archive|archives)(\/|$)/i.test(path)) return false;
    return /[a-z]/i.test(path.split("/").filter(Boolean).at(-1) || "");
  } catch {
    return false;
  }
}

function inferTag(title = "", desc = "") {
  const text = `${title} ${desc}`;
  for (const { tag, re } of TAG_RULES) {
    if (re.test(text)) return tag;
  }
  return "Industry";
}

function topicScore(title = "", desc = "") {
  const text = `${title} ${desc}`.toLowerCase();
  return Math.min(10, NUCLEAR_KW.filter((kw) => text.includes(kw)).length * 2);
}

function engagementScore(feed, pubDate, relevance, title) {
  let score = Math.min(20, feed.reputation * 2) + Math.min(25, relevance * 2.5);
  if (pubDate) {
    const hours = (Date.now() - pubDate.getTime()) / 3_600_000;
    score += hours < 6 ? 30 : hours < 24 ? 24 : hours < 72 ? 16 : 8;
  }
  if (title.length >= 40 && title.length <= 110) score += 6;
  return Math.round(Math.min(100, score));
}

// RSS dates as Date. Also handles two IAEA formats Date can't parse: a
// two-digit year ("Wed, 30 Sep 26 06:00:00 +0200") and "26-09-30 06:00"
// (no zone given; read as UTC, at most a couple of hours off).
export function parseFeedDate(text = "") {
  const clean = text.replace(/\s+/g, " ").trim();
  const short = clean.match(/^(\d{2})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (short) return new Date(`20${short[1]}-${short[2]}-${short[3]}T${short[4]}:${short[5]}:00Z`);
  let date = new Date(clean);
  if (Number.isNaN(date.getTime())) {
    date = new Date(clean.replace(/^(\w{3}, \d{1,2} \w{3}) (\d{2}) /, (_, head, yy) => `${head} 20${yy} `));
  }
  return date;
}

function relativeDate(date) {
  const hours = Math.floor((Date.now() - date.getTime()) / 3_600_000);
  const days = Math.floor(hours / 24);
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: days > 365 ? "numeric" : undefined });
}

export function parseFeed(xml, feed) {
  const isAtom = /<feed[\s>]/i.test(xml);
  const blocks = [...xml.matchAll(new RegExp(isAtom ? "<entry[\\s\\S]*?<\\/entry>" : "<item[\\s\\S]*?<\\/item>", "gi"))]
    .map((match) => match[0]);

  const parsed = blocks.map((block) => {
    const title = matchTag(block, "title");
    const description = cleanExcerpt(matchTag(block, "description|summary|content:encoded|content"));
    const rawLink = isAtom ? matchAtomLink(block) : matchRssLink(block) || matchTag(block, "guid");
    const link = canonicalize(rawLink);
    const dateText = matchTag(block, "pubDate|published|updated|dc:date");
    const pubDate = parseFeedDate(dateText);

    if (!title || !link || !isArticleURL(link) || Number.isNaN(pubDate.getTime())) return null;
    if (Date.now() - pubDate.getTime() > MAX_AGE_MS) return null;

    const relevance = topicScore(title, description);
    if (!feed.topicFiltered && relevance < 2) return null;

    const tag = inferTag(title, description);

    return {
      title,
      url: link,
      source: feed.name,
      sourceTier: feed.official ? "Official" : "Industry",
      isOfficial: Boolean(feed.official),
      // Display label as of fetch time; clients should prefer pubDate, since
      // this payload is cached.
      date: relativeDate(pubDate),
      pubDate,
      tag,
      relevanceScore: relevance,
      engagementScore: engagementScore(feed, pubDate, relevance, title),
      curiosityHook: cleanExcerpt(description.slice(0, 220)) || null,
      newsletterCTA: "Get weekly updates on the nuclear renaissance",
      _feedId: feed.id,
    };
  }).filter(Boolean);

  return parsed.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime()).slice(0, MAX_PER_FEED);
}

// Same story from several outlets: merge into one article that credits every
// source (`related`). Jaccard similarity of headline + excerpt words; on real
// feeds duplicates score 0.35+ and unrelated stories under 0.2.
const CLUSTER_THRESHOLD = 0.3;
const CLUSTER_WINDOW_MS = 72 * 60 * 60 * 1000;
const STOPWORDS = new Set("the a an and or of to in for on at by with from as is are was were be has have its it this that their after over into up new says said will would could about more than first".split(" "));

function storyTokens(article) {
  return new Set(
    `${article.title} ${article.curiosityHook || ""}`
      .toLowerCase()
      // "$5B", "$5 billion" and "5 billion" are the same figure.
      .replace(/\$(\d+(?:\.\d+)?)\s*(?:b|bn|billion)\b/g, "$1billion")
      .replace(/(\d+(?:\.\d+)?)\s*billion/g, "$1billion")
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2 && !STOPWORDS.has(word))
      // Plurals: "uprates" and "uprate" are the same word.
      .map((word) => (word.length > 4 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word)),
  );
}

function similarity(a, b) {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / (a.size + b.size - shared || 1);
}

// Input sorted newest first. Each cluster keeps one article (an official
// source if there is one, else the earliest report) with the others listed
// in `related`; order is preserved by each cluster's newest report.
export function clusterArticles(articles) {
  const tokens = articles.map(storyTokens);
  const parent = articles.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < articles.length; i += 1) {
    for (let j = i + 1; j < articles.length; j += 1) {
      if (Math.abs(articles[i].pubDate - articles[j].pubDate) > CLUSTER_WINDOW_MS) continue;
      if (similarity(tokens[i], tokens[j]) >= CLUSTER_THRESHOLD) parent[find(j)] = find(i);
    }
  }
  const groups = new Map();
  articles.forEach((article, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(article);
  });
  return [...groups.values()].map((group) => {
    if (group.length === 1) return group[0];
    const primary = group.find((a) => a.isOfficial) || group[group.length - 1];
    const related = group.filter((a) => a !== primary).map(({ source, url, title }) => ({ source, url, title }));
    return { ...primary, pubDate: group[0].pubDate, related };
  });
}

const FETCH_TIMEOUT_MS = 8000;

async function fetchFeed(feed) {
  const res = await fetch(feed.url, {
    headers: {
      "user-agent": "NuclearPulseBot/1.0 (+https://thenuclearpulse.com)",
      accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!res.ok) throw new Error(`${feed.id}:${res.status}`);
  return parseFeed(await res.text(), feed);
}

export async function getLiveNewsPayload({ force = false } = {}) {
  const cached = cache.get(CACHE_KEY);
  if (!force && cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.payload;
  }

  const results = await Promise.allSettled(FEEDS.map((feed) => fetchFeed(feed)));
  const articles = [];
  // Per-feed health for the owner's morning email: a feed that errors, or
  // has had nothing in the 30-day window, is otherwise invisible.
  const health = FEEDS.map((feed, i) => {
    const result = results[i];
    if (result.status === "rejected") return { id: feed.id, name: feed.name, status: "error", error: String(result.reason?.message || result.reason) };
    articles.push(...result.value);
    return {
      id: feed.id,
      name: feed.name,
      status: result.value.length ? "ok" : "empty",
      items: result.value.length,
      newest: result.value[0]?.pubDate?.toISOString() || null,
    };
  });

  const seen = new Set();
  const counts = {};
  const unique = articles
    .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime())
    .filter((article) => {
      if (seen.has(article.url)) return false;
      seen.add(article.url);
      return true;
    });
  const deduped = clusterArticles(unique)
    .filter((article) => {
      const count = counts[article._feedId] || 0;
      if (count >= MAX_DIVERSITY) return false;
      counts[article._feedId] = count + 1;
      return true;
    })
    .slice(0, MAX_TOTAL);

  if (!deduped.length && cached?.payload) {
    return {
      ...cached.payload,
      stale: true,
    };
  }

  if (!deduped.length) {
    throw new Error("No live articles available.");
  }

  const payload = {
    articles: await attachTakes(deduped),
    fetchedAt: new Date().toISOString(),
    feedHealth: health,
  };

  cache.set(CACHE_KEY, { ts: Date.now(), payload });
  return payload;
}
