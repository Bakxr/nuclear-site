// /uranium-stocks, rendered with current prices so they are in the HTML itself.

import { STOCKS_BASE, STOCK_GROUPS } from "../../../src/data/constants.js";
import { fetchBatchQuotes } from "../market.js";
import { fetchPriceHistories } from "../priceHistory.js";
import { fetchUraniumPrice } from "../uranium.js";
import { SITE, esc, formatDate, layout, sendPage } from "./layout.js";

const GROUP_TITLES = {
  Uranium: "Uranium mining stocks",
  "Fuel cycle": "Enrichment and nuclear fuel stocks",
  "Reactors & SMR": "Reactor and SMR stocks",
  Utilities: "Nuclear utility stocks",
  Services: "Nuclear services and equipment stocks",
  Funds: "Uranium ETFs and physical uranium funds",
};

const groupId = (group) => group.replace(/\W+/g, "-").toLowerCase();
export const pctText = (v) => {
  const size = Math.abs(v).toFixed(1);
  return `${size === "0.0" ? "" : v > 0 ? "+" : "−"}${size}%`;
};
const pctCell = (v, label) => (Number.isFinite(v)
  ? `<td class="num ${Math.abs(v) < 0.05 ? "" : v > 0 ? "up" : "down"}" data-label="${label}" data-sort="${v}">${pctText(v)}</td>`
  : `<td class="num" data-label="${label}">—</td>`);

/** The last close on or before `days` ago, if the history goes back that far. */
function closeDaysAgo(points, days) {
  const target = new Date(Date.parse(points.at(-1).date) - days * 86400000).toISOString().slice(0, 10);
  if (points[0].date > target) return null;
  return points.findLast((p) => p.date <= target)?.close ?? null;
}

export function summarizeStock(stock, quote, history) {
  const points = history?.points || [];
  const live = quote?.price > 0;
  // No live quote (some over-the-counter names): use the last daily close.
  const price = live ? quote.price : points.at(-1)?.close ?? null;
  const dayPct = live ? quote.pct : points.length > 1 ? (points.at(-1).close / points.at(-2).close - 1) * 100 : null;
  const change = (from) => (price && from ? (price / from - 1) * 100 : null);
  return {
    ...stock,
    price,
    dayPct,
    monthPct: points.length ? change(closeDaysAgo(points, 30)) : null,
    // The history request covers six months, so its first bar is the start.
    halfYearPct: points.length > 100 ? change(points[0].close) : null,
    points,
  };
}

function sparkline(points) {
  if (points.length < 20) return "";
  const closes = points.filter((_, i) => i % 3 === 0 || i === points.length - 1).map((p) => p.close);
  const low = Math.min(...closes);
  const span = Math.max(...closes) - low || 1;
  const d = closes.map((c, i) => `${i ? "L" : "M"}${(i / (closes.length - 1) * 96 + 2).toFixed(1)} ${(26 - (c - low) / span * 24).toFixed(1)}`).join("");
  return `<svg class="spark" viewBox="0 0 100 28" aria-hidden="true"><path d="${d}"/></svg>`;
}

/** Companies (not funds) ranked by the past month, best first. */
export function monthMovers(stocks) {
  const priced = stocks.filter((s) => s.group !== "Funds" && Number.isFinite(s.monthPct)).sort((a, b) => b.monthPct - a.monthPct);
  return {
    priced,
    rising: priced.filter((s) => s.monthPct > 0).length,
    asOf: stocks.map((s) => s.points.at(-1)?.date).filter(Boolean).sort().at(-1),
    enough: priced.length >= 10,
  };
}

export async function loadStocks() {
  const tickers = STOCKS_BASE.map((s) => s.ticker);
  const [quotes, histories, uranium] = (await Promise.allSettled([
    fetchBatchQuotes(tickers),
    fetchPriceHistories(tickers),
    fetchUraniumPrice(),
  ])).map((r) => (r.status === "fulfilled" ? r.value : null));
  return { stocks: STOCKS_BASE.map((s) => summarizeStock(s, quotes?.[s.ticker], histories?.[s.ticker])), uranium };
}

