// Preview images (1200×630 PNG) for shared links to the search pages, plant
// pages and Learn: /share/<page> and /share/reactor-outages/<plant>, served by
// api/social/card.js. X shows little more than the picture, so each one carries
// the page's answer, and the date of the figures, since networks keep copies.

import { REACTOR_TYPES } from "../../src/data/constants.js";
import { SMR_PROJECTS, SMR_REVIEWED_AT, SMR_STAGE_NAMES, SMR_STATUS_ORDER } from "../../src/data/smrProjects.js";
import { RESTARTS_REVIEWED_AT } from "../../src/data/plantRestarts.js";
import { plantBySlug } from "../../src/data/usPlants.js";
import { formatDate, joinNames } from "./searchPages/layout.js";
import { describeUnits, fleetSummary, loadFleet } from "./searchPages/outages.js";
import { restartAnswer, restartStates } from "./searchPages/restarts.js";
import { loadStocks, monthMovers, pctText } from "./searchPages/stocks.js";
import { seriesPath } from "./searchPages/stepChart.js";
import { C, drawPng, frame, h } from "./socialCards.js";

const HEIGHT = 630;
const CHART = "#1c44c9";
const shortDate = (iso) => formatDate(iso, { month: "short", day: "numeric", year: "numeric" });

const title = (text, size = 66) => h("div", { fontFamily: "Newsreader", fontSize: size, lineHeight: 1.06, letterSpacing: -1.5 }, text);
const note = (text, style) => h("div", { fontSize: 26, lineHeight: 1.4, color: C.muted, ...style }, text);
const mono = (text, style) => h("div", { fontFamily: "JetBrains Mono", fontSize: 30, ...style }, text);

function chart({ values, max, width, height }) {
  const { line, area } = seriesPath({ values, max, width, height: height - 3, top: 3 });
  const path = (props) => ({ type: "path", props });
  return {
    type: "svg",
    props: {
      width, height, viewBox: `0 0 ${width} ${height}`,
      children: [
        path({ d: `M0 ${height - 0.5}H${width}`, stroke: C.faint, "stroke-width": 1 }),
        path({ d: area, fill: CHART, "fill-opacity": 0.16 }),
        path({ d: line, fill: "none", stroke: CHART, "stroke-width": 3 }),
      ],
    },
  };
}

export function outagesCard(history) {
  const { units, offline, offlineByDay } = fleetSummary(history);
  const names = offline.map((u) => u.unit);
  const list = names.length > 6 ? `${names.slice(0, 5).join(", ")} and ${names.length - 5} more` : joinNames(names);
  return frame({ eyebrow: "US reactor outages", date: shortDate(history.dates.at(-1)), height: HEIGHT },
    title(offline.length ? `${offline.length} of ${units.length} US reactors ${offline.length === 1 ? "is" : "are"} offline` : `All ${units.length} US reactors are online`),
    list ? note(list, { marginTop: 14 }) : null,
    history.dates.length > 30 ? h("div", { flexDirection: "column", marginTop: "auto" },
      note("Reactors offline each day, past year", { fontSize: 22, marginBottom: 10 }),
      chart({ values: offlineByDay, max: Math.max(5, ...offlineByDay), width: 1072, height: 150 })) : null);
}

export function plantCard(plant, history) {
  const units = describeUnits(history).filter((u) => u.plant === plant);
  if (!units.length) return null;
  const withChart = history.dates.length > 30;
  const rowHeight = Math.min(96, Math.floor(236 / units.length));
  return frame({ eyebrow: "Nuclear plant status", date: shortDate(history.dates.at(-1)), height: HEIGHT },
    title(`${plant.name} nuclear plant`, plant.name.length > 18 ? 54 : 66),
    note(`Near ${plant.near}, ${plant.state}${withChart ? ". Daily power over the past year:" : ""}`, { marginTop: 6 }),
    h("div", { flexDirection: "column", marginTop: "auto" }, units.map((u) => h("div", { alignItems: "center", height: rowHeight },
      h("div", { width: 300, fontSize: 28 }, u.unit),
      withChart ? chart({ values: u.values, max: 100, width: 560, height: rowHeight - 22 }) : null,
      mono(u.state === "offline" ? "Offline" : u.state === "restart" ? "Not restarted" : `${u.power}%`, {
        flex: 1, justifyContent: "flex-end", fontSize: u.state === "restart" ? 24 : 34, color: u.state === "offline" ? C.down : C.text,
      })))));
}

