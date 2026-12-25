// Email template builders for the terminal dispatch system.
//
// Each builder is a pure function returning `{ subject, html, text }` so the
// dispatch handler can pass them straight to Resend. They share the
// editorial design system (cream + dark brown + gold) but stay simple:
// single column, max ~600px, system fonts, all critical info above the
// fold, plus an unsubscribe link.

import { buildUnsubscribeHeaders, createConfirmToken, createUnsubscribeToken } from "./unsubscribe.js";
import { personName, xLength } from "./socialDrafts.js";

const SITE_URL = process.env.SITE_URL?.trim() || "https://thenuclearpulse.com";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatPercent(value) {
  if (!Number.isFinite(value)) return "—";
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2)}%`;
}

function formatPrice(value) {
  if (!Number.isFinite(value)) return "—";
  return `$${Number(value).toFixed(2)}`;
}

function buildUnsubLink(email) {
  if (!email) return `${SITE_URL}`;
  const token = createUnsubscribeToken(email);
  return `${SITE_URL}/api/unsubscribe?token=${encodeURIComponent(token)}`;
}

function unsubHeaders(email) {
  return email ? buildUnsubscribeHeaders(buildUnsubLink(email)) : {};
}

function shell({ title, dateLine, greetingName, bodyHtml, unsubEmail, footerNote, transactional = false }) {
  const date = dateLine || formatDate(new Date());
  const unsubUrl = buildUnsubLink(unsubEmail);
  const greeting = greetingName
    ? `<div style="font-size:14px;color:#4a453b;margin:0 0 16px;">Good morning, ${escapeHtml(greetingName)}.</div>`
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f5f2ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2ea;padding:28px 14px;"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
  <tr><td style="padding:0 0 14px;text-align:center;border-bottom:3px double #16140f;">
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.1;color:#16140f;">Nuclear Pulse</div>
    <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#4a453b;margin-top:6px;">${escapeHtml(date)}</div>
  </td></tr>
  <tr><td style="padding:22px 0 0;color:#16140f;">
    ${greeting}
    ${bodyHtml}
  </td></tr>
  <tr><td style="padding:24px 0 0;border-top:1px solid #d8d1c1;text-align:center;">
    ${transactional ? `<div style="font-size:11px;color:#5c564a;">${escapeHtml(footerNote)}</div>` : `<a href="${SITE_URL}/terminal" style="display:inline-block;padding:11px 20px;border-radius:4px;background:#1c44c9;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">From the terminal</a>
    <div style="font-size:11px;color:#5c564a;margin-top:18px;">${escapeHtml(footerNote || "You're receiving this because you subscribed at Nuclear Pulse.")}</div>
    <div style="margin-top:8px;"><a href="${unsubUrl}" style="font-size:11px;color:#5c564a;text-decoration:underline;">Unsubscribe</a></div>`}
  </td></tr>
</table>
</td></tr></table></body></html>`;
}

function moduleBlock(label, innerHtml) {
  return `<div style="margin:0 0 18px;">
    <div style="font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#1c44c9;font-weight:700;margin-bottom:10px;">${escapeHtml(label)}</div>
    <div style="background:#fbf9f4;border:1px solid #d8d1c1;border-radius:6px;padding:14px 16px;">${innerHtml}</div>
  </div>`;
}

function moverRow(m) {
  const up = (m.pct ?? 0) >= 0;
  const color = up ? "#0b6b3a" : "#a3231a";
  return `<tr>
    <td style="padding:6px 0;font-family:'Courier New',monospace;font-size:13px;color:#1c44c9;font-weight:700;">${escapeHtml(m.ticker)}</td>
    <td style="padding:6px 0;font-size:13px;color:#2e2a22;">${escapeHtml(m.name || "")}</td>
    <td style="padding:6px 0;text-align:right;font-family:'Courier New',monospace;font-size:13px;color:#16140f;">${formatPrice(m.price)}</td>
    <td style="padding:6px 0;text-align:right;font-family:'Courier New',monospace;font-size:13px;font-weight:700;color:${color};">${formatPercent(m.pct)}</td>
  </tr>`;
}

