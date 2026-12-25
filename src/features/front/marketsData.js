export const SESSIONS = 22;

const etDay = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/New_York" });

// Which trading day the quotes are from: "today" only when it is, otherwise
// the weekday ("Thursday"), so weekend and holiday visitors aren't told an old
// move is today's. Null when the quotes don't say.
export function quoteDay(stocks, now = Date.now()) {
  const latest = Math.max(0, ...(stocks || []).filter((s) => s.price > 0 && Number.isFinite(s.asOf)).map((s) => s.asOf));
  if (!latest) return null;
  if (etDay(latest) === etDay(now)) return "today";
  return new Date(latest).toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "long" });
}

// Percent change over the last week of trading: the latest price against the
// close five sessions earlier. Null without enough real history.
export function weekChange(stock) {
  const closes = recentCloses(stock);
  if (closes.length < 6) return null;
  const from = closes.at(-6);
  return from > 0 ? ((closes.at(-1) - from) / from) * 100 : null;
}

// Closes for the last month plus the latest price when the quote is newer than
// the last close. Never synthesised: no history means no chart.
export function recentCloses(stock) {
  const closes = (stock.history || []).map((point) => point.price).filter(Number.isFinite);
  if (stock.price > 0 && closes.length && closes.at(-1) !== stock.price) {
    // Same session, slightly different source: the quote replaces that close
    // rather than counting the day twice.
    const lastDay = stock.history.at(-1)?.isoDate;
    if (lastDay && Number.isFinite(stock.asOf) && etDay(stock.asOf) === lastDay) closes.pop();
    closes.push(stock.price);
  }
  return closes.slice(-SESSIONS);
}

// SVG polyline points scaled to the series' own range, so moves are visible.
export function sparkPoints(values, width = 100, height = 28, pad = 2) {
  if (values.length < 2) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((value, i) => `${((i / (values.length - 1)) * width).toFixed(1)},${(height - pad - ((value - min) / span) * (height - pad * 2)).toFixed(1)}`)
    .join(" ");
}