export function stocksCard(stocks) {
  const { priced, rising, asOf, enough } = monthMovers(stocks);
  if (!enough) return null;
  const column = (label, rows) => h("div", { flexDirection: "column", width: 500 },
    h("div", { fontSize: 22, fontWeight: 700, color: C.muted, paddingBottom: 10, borderBottom: `2px solid ${C.line}` }, label),
    rows.map((s) => h("div", { justifyContent: "space-between", alignItems: "center", height: 62 },
      h("div", { fontSize: 28 }, s.name.length > 24 ? s.ticker : s.name),
      mono(pctText(s.monthPct), { color: s.monthPct >= 0 ? C.up : C.down }))));
  return frame({ eyebrow: "Uranium and nuclear stocks", date: shortDate(asOf), height: HEIGHT },
    title(`${rising} of ${priced.length} are up over the past month`),
    h("div", { justifyContent: "space-between", marginTop: "auto" },
      column("Best", priced.slice(0, 3)),
      column("Worst", priced.slice(-3).reverse())));
}

export function smrCard() {
  const stages = SMR_STATUS_ORDER.map((status) => ({ label: SMR_STAGE_NAMES[status], count: SMR_PROJECTS.filter((p) => p.status === status).length }));
  const max = Math.max(...stages.map((s) => s.count));
  return frame({ eyebrow: "SMR tracker", date: shortDate(SMR_REVIEWED_AT), height: HEIGHT },
    title(`Where ${SMR_PROJECTS.length} small reactor projects stand`),
    h("div", { flexDirection: "column", marginTop: "auto" }, stages.map((s) => h("div", { alignItems: "center", height: 54 },
      h("div", { width: 390, fontSize: 27 }, s.label),
      h("div", { height: 28, width: Math.round(s.count / max * 560), background: CHART }),
      mono(String(s.count), { marginLeft: 18 })))));
}

export function restartsCard(history) {
  const plants = restartStates(history);
  const back = plants.filter((p) => p.running);
  return frame({ eyebrow: "Nuclear plant restarts", date: shortDate(RESTARTS_REVIEWED_AT), height: HEIGHT },
    title(back.length ? restartAnswer(plants).split(/(?<=\.) /)[0] : "Three closed US nuclear plants are coming back", 56),
    h("div", { flexDirection: "column", marginTop: "auto" }, plants.map((p) => h("div", { alignItems: "center", height: 78, borderTop: `1px solid ${C.faint}` },
      h("div", { width: 330, fontSize: 32 }, p.short || p.name),
      h("div", { width: 400, fontSize: 25, color: C.muted }, p.running ? "Restarted" : p.stage),
      h("div", { flex: 1, justifyContent: "flex-end", fontSize: 25 }, p.running ? "Done" : p.target)))));
}

export function learnCard() {
  // VVERs are counted inside PWR, and "Other" is not a design.
  const types = REACTOR_TYPES.filter((r) => !["VVER", "Other"].includes(r.type));
  const max = Math.max(...types.map((r) => r.reactorCount));
  return frame({ eyebrow: "Learn", height: HEIGHT },
    title("How the world's reactors work"),
    note("The main designs, with cutaway 3D models", { marginTop: 8 }),
    h("div", { flexDirection: "column", marginTop: "auto" }, types.map((r) => h("div", { alignItems: "center", height: 58 },
      h("div", { width: 420, fontSize: 27 }, r.full),
      h("div", { height: 28, width: Math.max(4, Math.round(r.reactorCount / max * 420)), background: CHART }),
      mono(`${r.reactorCount} operating`, { marginLeft: 18, fontSize: 24 })))));
}

async function build(page, slug) {
  if (page === "reactor-outages") {
    const plant = slug ? plantBySlug(slug) : null;
    if (slug && !plant) return null;
    const history = await loadFleet();
    return history && (plant ? plantCard(plant, history) : outagesCard(history));
  }
  if (slug) return null;
  if (page === "uranium-stocks") return stocksCard((await loadStocks()).stocks);
  if (page === "smr-tracker") return smrCard();
  if (page === "nuclear-plant-restarts") return restartsCard(await loadFleet().catch(() => null));
  if (page === "learn") return learnCard();
  return null;
}

/** Any failure falls back to the site-wide image, so a link never previews blank. */
export async function sendShareCard(res, page, slug) {
  try {
    const tree = await build(page, slug);
    if (tree) {
      const png = await drawPng(tree, HEIGHT);
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400");
      return res.status(200).send(Buffer.from(png));
    }
  } catch (err) {
    console.error("[share-card]", page, err?.message || err);
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Location", "/og.png?v=2");
  return res.status(302).send("");
}