export function renderStocksPage({ stocks, uranium = null }) {
  const groups = STOCK_GROUPS.map((group) => ({ group, rows: stocks.filter((s) => s.group === group) })).filter((g) => g.rows.length);
  const { priced, rising, asOf, enough: hasMovers } = monthMovers(stocks);
  const best = priced[0];
  const worst = priced.at(-1);

  const movers = hasMovers
    ? `<p class="answer">${rising} of ${priced.length} nuclear and uranium companies are up over the past month. ${esc(best.name)} (${best.ticker}) has done best at ${pctText(best.monthPct)}, and ${esc(worst.name)} (${worst.ticker}) worst at ${pctText(worst.monthPct)}.</p>`
    : "";

  const main = `
    ${uranium?.pricePerLb ? `<div class="stats">
      <div class="stat"><b>$${uranium.pricePerLb.toFixed(2)}</b><span>Uranium per pound, from ${esc(uranium.source)}${uranium.asOf ? `, ${formatDate(uranium.asOf.slice(0, 10), { month: "short", day: "numeric" })}` : ""}</span></div>
    </div>` : ""}
    <nav class="jump" aria-label="Stock groups">${groups.map(({ group, rows }) => `<a href="#${groupId(group)}">${esc(GROUP_TITLES[group] || group)}</a> <span>${rows.length}</span>`).join("")}</nav>
    ${groups.map(({ group, rows }) => `
    <section class="group" aria-labelledby="${groupId(group)}">
      <h2 id="${groupId(group)}">${esc(GROUP_TITLES[group] || group)}</h2>
      <div class="table-wrap"><table class="stack stocks" data-sortable>
        <thead><tr><th>Ticker</th><th>Company</th><th class="num">Price</th><th class="num">Day</th><th class="num">1 month</th><th class="num">6 months</th><th data-nosort><span class="sr">Six-month chart</span></th></tr></thead>
        <tbody>
          ${rows.map((s) => `<tr id="${esc(s.ticker)}"><td class="tick">${esc(s.ticker)}</td><td class="co"><strong>${esc(s.name)}</strong><span class="desc">${esc(s.desc)}</span></td><td class="num" data-label="Price" data-sort="${s.price ?? ""}">${s.price ? `$${s.price.toFixed(2)}` : "—"}</td>${pctCell(s.dayPct, "Day")}${pctCell(s.monthPct, "1 month")}${pctCell(s.halfYearPct, "6 months")}<td class="sparkcell">${sparkline(s.points)}</td></tr>`).join("\n          ")}
        </tbody>
      </table></div>
    </section>`).join("\n")}
    <section class="group" aria-labelledby="more"><h2 id="more">Behind the stocks</h2>
      <p>Several of these companies are building small reactors: the <a href="/smr-tracker">SMR tracker</a> shows how far each project has got. For the utilities, <a href="/reactor-outages">reactor outages</a> shows which of their units are running today.</p>
    </section>`;

  return layout({
    slug: "uranium-stocks",
    crumb: "Uranium stocks",
    offer: {
      title: "Get the week's biggest moves on Sunday",
      text: "The uranium price, the nuclear stocks that moved most and the news behind the week, in one free five-minute email.",
    },
    share: hasMovers
      ? { version: asOf, alt: `Uranium and nuclear stocks over the past month: ${rising} of ${priced.length} are up. Best: ${best.name}, ${pctText(best.monthPct)}. Worst: ${worst.name}, ${pctText(worst.monthPct)}.` }
      : null,
    title: "Uranium Stocks List: Prices for Miners, SMRs and ETFs | Nuclear Pulse",
    description: `${stocks.length} uranium and nuclear stocks and ETFs with prices and one-month and six-month performance, grouped into miners, fuel, reactors, utilities and funds.`,
    h1: `Uranium and nuclear <em>stocks</em>`,
    body: {
      intro: `${movers}
      <p>${stocks.length} listed names across the nuclear supply chain, from uranium miners to the utilities that run the reactors.</p>
      ${asOf ? `<p class="meta">Prices in US dollars, last trading day <time datetime="${asOf}">${formatDate(asOf)}</time></p>` : ""}`,
      main,
    },
    faq: [
      ["What are the biggest uranium stocks?", "Cameco (CCJ) and Kazatomprom (NATKY), the world's largest producer, are the two biggest listed uranium miners. Other widely followed names include NexGen Energy (NXE), Denison Mines (DNN), Uranium Energy Corp (UEC) and Energy Fuels (UUUU)."],
      ["Are there uranium ETFs?", "Yes. The Global X Uranium ETF (URA), Sprott Uranium Miners ETF (URNM) and VanEck Uranium and Nuclear ETF (NLR) hold baskets of miners and nuclear companies. NUKZ tracks nuclear energy more broadly."],
      ["Which stocks give exposure to small modular reactors?", "Listed SMR and advanced reactor developers include NuScale Power (SMR), Oklo (OKLO) and NANO Nuclear Energy (NNE). Large industrials such as GE Vernova (GEV) are also involved through the BWRX-300."],
      ["Can I buy physical uranium?", "Not directly, but some listed funds hold it. The Sprott Physical Uranium Trust (SRUUF) and Yellow Cake (YLLXF) both own physical uranium, so their share prices tend to follow the uranium price."],
      ["Is this investment advice?", "No. Nuclear Pulse publishes market data and news for information only. Always do your own research."],
    ],
    jsonLd: [{
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Uranium and nuclear stocks",
      numberOfItems: stocks.length,
      itemListElement: stocks.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: `${s.name} (${s.ticker})`, url: `${SITE}/uranium-stocks#${s.ticker}` })),
    }],
  });
}

export async function sendStocksPage(req, res) {
  const { stocks, uranium } = await loadStocks();
  // The list is useful without prices, but don't let a bad minute linger.
  const missing = stocks.filter((s) => !s.price).length;
  return sendPage(req, res, { html: renderStocksPage({ stocks, uranium }), maxAge: missing > stocks.length / 3 ? 60 : 600 });
}
