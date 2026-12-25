import { readTerminalCache, writeTerminalCache } from "./terminalStore.js";

const CACHE_KEY = "nrc_fleet_pulse_v1";
const HISTORY_CACHE_KEY = "nrc_fleet_history_v1";
const HISTORY_TTL_MS = 2 * 60 * 60 * 1000;
const HISTORY_DAYS = 365;
// NRC publishes once a day (early morning ET); cache for 6 hours.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10_000;

function statusUrl(year) {
  return `https://www.nrc.gov/reading-rm/doc-collections/event-status/reactor-status/${year}/${year}PowerStatus.txt`;
}

async function fetchText(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "NuclearPulseBot/1.0" },
    });
    if (!res.ok) throw new Error(`nrc:${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// Closed plants on their way back appear in the NRC's daily list at 0% long
// before they run. They are not part of the operating fleet (94 units in
// December 2026), so they are left out until the file shows them producing.
const AWAITING_RESTART = ["Palisades"];

/**
 * Parse the NRC Power Reactor Status file: pipe-delimited
 * "ReportDt|Unit|Power" rows, newest report date first. Returns the most
 * recent day's snapshot, or null when the file has no usable rows. Units still
 * waiting for their first restart are listed in `awaitingRestart`, not counted.
 */
export function parseFleetStatus(text) {
  const lines = String(text).split(/\r?\n/);
  let reportDate = null;
  const listed = [];
  const restarted = new Set();

  for (const line of lines) {
    const parts = line.split("|");
    if (parts.length !== 3) continue;
    const [rawDate, rawUnit, rawPower] = parts;
    if (rawDate.trim() === "ReportDt") continue;

    const dateKey = rawDate.trim().split(" ")[0];
    if (!reportDate) reportDate = dateKey;

    const unit = rawUnit.trim();
    const power = Number(rawPower);
    if (!unit || !Number.isFinite(power)) continue;
    if (power > 0 && AWAITING_RESTART.includes(unit)) restarted.add(unit);
    // The file is newest-first; older days only show whether a unit has restarted.
    if (dateKey === reportDate) listed.push({ unit, power });
  }

  const isWaiting = ({ unit }) => AWAITING_RESTART.includes(unit) && !restarted.has(unit);
  const units = listed.filter((u) => !isWaiting(u));
  const awaitingRestart = listed.filter(isWaiting).map((u) => u.unit);

  if (!reportDate || !units.length) return null;

  const total = units.length;
  const online = units.filter((u) => u.power > 0).length;
  const atFullPower = units.filter((u) => u.power >= 100).length;
  const avgPower = Math.round((units.reduce((sum, u) => sum + u.power, 0) / total) * 10) / 10;

  return { reportDate, total, online, atFullPower, avgPower, units, awaitingRestart };
}

/**
 * Fetch the latest US fleet status from the NRC daily report, cached in the
 * shared Supabase-backed terminal cache. Returns null on total failure.
 */
export async function fetchNrcFleetStatus({ force = false } = {}) {
  const cached = await readTerminalCache(CACHE_KEY);
  // Snapshots saved before `awaitingRestart` existed counted those units; refetch.
  if (!force && cached?.payload?.awaitingRestart && Date.now() - new Date(cached.updatedAt).getTime() < CACHE_TTL_MS) {
    return cached.payload;
  }

  try {
    const year = new Date().getUTCFullYear();
    let parsed = parseFleetStatus(await fetchText(statusUrl(year)));
    if (!parsed) {
      // Early January: the new year's file can be empty — fall back one year.
      parsed = parseFleetStatus(await fetchText(statusUrl(year - 1)));
    }
    if (!parsed) return cached?.payload || null;

    await writeTerminalCache(CACHE_KEY, parsed);
    return parsed;
  } catch (err) {
    console.warn("[nrc-fleet] fetch failed:", err?.message || err);
    return cached?.payload || null;
  }
}

function toIsoDate(raw) {
  const match = String(raw).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return match ? `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}` : null;
}

/**
 * Every report day in the NRC status file(s), oldest first:
 * `{ dates: ["2026-01-01", …], units: { "Vogtle 3": [100, null, …] } }`.
 * `null` marks a day the unit has no reading. Only units in the latest report
 * are kept, so closed or renamed units drop out.
 */
export function parseFleetHistory(text, maxDays = HISTORY_DAYS) {
  const days = new Map();
  for (const line of String(text).split(/\r?\n/)) {
    const parts = line.split("|");
    if (parts.length !== 3) continue;
    const date = toIsoDate(parts[0]);
    const unit = parts[1].trim();
    const power = parts[2].trim() === "" ? NaN : Number(parts[2]);
    if (!date || !unit || !Number.isFinite(power)) continue;
    if (!days.has(date)) days.set(date, new Map());
    days.get(date).set(unit, power);
  }
  const dates = [...days.keys()].sort().slice(-maxDays);
  if (!dates.length) return null;
  const names = [...days.get(dates.at(-1)).keys()].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  return {
    dates,
    units: Object.fromEntries(names.map((name) => [name, dates.map((date) => days.get(date).get(name) ?? null)])),
  };
}

// nrc.gov is sometimes slow or refuses the first request; the second usually works.
const fetchYear = (year) => fetchText(statusUrl(year), 20_000).catch(() => fetchText(statusUrl(year), 20_000));

let historyInFlight = null;

/** The single-day snapshot in the history shape, for when the yearly files fail. */
export function historyFromStatus(status) {
  const date = toIsoDate(status?.reportDate);
  if (!date || !status.units?.length) return null;
  // Units awaiting restart may be listed apart from the operating fleet.
  const waiting = (status.awaitingRestart || []).map((u) => ({ unit: u.unit ?? u, power: 0 }));
  return { dates: [date], units: Object.fromEntries([...status.units, ...waiting].map((u) => [u.unit, [u.power]])) };
}

/** Up to a year of daily readings for every US unit. Null when unavailable. */
export async function fetchNrcFleetHistory() {
  const cached = await readTerminalCache(HISTORY_CACHE_KEY);
  if (cached?.payload && Date.now() - new Date(cached.updatedAt).getTime() < HISTORY_TTL_MS) return cached.payload;

  historyInFlight ??= (async () => {
    try {
      const year = new Date().getUTCFullYear();
      const files = await Promise.allSettled([fetchYear(year), fetchYear(year - 1)]);
      files.forEach((f, i) => {
        if (f.status === "rejected") console.warn(`[nrc-fleet] ${year - i} status file failed:`, f.reason?.message || f.reason);
      });
      const parsed = parseFleetHistory(files.map((f) => (f.status === "fulfilled" ? f.value : "")).join("\n"));
      const previousLatest = cached?.payload?.dates?.at(-1) || "";
      // If this year's file failed, last year's alone must not replace newer data.
      if (!parsed || parsed.dates.at(-1) < previousLatest) return cached?.payload || null;
      await writeTerminalCache(HISTORY_CACHE_KEY, parsed);
      return parsed;
    } catch (err) {
      console.warn("[nrc-fleet] history failed:", err?.message || err);
      return cached?.payload || null;
    } finally {
      historyInFlight = null;
    }
  })();
  return historyInFlight;
}
