// /reactor-outages and /reactor-outages/<plant>, rendered from the NRC's daily
// Power Reactor Status Report so the answer is in the HTML itself.

import { US_PLANTS, plantBySlug, plantForUnit } from "../../../src/data/usPlants.js";
import { NUCLEAR_PLANTS } from "../../../src/data/plants.js";
import { fetchNrcFleetHistory, fetchNrcFleetStatus, historyFromStatus } from "../nrcFleet.js";
import { SITE, esc, formatDate, joinNames, layout, sendPage } from "./layout.js";
import { stepChart } from "./stepChart.js";

const SOURCE_URL = "https://www.nrc.gov/reading-rm/doc-collections/event-status/reactor-status/index.html";
// Units routinely report 95-99% while running normally.
const FULL_POWER = 95;
const PLANT_FACTS = new Map(NUCLEAR_PLANTS.filter((p) => p.country === "USA").map((p) => [p.name, p]));
const PARENT = ["Reactor outages", "reactor-outages"];

const dayCount = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const plantName = (plant) => `${plant.name} nuclear plant`;

/**
 * Runs of 0% in one unit's readings, oldest first. `openStart` means the unit
 * was already at 0% on the first day we have, so the true start is earlier.
 */
export function findOutages(dates, values) {
  const runs = [];
  let run = null;
  values.forEach((power, i) => {
    if (power === 0) {
      run ??= { from: dates[i], openStart: i === 0 };
      run.to = dates[i];
    } else if (power != null && run) {
      runs.push({ ...run, ongoing: false });
      run = null;
    }
  });
  if (run) runs.push({ ...run, ongoing: true });
  return runs.map((r) => ({ ...r, days: dayCount(r.from, r.to) }));
}

export function describeUnits({ dates, units }) {
  return Object.entries(units).map(([unit, values]) => {
    const power = values.at(-1);
    const outages = findOutages(dates, values);
    const current = outages.at(-1)?.ongoing ? outages.at(-1) : null;
    const plant = plantForUnit(unit);
    // Never above 0% in our records: still shut, not on an outage.
    const awaitingRestart = Boolean(plant?.awaitingRestart && current?.openStart);
    return {
      unit,
      power,
      previous: values.at(-2) ?? null,
      values,
      outages: awaitingRestart ? [] : outages,
      current,
      plant,
      state: awaitingRestart ? "restart" : power === 0 ? "offline" : power < FULL_POWER ? "reduced" : "full",
    };
  });
}

const STATE_LABEL = { offline: "Offline", reduced: "Reduced", full: "Full power", restart: "Not restarted" };
const pill = (u) => `<span class="pill ${{ offline: "down", reduced: "warn", full: "up", restart: "faint" }[u.state]}">${STATE_LABEL[u.state]}</span>`;
const unitLink = (u) => (u.plant ? `<a href="/reactor-outages/${u.plant.slug}">${esc(u.unit)}</a>` : esc(u.unit));
const since = (u) => (u.current.openStart ? `Before ${formatDate(u.current.from)}` : formatDate(u.current.from));
const sinceDays = (u) => `${u.current.openStart ? "Over " : ""}${plural(u.current.days, "day")}`;
const powerCell = (u) => `<td class="num" data-label="Power" data-sort="${u.power}"><span class="bar"><i style="width:${Math.max(0, Math.min(100, u.power))}%"></i></span>${u.power}%</td>`;

function unavailablePage({ slug = "reactor-outages", path, parent, title, h1 }) {
  return layout({
    slug,
    path,
    parent,
    title,
    description: "Which US nuclear reactors are offline or running at reduced power, from the NRC's daily Power Reactor Status Report.",
    h1,
    body: {
      intro: `<p>The latest report from the Nuclear Regulatory Commission could not be loaded just now. Please try again in a few minutes, or read it <a href="${SOURCE_URL}">at the source</a>.</p>`,
      main: "",
    },
  });
}

/** Operating units with today's state, and how many were at 0% each day. */
export function fleetSummary(history) {
  const all = describeUnits(history);
  const units = all.filter((u) => u.state !== "restart");
  return {
    all,
    units,
    offline: units.filter((u) => u.state === "offline").sort((a, b) => b.current.days - a.current.days || a.unit.localeCompare(b.unit)),
    offlineByDay: history.dates.map((_, i) => units.filter((u) => u.values[i] === 0).length),
  };
}

