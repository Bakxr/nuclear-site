// Dispatch composition + Resend send. Keeps the cron handler thin.

import { Resend } from "resend";
import { weekChange } from "../../src/features/front/marketsData.js";
import { pickFront } from "../../src/features/front/pickFront.js";
import { combineLots } from "./socialDrafts.js";

const RESEND_TIMEOUT_MS = 30 * 1000;

let resendClient = null;
function getResend() {
  if (!resendClient) {
    const key = process.env.RESEND_API_KEY?.trim();
    if (!key) throw new Error("RESEND_API_KEY missing");
    resendClient = new Resend(key);
  }
  return resendClient;
}

function getFrom() {
  return process.env.NEWSLETTER_FROM?.trim() || "Nuclear Pulse <onboarding@resend.dev>";
}

export function hasDispatchConfig() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.NEWSLETTER_FROM?.trim() && process.env.CRON_SECRET?.trim());
}

export async function sendEmail({ to, subject, html, text, headers }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RESEND_TIMEOUT_MS);
  try {
    const resend = getResend();
    // The Resend SDK doesn't accept a signal directly, but we wrap with
    // Promise.race so we still time out cleanly.
    const op = resend.emails.send({ from: getFrom(), to, subject, html, text, headers });
    const timeout = new Promise((_resolve, reject) => {
      controller.signal.addEventListener("abort", () => reject(new Error("Resend send timed out")));
    });
    const { data, error } = await Promise.race([op, timeout]);
    if (error) return { ok: false, error: error.message || String(error) };
    return { ok: true, id: data?.id || null };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

// Resend's batch endpoint takes at most 100 emails per request.
export const BATCH_SIZE = 100;

export function chunk(items, size = BATCH_SIZE) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

// Sends up to BATCH_SIZE emails in one request. `idempotencyKey` makes a
// retried chunk (e.g. a re-run cron) a no-op on Resend's side.
export async function sendEmailBatch(messages, { idempotencyKey } = {}) {
  if (!messages.length) return { ok: true, ids: [] };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RESEND_TIMEOUT_MS);
  try {
    const resend = getResend();
    const from = getFrom();
    const payload = messages.map(({ to, subject, html, text, headers }) => ({ from, to, subject, html, text, headers }));
    const op = resend.batch.send(payload, idempotencyKey ? { idempotencyKey } : undefined);
    const timeout = new Promise((_resolve, reject) => {
      controller.signal.addEventListener("abort", () => reject(new Error("Resend batch send timed out")));
    });
    const { data, error } = await Promise.race([op, timeout]);
    if (error) return { ok: false, error: error.message || String(error) };
    return { ok: true, ids: (data?.data || []).map((row) => row.id) };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

// Every dispatch_key already logged from a list, in one query per 100 keys.
export async function dispatchedKeys(supabase, keys) {
  const found = new Set();
  for (const part of chunk(keys, 100)) {
    const { data, error } = await supabase
      .from("terminal_dispatch_log")
      .select("dispatch_key")
      .in("dispatch_key", part);
    if (error) throw new Error(error.message);
    for (const row of data || []) found.add(row.dispatch_key);
  }
  return found;
}

// Idempotent log insert. Returns true if newly recorded, false if the
// (user_id, dispatch_key) row already existed.
export async function recordDispatch(supabase, row) {
  const { error } = await supabase
    .from("terminal_dispatch_log")
    .insert(row);
  if (!error) return { fresh: true };
  if (error.code === "23505") return { fresh: false };
  // For free-tier weekly sends user_id is null, so the unique constraint
  // doesn't apply and we have to dedupe by (email, dispatch_key) manually.
  if (row.user_id == null && row.email) {
    const { data } = await supabase
      .from("terminal_dispatch_log")
      .select("id")
      .eq("email", row.email)
      .eq("dispatch_key", row.dispatch_key)
      .limit(1);
    if (data && data.length > 1) return { fresh: false };
  }
  return { fresh: false, error: error.message };
}

export async function alreadyDispatched(supabase, { user_id, email, dispatch_key }) {
  let query = supabase.from("terminal_dispatch_log").select("id").eq("dispatch_key", dispatch_key).limit(1);
  if (user_id) query = query.eq("user_id", user_id);
  else if (email) query = query.eq("email", email);
  const { data } = await query;
  return Array.isArray(data) && data.length > 0;
}

// Priced stocks from the snapshot. The terminal snapshot keeps them under
// entities.marketInstruments (a missing quote comes through as price 0).
export function snapshotStocks(snapshot) {
  const list = snapshot?.entities?.marketInstruments || snapshot?.entities?.stocks || [];
  return list.filter((s) => s.ticker && Number(s.price) > 0 && Number.isFinite(s.changePct ?? s.pct));
}

// Build the per-user daily personalization view from the shared snapshot.
export function personalizeDaily(snapshot, watchlistRows) {
  // Watchlist rows store terminal entity ids ("market:ccj", "company:ccj");
  // also match on the bare ticker so movers and filings line up.
  const watchedIds = new Set();
  for (const row of watchlistRows || []) {
    if (!row.entity_id) continue;
    watchedIds.add(row.entity_id);
    const [prefix, rest] = row.entity_id.split(":");
    if (rest && (prefix === "market" || prefix === "company")) watchedIds.add(rest.toUpperCase());
  }
  const watchedLabels = (watchlistRows || []).map((r) => r.entity_label).filter(Boolean);

  const allMovers = snapshotStocks(snapshot)
    .map((s) => ({ ticker: s.ticker, name: s.name, price: s.price, pct: s.changePct ?? s.pct }))
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));

  // Prefer movers from the watchlist if user has any.
  const watchedMovers = allMovers.filter((m) => watchedIds.has(m.ticker));
  const movers = (watchedMovers.length >= 3 ? watchedMovers : [...watchedMovers, ...allMovers.filter((m) => !watchedIds.has(m.ticker))]).slice(0, 5);

  const filings = (snapshot?.entities?.companyFilings || []).filter((f) => {
    if (watchedIds.size === 0) return true;
    return watchedIds.has(f.ticker) || watchedIds.has(f.company);
  });

  const operations = (snapshot?.entities?.operationsSignals || []).filter((o) => {
    if (watchedIds.size === 0) return true;
    return watchedIds.has(o.plantId) || watchedIds.has(o.id);
  });

  const headlines = (snapshot?.entities?.newsArticles || []).slice(0, 6);
  const uranium = snapshot?.entities?.uranium || null;

  return { movers, filings, operations, headlines, uranium, watchlistLabels: watchedLabels };
}

