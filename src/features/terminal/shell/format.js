// Number/time formatting for the terminal shell. Every figure on screen goes
// through here so precision and sign conventions stay consistent.

export { formatProbability } from "../marketTopic.js";

const EM_DASH = "—";

export function isNum(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function fmtPrice(value) {
  if (!isNum(value) || value <= 0) return EM_DASH;
  if (value >= 1000) return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return value.toFixed(2);
}

export function fmtSignedPct(value, digits = 2) {
  if (!isNum(value)) return EM_DASH;
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}%`;
}

export function fmtSignedNum(value, digits = 2) {
  if (!isNum(value)) return EM_DASH;
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}`;
}

export function fmtCompact(value, { prefix = "" } = {}) {
  if (!isNum(value)) return EM_DASH;
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${prefix}${(value / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${prefix}${(value / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${prefix}${(value / 1e3).toFixed(0)}K`;
  return `${prefix}${value.toFixed(0)}`;
}

export function toneOf(value) {
  if (!isNum(value) || value === 0) return "flat";
  return value > 0 ? "up" : "down";
}

export function fmtClock(date, timeZone) {
  return new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone }).format(date);
}

export function fmtAgo(value, now = Date.now()) {
  if (!value) return EM_DASH;
  const t = new Date(value).getTime();
  if (!Number.isFinite(t)) return EM_DASH;
  const mins = Math.max(0, Math.round((now - t) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function fmtShortDate(value) {
  if (!value) return EM_DASH;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return EM_DASH;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// % change across the last `bars` points of a {price} history series.
export function historyChange(history, bars) {
  if (!Array.isArray(history) || history.length < 2) return null;
  const series = bars ? history.slice(-(bars + 1)) : history;
  const first = series[0]?.price;
  const last = series[series.length - 1]?.price;
  if (!isNum(first) || !isNum(last) || first === 0) return null;
  return ((last - first) / first) * 100;
}

const DAY_MS = 86400000;

// Day of the month of the nth given weekday (0 = Sunday) of a month (1-12).
function nthWeekday(year, month, weekday, nth) {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((weekday - first + 7) % 7) + (nth - 1) * 7;
}

// Easter Sunday (Gregorian), for Good Friday.
function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return Date.UTC(year, Math.floor(f / 31) - 1, (f % 31) + 1);
}

// NYSE holiday rules for a weekday: "closed", "early" (1pm close) or null.
export function nyseHoliday(year, month, day) {
  const date = Date.UTC(year, month - 1, day);
  const weekday = new Date(date).getUTCDay();
  // A holiday on Sunday is observed on Monday, one on Saturday on Friday.
  const observed = (m, d) => {
    const on = Date.UTC(year, m - 1, d);
    const w = new Date(on).getUTCDay();
    return date === on + (w === 0 ? DAY_MS : w === 6 ? -DAY_MS : 0);
  };
  const thanksgiving = nthWeekday(year, 11, 4, 4);
  const closed =
    // Saturday New Year's Days are not moved into the old year.
    observed(1, 1) ||
    (month === 1 && day === nthWeekday(year, 1, 1, 3)) ||
    (month === 2 && day === nthWeekday(year, 2, 1, 3)) ||
    date === easter(year) - 2 * DAY_MS ||
    (month === 5 && weekday === 1 && day > 24) ||
    observed(6, 19) ||
    observed(7, 4) ||
    (month === 9 && day === nthWeekday(year, 9, 1, 1)) ||
    (month === 11 && day === thanksgiving) ||
    observed(12, 25);
  if (closed) return "closed";
  const early = (month === 7 && day === 3) || (month === 11 && day === thanksgiving + 1) || (month === 12 && day === 24);
  return early ? "early" : null;
}

// US equity session state in New York time.
export function usMarketSession(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const weekday = get("weekday");
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const holiday = nyseHoliday(Number(get("year")), Number(get("month")), Number(get("day")));
  if (weekday === "Sat" || weekday === "Sun" || holiday === "closed") return { id: "closed", label: "Market closed" };
  // On early-close days the regular session ends at 1pm and late trading at 5pm.
  const close = holiday === "early" ? 780 : 960;
  if (minutes >= 570 && minutes < close) return { id: "open", label: "Market open" };
  if (minutes >= 240 && minutes < 570) return { id: "pre", label: "Pre-market" };
  if (minutes >= close && minutes < close + 240) return { id: "post", label: "After hours" };
  return { id: "closed", label: "Market closed" };
}