/** The NRC history, or today's report alone when the yearly files fail. */
export const loadFleet = async () => await fetchNrcFleetHistory() || historyFromStatus(await fetchNrcFleetStatus());

/** What moved between the last two reports. */
function changesSection(units, dates) {
  const moved = units.filter((u) => u.previous != null && u.previous !== u.power);
  const back = moved.filter((u) => u.previous === 0);
  const down = moved.filter((u) => u.power === 0);
  const swings = moved.filter((u) => u.previous !== 0 && u.power !== 0 && Math.abs(u.power - u.previous) >= 10);
  const items = [
    ...down.map((u) => `<li>${unitLink(u)} went offline, from ${u.previous}%.</li>`),
    ...back.map((u) => `<li>${unitLink(u)} came back online and is at ${u.power}%.</li>`),
    ...swings.map((u) => `<li>${unitLink(u)} ${u.power > u.previous ? "rose" : "dropped"} from ${u.previous}% to ${u.power}%.</li>`),
  ];
  return `<section class="group" aria-labelledby="changes">
      <h2 id="changes">What changed since ${formatDate(dates.at(-2), { month: "long", day: "numeric" })}</h2>
      ${items.length ? `<ul class="changes">${items.join("")}</ul>` : `<p>No unit went offline, came back or moved by 10 points or more.</p>`}
    </section>`;
}

