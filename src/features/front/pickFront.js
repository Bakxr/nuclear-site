// Chooses the front page from the news list: one lead and a handful of
// secondary stories. The lead is the recent story the most outlets carried
// (server-side clustering puts the extra outlets in `related`), with
// engagement score breaking ties; secondaries avoid repeating the lead's tag
// where they can, so the front page covers more ground.

const HOUR_MS = 60 * 60 * 1000;
// "Recent" is 36 hours on a normal day. Over weekends and holidays that can
// leave one or two stories, so the window widens until there is a real choice.
const LEAD_WINDOWS_MS = [36 * HOUR_MS, 72 * HOUR_MS, 168 * HOUR_MS];
const MIN_LEAD_CHOICES = 3;

// A blog writing about itself ("Neutron Bytes 2026 Annual Report"). Stays on
// the wire, never on the front page.
function isHousekeeping(article) {
  return !article.isOfficial && Boolean(article.source) && article.title.toLowerCase().startsWith(article.source.toLowerCase());
}

// Interviews and podcasts are worth listing, but they aren't the day's news.
function isFeature(article) {
  return /\binterview\b|\bpodcast\b|^atomic show\b/i.test(article.title);
}

function ageMs(article, now) {
  const time = article.pubDate instanceof Date ? article.pubDate.getTime() : Date.parse(article.pubDate);
  return Number.isFinite(time) ? now - time : Infinity;
}

function score(article) {
  return (article.related?.length || 0) * 40 + (article.engagementScore || 0) + (article.isOfficial ? 5 : 0);
}

export function pickFront(news, { secondaryCount = 4, now = Date.now() } = {}) {
  const live = (news || []).filter((article) => !article._isFallback && article.title && article.url && !isHousekeeping(article));
  if (!live.length) return { lead: null, secondary: [], frontUrls: new Set() };

  const stories = live.filter((article) => !isFeature(article));
  const within = (windowMs) => stories.filter((article) => ageMs(article, now) <= windowMs);
  const pool = LEAD_WINDOWS_MS.map(within).find((list) => list.length >= MIN_LEAD_CHOICES) || (stories.length ? stories : live);
  const lead = [...pool].sort((a, b) => score(b) - score(a) || ageMs(a, now) - ageMs(b, now))[0];

  const rest = live
    .filter((article) => article !== lead)
    .sort((a, b) => score(b) - score(a) || ageMs(a, now) - ageMs(b, now));
  const secondary = [];
  const usedTags = new Set([lead.tag]);
  for (const article of rest) {
    if (secondary.length >= secondaryCount) break;
    if (!usedTags.has(article.tag)) {
      secondary.push(article);
      usedTags.add(article.tag);
    }
  }
  for (const article of rest) {
    if (secondary.length >= secondaryCount) break;
    if (!secondary.includes(article)) secondary.push(article);
  }

  return { lead, secondary, frontUrls: new Set([lead, ...secondary].map((article) => article.url)) };
}

// "Power Magazine", "A and B", "A, B and C".
export function joinSources(names) {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length <= 1) return unique[0] || "";
  return `${unique.slice(0, -1).join(", ")} and ${unique.at(-1)}`;
}

// Feed excerpts are cut at a fixed length, often mid-word. End at the last
// full sentence when one is long enough, else the last whole word plus "…".
export function tidyExcerpt(text = "") {
  const clean = text.trim();
  if (!clean || /[.!?…"”]$/.test(clean)) return clean;
  const sentenceEnd = Math.max(clean.lastIndexOf(". "), clean.lastIndexOf("? "), clean.lastIndexOf("! "));
  if (sentenceEnd > 80) return clean.slice(0, sentenceEnd + 1);
  const space = clean.lastIndexOf(" ");
  return `${(space > 40 ? clean.slice(0, space) : clean).replace(/[,;:—–-]+$/, "")}…`;
}