// Form 4s are due two business days after the trade, so a buy late in the week
// is often filed after Sunday. Nine days picks it up the following week.
const WEEKLY_INSIDER_DAYS = 9;

// The Sunday email. The site's sign-up forms and email preview
// (src/features/newsletter) promise exactly this: the week's main stories, the
// uranium price, the biggest moves over the week, and insider buys. Keep the
// two in step; both use pickFront and weekChange.
export function personalizeWeekly(snapshot, { now = Date.now() } = {}) {
  const movers = snapshotStocks(snapshot)
    .map((s) => ({ ticker: s.ticker, name: s.name, price: s.price, pct: weekChange(s) }))
    .filter((m) => Number.isFinite(m.pct))
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
    .slice(0, 3);
  const articles = (snapshot?.entities?.newsArticles || []).map((a) => ({ ...a, source: a.source || a.sourceName }));
  const { lead, secondary } = pickFront(articles, { secondaryCount: 4, now });
  const headlines = lead ? [lead, ...secondary] : [];
  const insiderBuys = combineLots((snapshot?.entities?.insiderTrades || [])
    .filter((t) => t.transactionCode === "P" && Date.parse(t.date) >= now - WEEKLY_INSIDER_DAYS * 86400000))
    .sort((a, b) => (b.totalValue || 0) - (a.totalValue || 0))
    .slice(0, 3);
  const uranium = snapshot?.entities?.uranium || null;
  return { movers, headlines, uranium, insiderBuys };
}