export function renderOutagesPage(history) {
  const { dates } = history;
  const latest = dates.at(-1);
  const { all, units, offline, offlineByDay } = fleetSummary(history);
  const waiting = all.filter((u) => u.state === "restart");
  const by = (state) => units.filter((u) => u.state === state);
  const reduced = by("reduced").sort((a, b) => a.power - b.power);
  const full = by("full");
  const date = formatDate(latest);
  const verb = offline.length === 1 ? "is" : "are";
  const names = offline.map((u) => u.unit);

  const answer = offline.length
    ? `${offline.length} of ${units.length} operating US reactors ${verb} offline: ${joinNames(names)}.`
    : `None of the ${units.length} operating US reactors is offline.`;
  const metaAnswer = names.length > 5
    ? `${offline.length} of ${units.length} operating US reactors are offline, including ${joinNames(names.slice(0, 3))}.`
    : answer;

  const peak = Math.max(...offlineByDay);
  const max = Math.max(5, Math.ceil(peak / 5) * 5);
  const tickStep = max > 15 ? 10 : 5;
  const ticks = Array.from({ length: Math.floor(max / tickStep) + 1 }, (_, i) => i * tickStep);
  const peakDate = dates[offlineByDay.indexOf(peak)];

  const states = [...new Set(US_PLANTS.map((p) => p.state))].sort();

  const main = `
    <div class="stats">
      <div class="stat"><b>${offline.length}</b><span>Offline</span></div>
      <div class="stat"><b>${reduced.length}</b><span>Reduced power</span></div>
      <div class="stat"><b>${full.length}</b><span>At or near full power</span></div>
      <div class="stat"><b>${units.length}</b><span>Operating reactors</span></div>
    </div>
    ${offline.length ? `<section class="group" aria-labelledby="offline">
      <h2 id="offline">Offline now</h2>
      <div class="table-wrap"><table class="stack">
        <thead><tr><th>Reactor</th><th>Location</th><th>Operator</th>${dates.length > 1 ? `<th>Offline since</th><th class="num">So far</th>` : ""}</tr></thead>
        <tbody>${offline.map((u) => `<tr><td class="lead">${unitLink(u)}</td><td data-label="Location">${u.plant ? esc(`${u.plant.near}, ${u.plant.state}`) : "—"}</td><td data-label="Operator">${esc(u.plant?.operator ?? "—")}</td>${dates.length > 1 ? `<td data-label="Offline since">${since(u)}</td><td class="num" data-label="So far">${sinceDays(u)}</td>` : ""}</tr>`).join("")}</tbody>
      </table></div>
    </section>` : ""}
    ${waiting.map((u) => `<p class="note">${esc(u.plant.note)} <a href="/reactor-outages/${u.plant.slug}">More on ${esc(u.plant.name)}</a></p>`).join("")}
    ${reduced.length ? `<section class="group" aria-labelledby="reduced">
      <h2 id="reduced">Running at reduced power</h2>
      <div class="table-wrap"><table class="stack">
        <thead><tr><th>Reactor</th><th>Location</th><th class="num">Power</th><th class="num">Day before</th></tr></thead>
        <tbody>${reduced.map((u) => `<tr><td class="lead">${unitLink(u)}</td><td data-label="Location">${u.plant ? esc(`${u.plant.near}, ${u.plant.state}`) : "—"}</td>${powerCell(u)}<td class="num" data-label="Day before">${u.previous ?? "—"}${u.previous == null ? "" : "%"}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>` : ""}
    ${dates.length > 1 ? changesSection(units, dates) : ""}
    ${dates.length > 30 ? `<section class="group" aria-labelledby="year">
      <h2 id="year">Reactors offline each day</h2>
      <p>The most offline at once was ${peak}, on ${formatDate(peakDate)}. Plants schedule refueling for spring and autumn, when power demand is lower.</p>
      ${stepChart({ dates, values: offlineByDay, max, ticks, label: `US reactors offline each day, ${formatDate(dates[0])} to ${date}. Peak ${peak}, now ${offline.length}.` })}
    </section>` : ""}
    <section class="group" aria-labelledby="units">
      <h2 id="units">Every US reactor</h2>
      <div class="filter" data-filter="fleet" hidden>
        <label for="fleet-filter">Find a plant or state</label>
        <input id="fleet-filter" type="search" placeholder="Vogtle, Texas, Duke…" autocomplete="off" />
        <span class="meta" role="status" aria-live="polite"></span>
      </div>
      <div class="table-wrap"><table class="stack compact" id="fleet" data-sortable>
        <thead><tr><th>Reactor</th><th>State</th><th>Operator</th><th class="num">Power</th><th>Status</th></tr></thead>
        <tbody>${all.map((u) => `<tr><td class="lead">${unitLink(u)}</td><td data-label="State">${esc(u.plant?.state ?? "—")}</td><td data-label="Operator">${esc(u.plant?.operator ?? "—")}</td>${powerCell(u)}<td data-label="Status">${pill(u)}</td></tr>`).join("\n")}</tbody>
      </table></div>
    </section>
    <section class="group" aria-labelledby="states">
      <h2 id="states">Plants by state</h2>
      <dl class="states">${states.map((state) => `<div><dt>${state}</dt><dd>${US_PLANTS.filter((p) => p.state === state).map((p) => `<a href="/reactor-outages/${p.slug}">${esc(p.name)}</a>`).join(", ")}</dd></div>`).join("")}</dl>
    </section>`;

  return layout({
    slug: "reactor-outages",
    crumb: "Reactor outages",
    offer: {
      title: "Follow what happens next",
      text: "Reactor news, the uranium price and the week's biggest stock moves, in one free five-minute email every Sunday.",
    },
    share: { version: latest, alt: `${metaAnswer} NRC report for ${date}.` },
    title: "Nuclear Reactor Outages Today: US Plants Offline | Nuclear Pulse",
    description: `${metaAnswer} ${reduced.length ? `${reduced.length} more at reduced power. ` : ""}NRC report for ${date}, updated daily.`,
    h1: `US nuclear reactor <em>outages</em> today`,
    body: {
      intro: `<p class="answer">${esc(answer)}${reduced.length ? ` ${reduced.length === 1 ? "One more is" : `${reduced.length} more are`} running at reduced power.` : ""}</p>
      <p class="meta">NRC report for <time datetime="${latest}">${date}</time> · <a href="${SOURCE_URL}">source</a></p>`,
      main,
    },
    faq: [
      ["Which US nuclear reactors are offline today?", `${answer} This is from the NRC report for ${date}.`],
      ["Why do nuclear reactors go offline?", "Most outages are planned. Each unit stops every 18 to 24 months to refuel, usually in spring or autumn. Units also stop for maintenance, equipment faults or grid problems. The NRC's daily figures give each unit's power level, not the reason."],
      ["Why would a reactor run at reduced power?", "Common reasons are starting up or shutting down around an outage, maintenance, equipment limits, grid conditions and, in summer, cooling-water temperature. This page counts a unit as reduced when it is below 95%."],
      ["Where does this data come from?", "The US Nuclear Regulatory Commission publishes a Power Reactor Status Report listing each commercial unit's output as a percentage of full power. This page reads the latest one."],
    ],
    jsonLd: [{
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: "US nuclear reactor daily power status",
      description: "Daily power level of every US commercial nuclear reactor, with current outages and the past year of outage history, compiled from the NRC Power Reactor Status Report.",
      url: `${SITE}/reactor-outages`,
      isBasedOn: SOURCE_URL,
      temporalCoverage: `${dates[0]}/${latest}`,
      dateModified: latest,
      spatialCoverage: "United States",
      creator: { "@type": "Organization", name: "Nuclear Pulse", url: `${SITE}/` },
      isAccessibleForFree: true,
    }],
  });
}

const statusSentence = (u) => (u.state === "restart"
  ? `${u.unit} has not restarted and is at 0% power`
  : u.state === "offline"
  ? `${u.unit} is offline${u.current.openStart ? "" : ` and has been since ${formatDate(u.current.from)}`}`
  : `${u.unit} is running at ${u.power}% power`);

export function renderPlantPage(plant, history) {
  const { dates } = history;
  const latest = dates.at(-1);
  const units = describeUnits(history).filter((u) => u.plant === plant);
  if (!units.length) return null;
  const facts = PLANT_FACTS.get(plant.plant);
  const date = formatDate(latest);
  const allFull = units.every((u) => u.state === "full");
  const answer = units.length > 1 && allFull
    ? `All ${units.length} ${plant.name} reactors are running at or near full power.`
    : units.map((u) => `${statusSentence(u)}.`).join(" ");

  const average = (u) => {
    const known = u.values.filter((v) => v != null);
    return Math.round(known.reduce((sum, v) => sum + v, 0) / known.length);
  };
  const outages = units.flatMap((u) => u.outages.map((o) => ({ ...o, unit: u.unit }))).sort((a, b) => b.from.localeCompare(a.from));
  const neighbours = US_PLANTS.filter((p) => p !== plant && p.state === plant.state);
  const siblings = US_PLANTS.filter((p) => p !== plant && p.operator === plant.operator && p.state !== plant.state);
  const linkList = (plants) => plants.map((p) => `<a href="/reactor-outages/${p.slug}">${esc(p.name)}</a>`).join(", ");
  const period = `${formatDate(dates[0])} to ${date}`;

  const main = `
    <div class="stats">
      ${units.map((u) => `<div class="stat"><b>${u.power}%</b><span>${esc(u.unit)}</span></div>`).join("")}
    </div>
    ${plant.note ? `<p class="note">${esc(plant.note)}${plant.awaitingRestart ? ` <a href="/nuclear-plant-restarts#${plant.slug}">What is left before the restart</a>` : ""}</p>` : ""}
    ${dates.length > 1 ? `<section class="group" aria-labelledby="history">
      <h2 id="history">Power output, day by day</h2>
      ${units.map((u) => `<h3>${esc(u.unit)} <span class="meta">averaged ${average(u)}% from ${period}</span></h3>
      ${stepChart({ dates, values: u.values, max: 100, ticks: [0, 50, 100], suffix: "%", label: `${u.unit} daily power, ${period}. Average ${average(u)}%, now ${u.power}%.` })}`).join("\n")}
    </section>
    <section class="group" aria-labelledby="outages">
      <h2 id="outages">Outages since ${formatDate(dates[0], { month: "long", year: "numeric" })}</h2>
      ${outages.length ? `<div class="table-wrap"><table class="stack">
        <thead><tr><th>Reactor</th><th>First day at 0%</th><th>Last day at 0%</th><th class="num">Length</th></tr></thead>
        <tbody>${outages.map((o) => `<tr><td class="lead">${esc(o.unit)}</td><td data-label="First day at 0%">${o.openStart ? "Before " : ""}${formatDate(o.from)}</td><td data-label="Last day at 0%">${o.ongoing ? "Still offline" : formatDate(o.to)}</td><td class="num" data-label="Length">${o.openStart ? "Over " : ""}${plural(o.days, "day")}</td></tr>`).join("")}</tbody>
      </table></div>` : units.every((u) => u.state === "restart") ? `<p>At 0% in every NRC report from ${period}.</p>` : `<p>No day at 0% power in the NRC reports from ${period}.</p>`}
    </section>` : ""}
    <section class="group" aria-labelledby="facts">
      <h2 id="facts">About the plant</h2>
      <dl class="facts">
        <div><dt>Location</dt><dd>Near ${esc(plant.near)}, ${esc(plant.state)}</dd></div>
        <div><dt>Operator</dt><dd>${esc(plant.operator)}${plant.ticker ? ` (<a href="/uranium-stocks#${plant.ticker}">${plant.ticker}</a>)` : ""}</dd></div>
        <div><dt>Reactors</dt><dd>${units.length}</dd></div>
        ${facts?.capacity ? `<div><dt>Capacity</dt><dd>${facts.capacity.toLocaleString("en-US")} MW</dd></div>` : ""}
        ${/^(PWR|BWR)$/.test(facts?.type || "") ? `<div><dt>Type</dt><dd>${facts.type === "PWR" ? "Pressurized water" : "Boiling water"} (<a href="/learn">how it works</a>)</dd></div>` : ""}
      </dl>
      ${neighbours.length ? `<p>Also in ${esc(plant.state)}: ${linkList(neighbours)}.</p>` : ""}
      ${siblings.length ? `<p>Also run by ${esc(plant.operator)}: ${linkList(siblings)}.</p>` : ""}
      <p><a href="/reactor-outages">See every US reactor's status today</a></p>
    </section>`;

  return layout({
    slug: "reactor-outages",
    path: `reactor-outages/${plant.slug}`,
    parent: PARENT,
    crumb: plant.name,
    offer: {
      title: `Keep up with nuclear beyond ${plant.name}`,
      text: "Reactor news, the uranium price and the week's biggest stock moves, in one free five-minute email every Sunday.",
    },
    share: { version: latest, alt: `${answer} NRC report for ${date}.` },
    title: `${plant.name} Nuclear Plant Status Today and Outages | Nuclear Pulse`,
    description: `${answer} NRC report for ${date}${dates.length > 1 ? ", with daily power output and outages over the past year" : ""}.`,
    h1: `${esc(plant.name)} nuclear plant <em>status</em>`,
    body: {
      intro: `<p class="answer">${esc(answer)}</p>
      <p class="meta">NRC report for <time datetime="${latest}">${date}</time> · <a href="${SOURCE_URL}">source</a></p>`,
      main,
    },
    faq: [
      [`Is the ${plantName(plant)} running today?`, `${answer} This is from the NRC report for ${date}.`],
      [`Who operates the ${plantName(plant)}?`, `${plant.operator} operates ${plant.name}, near ${plant.near}, ${plant.state}.`],
    ],
  });
}

function notFoundPage() {
  return layout({
    slug: "reactor-outages",
    parent: PARENT,
    crumb: "Not found",
    title: "Plant not found | Nuclear Pulse",
    description: "This page does not exist.",
    noindex: true,
    offer: null,
    h1: "We don't have that plant",
    body: { intro: `<p><a href="/reactor-outages">See every US reactor's status today</a></p>`, main: "" },
  });
}

export async function sendOutagesPage(req, res, slug = "") {
  const plant = slug ? plantBySlug(slug) : null;
  if (slug && !plant) return sendPage(req, res, { html: notFoundPage(), status: 404 });

  const history = await loadFleet();
  const html = history && (plant ? renderPlantPage(plant, history) : renderOutagesPage(history));
  if (html) return sendPage(req, res, { html });

  return sendPage(req, res, {
    status: 503,
    html: unavailablePage(plant
      ? { path: `reactor-outages/${plant.slug}`, parent: PARENT, title: `${plant.name} Nuclear Plant Status | Nuclear Pulse`, h1: `${esc(plant.name)} nuclear plant <em>status</em>` }
      : { title: "Nuclear Reactor Outages Today | Nuclear Pulse", h1: `US nuclear reactor <em>outages</em> today` }),
  });
}