function moversTable(movers) {
  if (!movers || movers.length === 0) {
    return `<div style="font-size:13px;color:#4a453b;">No movers data available.</div>`;
  }
  return `<table width="100%" cellpadding="0" cellspacing="0">${movers.map(moverRow).join("")}</table>`;
}

function bulletList(items) {
  if (!items?.length) return `<div style="font-size:13px;color:#4a453b;">Nothing new in this slice today.</div>`;
  return items
    .map((it) => {
      const href = it.url ? ` href="${escapeHtml(it.url)}"` : "";
      const tag = href ? "a" : "div";
      const style = href
        ? "display:block;text-decoration:none;color:inherit;padding:8px 0;border-top:1px solid #d8d1c1;"
        : "display:block;padding:8px 0;border-top:1px solid #d8d1c1;";
      return `<${tag}${href} style="${style}">
        <div style="font-size:13px;line-height:1.45;color:#16140f;margin-bottom:3px;">${escapeHtml(it.title)}</div>
        ${it.meta ? `<div style="font-size:11px;color:#5c564a;">${escapeHtml(it.meta)}</div>` : ""}
      </${tag}>`;
    })
    .join("");
}

function uraniumBlock(uranium) {
  if (!uranium) return null;
  const price = uranium.price ?? uranium.value ?? uranium.spotPrice ?? uranium.pricePerLb ?? null;
  const pct = uranium.pct ?? uranium.changePct ?? null;
  const up = (pct ?? 0) >= 0;
  return `<div style="display:flex;justify-content:space-between;align-items:center;">
    <div>
      <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#1c44c9;font-weight:700;margin-bottom:4px;">Per pound</div>
      <div style="font-size:12px;color:#4a453b;">${escapeHtml(uranium.source || "Spot proxy")}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-family:'Courier New',monospace;font-size:18px;color:#16140f;font-weight:700;">${formatPrice(price)}</div>
      ${Number.isFinite(pct) ? `<div style="font-family:'Courier New',monospace;font-size:12px;font-weight:700;color:${up ? "#0b6b3a" : "#a3231a"};">${formatPercent(pct)}</div>` : ""}
    </div>
  </div>`;
}

function plainTextFromSections(sections) {
  return sections
    .filter(Boolean)
    .map((sec) => {
      const lines = [`== ${sec.label.toUpperCase()} ==`];
      if (sec.items) {
        sec.items.forEach((it) => lines.push(`- ${it.title}${it.meta ? ` (${it.meta})` : ""}${it.url ? ` ${it.url}` : ""}`));
      }
      if (sec.text) lines.push(sec.text);
      return lines.join("\n");
    })
    .join("\n\n");
}

// ---------------- DAILY ----------------

export function buildDailyEmail({ user, email, movers = [], filings = [], operations = [], headlines = [], uranium = null, watchlistLabels = [] }) {
  const greetingName = user?.user_metadata?.first_name || user?.user_metadata?.name?.split(" ")?.[0] || null;
  const topSignal = (() => {
    if (uranium && Number.isFinite(uranium.pct ?? uranium.changePct)) {
      const pct = uranium.pct ?? uranium.changePct;
      return `Uranium ${formatPercent(pct)} overnight`;
    }
    const big = movers.find((m) => Math.abs(m.pct ?? 0) >= 2);
    if (big) return `${big.ticker} ${formatPercent(big.pct)}`;
    if (filings[0]) return `${filings[0].ticker || filings[0].company || "New"} filing`;
    return "Today's briefing";
  })();
  const dateStr = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const subject = `Nuclear Pulse · ${dateStr} · ${topSignal}`;

  const watchlistLine = watchlistLabels.length
    ? `<div style="font-size:12px;color:#4a453b;margin-bottom:18px;">Tracking ${escapeHtml(watchlistLabels.slice(0, 6).join(", "))}${watchlistLabels.length > 6 ? ` and ${watchlistLabels.length - 6} more` : ""}.</div>`
    : "";

  const bodyHtml = [
    watchlistLine,
    uranium ? moduleBlock("Fuel proxy", uraniumBlock(uranium)) : "",
    moduleBlock("Top market movers", moversTable(movers.slice(0, 5))),
    moduleBlock("Watched company filings", bulletList(filings.slice(0, 4).map((f) => ({
      title: `${f.company || f.ticker || "Filing"} · ${f.form || f.type || "filing"}`,
      meta: f.filedAt ? new Date(f.filedAt).toLocaleDateString() : (f.title || ""),
      url: f.url || f.link || null,
    })))),
    operations.length ? moduleBlock("NRC / operations", bulletList(operations.slice(0, 4).map((o) => ({
      title: o.headline || o.title || `${o.plantName || "Plant"} signal`,
      meta: [o.plantName, o.status].filter(Boolean).join(" · "),
      url: o.url || null,
    })))) : "",
    moduleBlock("Headlines", bulletList(headlines.slice(0, 5).map((h) => ({
      title: h.title,
      meta: [h.source, h.tag].filter(Boolean).join(" · "),
      url: h.url,
    })))),
  ].join("");

  const html = shell({
    title: subject,
    greetingName,
    bodyHtml,
    unsubEmail: email,
    footerNote: "Daily briefing for Nuclear Pulse Terminal subscribers.",
  });

  const text = plainTextFromSections([
    { label: "Top movers", items: movers.slice(0, 5).map((m) => ({ title: `${m.ticker} ${formatPrice(m.price)} ${formatPercent(m.pct)}` })) },
    filings.length ? { label: "Watched filings", items: filings.slice(0, 4).map((f) => ({ title: `${f.company || f.ticker}: ${f.form || "filing"}`, url: f.url })) } : null,
    operations.length ? { label: "NRC / operations", items: operations.slice(0, 4).map((o) => ({ title: o.headline || o.title })) } : null,
    { label: "Headlines", items: headlines.slice(0, 5).map((h) => ({ title: h.title, url: h.url })) },
    uranium ? { label: "Uranium", text: `Spot ${formatPrice(uranium.price ?? uranium.value)} ${formatPercent(uranium.pct ?? uranium.changePct ?? 0)}` } : null,
  ]);

  return { subject, html, text, headers: unsubHeaders(email) };
}

// ---------------- WEEKLY ----------------

function insiderLine(trade) {
  const day = new Date(`${trade.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const value = trade.totalValue ? ` for $${Math.round(trade.totalValue).toLocaleString("en-US")}` : "";
  return {
    title: `${personName(trade.filer)} bought ${Number(trade.shares).toLocaleString("en-US")} ${trade.ticker} shares${value}`,
    meta: [trade.title, day].filter(Boolean).join(", "),
    url: trade.url || null,
  };
}

export function buildWeeklyEmail({ email, headlines = [], movers = [], uranium = null, insiderBuys = [] }) {
  const price = uranium?.price ?? uranium?.value ?? uranium?.pricePerLb ?? null;
  const summaryParts = [];
  if (Number.isFinite(price)) summaryParts.push(`uranium ${formatPrice(price)}`);
  if (movers[0]) summaryParts.push(`${movers[0].ticker} ${formatPercent(movers[0].pct)}`);
  const subject = `The week in nuclear${summaryParts.length ? `: ${summaryParts.join(", ")}` : ""}`;

  const stories = headlines.slice(0, 5).map((h) => ({
    title: h.title,
    meta: [h.source || h.sourceName, ...(h.related || []).map((r) => r.source)].filter((name, i, all) => name && all.indexOf(name) === i).join(", "),
    url: h.url,
  }));
  const buys = insiderBuys.slice(0, 3).map(insiderLine);

  // A section with nothing in it is left out rather than sent empty.
  const bodyHtml = [
    stories.length ? moduleBlock("The main stories", bulletList(stories)) : "",
    uranium ? moduleBlock("Uranium price", uraniumBlock(uranium)) : "",
    movers.length ? moduleBlock("Biggest stock moves, past week", moversTable(movers.slice(0, 3))) : "",
    buys.length ? moduleBlock("What insiders bought", bulletList(buys)) : "",
  ].join("");

  const html = shell({
    title: subject,
    bodyHtml,
    unsubEmail: email,
    footerNote: "The Nuclear Pulse Sunday briefing.",
  });

  const text = plainTextFromSections([
    stories.length ? { label: "The main stories", items: stories } : null,
    uranium ? { label: "Uranium price", text: `${formatPrice(price)} per lb` } : null,
    movers.length ? { label: "Biggest stock moves, past week", items: movers.slice(0, 3).map((m) => ({ title: `${m.ticker} ${formatPrice(m.price)} ${formatPercent(m.pct)}` })) } : null,
    buys.length ? { label: "What insiders bought", items: buys } : null,
  ]);

  return { subject, html, text, headers: unsubHeaders(email) };
}

// ---------------- WELCOME ----------------

export function buildWelcomeEmail({ email }) {
  const subject = "Welcome to Nuclear Pulse";
  const p = (text) => `<p style="font-size:15px;line-height:1.65;color:#2e2a22;margin:0 0 16px;">${text}</p>`;
  const link = (path, label) => `<a href="${SITE_URL}${path}" style="color:#1c44c9;">${label}</a>`;

  const bodyHtml = [
    p("Thanks for subscribing. Every Sunday you'll get one short email: the week's most important nuclear news, the uranium price, and the stocks that moved most."),
    moduleBlock("While you wait for Sunday", `<div style="font-size:14px;line-height:1.8;color:#16140f;">
      ${link("/", "The reactor globe")}: every plant on Earth, clickable<br/>
      ${link("/uranium-stocks", "Uranium and nuclear stocks")}: 39 names with live prices<br/>
      ${link("/reactor-outages", "US reactor outages today")}: straight from the NRC<br/>
      ${link("/smr-tracker", "SMR tracker")}: which small reactors are real
    </div>`),
    p(`If you want the full picture every day, the ${link("/terminal", "Nuclear Pulse terminal")} adds insider buying from SEC filings, daily status for every US reactor, and prediction-market odds. The first 7 days are free.`),
    p("One question: what part of nuclear do you follow most closely? Hit reply and tell me. I read every reply, and it shapes what goes into the briefing."),
    `<p style="font-size:15px;line-height:1.65;color:#2e2a22;margin:0;">Adam<br/>Nuclear Pulse</p>`,
  ].join("");

  const html = shell({
    title: subject,
    bodyHtml,
    unsubEmail: email,
    footerNote: "You're receiving this because you subscribed at thenuclearpulse.com.",
  });

  const text = [
    "Thanks for subscribing. Every Sunday you'll get one short email: the week's most important nuclear news, the uranium price, and the stocks that moved most.",
    "",
    "While you wait for Sunday:",
    `- The reactor globe: ${SITE_URL}/`,
    `- Uranium and nuclear stocks: ${SITE_URL}/uranium-stocks`,
    `- US reactor outages today: ${SITE_URL}/reactor-outages`,
    `- SMR tracker: ${SITE_URL}/smr-tracker`,
    "",
    `The Nuclear Pulse terminal adds insider buying, daily reactor status and prediction-market odds. First 7 days free: ${SITE_URL}/terminal`,
    "",
    "One question: what part of nuclear do you follow most closely? Hit reply and tell me. I read every reply.",
    "",
    "Adam",
    "Nuclear Pulse",
    "",
    `Unsubscribe: ${buildUnsubLink(email)}`,
  ].join("\n");

  return { subject, html, text, headers: unsubHeaders(email) };
}

// ---------------- CONFIRM SUBSCRIPTION (double opt-in) ----------------

export function confirmUrl(email) {
  return `${SITE_URL}/api/subscribe?confirm=${encodeURIComponent(createConfirmToken(email))}`;
}

export function buildConfirmEmail({ email }) {
  const subject = "Confirm your Nuclear Pulse subscription";
  const url = confirmUrl(email);
  const bodyHtml = [
    `<p style="font-size:15px;line-height:1.65;color:#2e2a22;margin:0 0 20px;">Someone (hopefully you) asked to get the Nuclear Pulse weekly briefing at this address. Confirm and the first one arrives on Sunday.</p>`,
    `<p style="margin:0 0 20px;"><a href="${url}" style="display:inline-block;padding:12px 22px;border-radius:4px;background:#1c44c9;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Confirm subscription</a></p>`,
    `<p style="font-size:13px;line-height:1.6;color:#4a453b;margin:0;">The link works for 7 days.</p>`,
  ].join("");

  const html = shell({
    title: subject,
    bodyHtml,
    transactional: true,
    footerNote: "If you didn't sign up, ignore this email. You won't hear from us again.",
  });

  const text = [
    "Someone (hopefully you) asked to get the Nuclear Pulse weekly briefing at this address. Confirm and the first one arrives on Sunday:",
    "",
    url,
    "",
    "The link works for 7 days. If you didn't sign up, ignore this email. You won't hear from us again.",
  ].join("\n");

  return { subject, html, text };
}

// ---------------- PLANT CHANGES (owner only) ----------------

export function buildPlantChangesEmail({ changes = [], headlines = [], deployTriggered = false }) {
  const subject = changes.length
    ? `Plant data: ${changes.length} change${changes.length > 1 ? "s" : ""} from the IAEA`
    : "Plant data: milestones in the news";
  const changeList = bulletList(changes.map((c) => ({ title: c.text })));
  const newsList = bulletList(headlines.map((h) => ({ title: h.title, meta: h.source, url: h.url })));
  const bodyHtml = [
    changes.length ? moduleBlock("IAEA PRIS changes since yesterday", changeList) : "",
    changes.length
      ? `<p style="font-size:13px;line-height:1.6;color:#4a453b;margin:0 0 18px;">${deployTriggered ? "The site is rebuilding with this data now; it will be live in about a minute." : "The site could not be rebuilt automatically; it will pick these up on the next deploy."}</p>`
      : "",
    headlines.length ? moduleBlock("Milestones in the news (the IAEA may not have updated yet)", newsList) : "",
    `<p style="font-size:13px;line-height:1.6;color:#4a453b;margin:0;">Each of these is a ready-made post: "First concrete at …", "… connected to the grid".</p>`,
  ].join("");
  const html = shell({ title: subject, bodyHtml, footerNote: "Owner-only email from the Nuclear Pulse morning job." });
  const text = [
    ...(changes.length ? ["IAEA PRIS CHANGES", ...changes.map((c) => `- ${c.text}`), ""] : []),
    ...(headlines.length ? ["IN THE NEWS", ...headlines.map((h) => `- ${h.title} (${h.source || ""}) ${h.url || ""}`)] : []),
  ].join("\n");
  return { subject, html, text };
}

// ---------------- X DRAFTS (owner only) ----------------

function funnelBlock(funnel) {
  if (!funnel) return "";
  const stat = (value, label) => `<td style="padding:0 18px 0 0;vertical-align:top;"><div style="font-family:Georgia,serif;font-size:22px;color:#16140f;">${escapeHtml(String(value ?? "—"))}</div><div style="font-size:11px;color:#4a453b;text-transform:uppercase;letter-spacing:0.06em;">${label}</div></td>`;
  const sources = funnel.topSources?.length
    ? `<div style="margin-top:12px;font-size:12px;line-height:1.7;color:#4a453b;">Sign-ups by source, last 30 days: ${funnel.topSources.map((s) => `${escapeHtml(s.label)} <strong style="color:#1c44c9;">${s.count}</strong>`).join(" · ")}</div>`
    : `<div style="margin-top:12px;font-size:12px;color:#4a453b;">No sign-ups in the last 30 days yet.</div>`;
  return moduleBlock("Funnel", `<table role="presentation" cellpadding="0" cellspacing="0"><tr>${stat(funnel.subscribers, "Subscribers")}${stat(`+${funnel.new7}`, "This week")}${stat(funnel.terminalMembers, "Terminal members")}</tr></table>${sources}`);
}

function funnelText(funnel) {
  if (!funnel) return "";
  const sources = funnel.topSources?.map((s) => `${s.label} ${s.count}`).join(", ") || "none yet";
  return `FUNNEL: ${funnel.subscribers} subscribers (+${funnel.new7} this week), ${funnel.terminalMembers ?? "?"} terminal members. Sources (30d): ${sources}\n\n`;
}

// Lists only the news feeds that need a look: errors, or nothing in 30 days.
function feedHealthBlock(feedHealth) {
  const problems = (feedHealth || []).filter((f) => f.status !== "ok");
  if (!problems.length) return "";
  const rows = problems.map((f) => `${escapeHtml(f.name)}: <strong style="color:${f.status === "error" ? "#a3231a" : "#1c44c9"};">${f.status === "error" ? `error (${escapeHtml(f.error || "unknown")})` : "nothing in the last 30 days"}</strong>`).join("<br/>");
  return moduleBlock("News feeds to check", `<div style="font-size:12px;line-height:1.8;color:#2e2a22;">${rows}</div>`);
}

function feedHealthText(feedHealth) {
  const problems = (feedHealth || []).filter((f) => f.status !== "ok");
  if (!problems.length) return "";
  return `NEWS FEEDS TO CHECK: ${problems.map((f) => `${f.name} (${f.status === "error" ? f.error || "error" : "empty 30d"})`).join(", ")}\n\n`;
}

export function buildXDraftsEmail({ drafts, intentUrl, funnel = null, cardUrl = null, shareUrl = null, feedHealth = null }) {
  const subject = `X drafts for today (${drafts.length})`;
  const button = (href, label) => `<a href="${escapeHtml(href)}" style="display:inline-block;padding:9px 16px;border-radius:4px;background:#1c44c9;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">${label}</a>`;
  const step = (n, label) => `<div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#4a453b;font-weight:700;margin:16px 0 8px;">${n}. ${label}</div>`;

  const blocks = drafts.map((d) => {
    const image = d.card && cardUrl ? cardUrl(d.card) : null;
    return moduleBlock(d.postAt ? `${d.kind} · post ${d.postAt}` : d.kind, `
    ${shareUrl ? `<div style="margin:0 0 6px;">${button(shareUrl(d), "Open posting page")} <span style="font-size:12px;color:#4a453b;margin-left:8px;">copy the image and text in one tap each</span></div>` : ""}
    ${image ? `${step(1, "Save the image")}<a href="${escapeHtml(image)}"><img src="${escapeHtml(image)}" width="536" alt="${escapeHtml(d.kind)} chart" style="display:block;width:100%;max-width:536px;height:auto;border-radius:6px;border:1px solid #d8d1c1;" /></a>
    <div style="font-size:12px;margin-top:6px;"><a href="${escapeHtml(image)}" style="color:#1c44c9;">Open full size to save</a></div>` : ""}
    ${step(image ? 2 : 1, image ? "Post it, with the image attached" : "Post it")}
    <div style="font-size:14px;line-height:1.6;color:#16140f;white-space:pre-wrap;">${escapeHtml(d.text)}</div>
    <div style="margin-top:12px;">${button(intentUrl(d.text), "Post on X")} <span style="font-size:11px;color:#5c564a;margin-left:10px;">${xLength(d.text)}/280</span></div>
    ${d.reply ? `${step(image ? 3 : 2, "Reply to your own post with the link")}
    <div style="font-size:13px;line-height:1.6;color:#16140f;white-space:pre-wrap;background:#f5f2ea;border:1px dashed #9fb1ec;border-radius:4px;padding:10px 12px;font-family:'Courier New',monospace;">${escapeHtml(d.reply)}</div>` : ""}`);
  }).join("");

  const html = shell({
    title: subject,
    bodyHtml: `<p style="font-size:14px;line-height:1.6;color:#4a453b;margin:0 0 18px;">Weekdays: post two, at 8:00am and 12:30pm ET, plus any reactor milestone right away. Weekends: one, mid-morning. Attach the image, post, then reply to your own post with the link: the post is built to get replies, which X ranks far above link clicks. Links are tagged, so the sign-ups they bring in show up in the funnel below.</p>${funnelBlock(funnel)}${feedHealthBlock(feedHealth)}${blocks}`,
    footerNote: "Owner-only email from the Nuclear Pulse morning job.",
  });
  const text = funnelText(funnel) + feedHealthText(feedHealth) + drafts.map((d) => [
    `== ${d.kind.toUpperCase()}${d.postAt ? ` (post ${d.postAt})` : ""} ==`,
    d.card && cardUrl ? `Image: ${cardUrl(d.card)}` : null,
    d.text,
    `Post: ${intentUrl(d.text)}`,
    d.reply ? `Reply with:\n${d.reply}` : null,
  ].filter(Boolean).join("\n")).join("\n\n");
  return { subject, html, text };
}

// ---------------- ALERT ----------------

export function buildAlertEmail({ alert, observed, email, user }) {
  const direction = (() => {
    if (alert.alert_type === "price_drop" || alert.alert_type === "percent_drop") return "fell below";
    if (alert.alert_type === "price_rise" || alert.alert_type === "percent_rise") return "rose above";
    return "triggered";
  })();
  const unitSuffix = alert.alert_type?.startsWith("percent_") ? "%" : "";
  const thresholdStr = alert.threshold != null ? `${alert.threshold}${unitSuffix}` : "event";
  const subject = `Alert: ${alert.target_label} ${direction} ${thresholdStr}`;

  const observedStr = observed?.formatted
    || (observed?.price != null ? formatPrice(observed.price) : "")
    || (observed?.pct != null ? formatPercent(observed.pct) : "")
    || "";

  const greetingName = user?.user_metadata?.first_name || null;

  const bodyHtml = [
    moduleBlock("Alert fired", `
      <div style="font-family:Georgia,serif;font-size:22px;line-height:1.3;color:#16140f;margin-bottom:10px;">${escapeHtml(alert.target_label)}</div>
      <div style="font-size:14px;color:#4a453b;line-height:1.6;">
        Your <strong style="color:#1c44c9;">${escapeHtml(alert.alert_type.replace("_", " "))}</strong> trigger ${escapeHtml(direction)} <strong>${escapeHtml(thresholdStr)}</strong>.
        ${observedStr ? `Currently at <strong>${escapeHtml(observedStr)}</strong>.` : ""}
      </div>
    `),
    `<div style="text-align:center;margin:8px 0 0;">
      <a href="${SITE_URL}/terminal" style="font-size:12px;color:#1c44c9;text-decoration:underline;">Open the terminal →</a>
    </div>`,
  ].join("");

  const html = shell({
    title: subject,
    greetingName,
    bodyHtml,
    unsubEmail: email,
    footerNote: "You're receiving this because you set an alert in Nuclear Pulse Terminal.",
  });

  const text = `${alert.target_label}\n${alert.alert_type} ${direction} ${thresholdStr}${observedStr ? `\nObserved: ${observedStr}` : ""}\n\nOpen ${SITE_URL}/terminal`;

  return { subject, html, text, headers: unsubHeaders(email) };
}
