// /nuclear-plant-restarts: closed US plants on their way back. The facts are in
// src/data/plantRestarts.js; whether a plant is running comes from the NRC's
// daily report, so the answer changes by itself on the day one starts.

import { NOT_RESTARTING, PLANT_RESTARTS, RESTARTS_REVIEWED_AT } from "../../../src/data/plantRestarts.js";
import { SITE, esc, formatDate, joinNames, layout, sendPage } from "./layout.js";
import { describeUnits, loadFleet } from "./outages.js";

const shortName = (p) => p.short || p.name;
const ext = ([label, url]) => `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>`;

/** Each plant with today's NRC reading, when the NRC lists it. */
export function restartStates(history) {
  const units = new Map(history ? describeUnits(history).map((u) => [u.unit, u]) : []);
  return PLANT_RESTARTS.map((p) => {
    const live = p.unit ? units.get(p.unit) : null;
    return { ...p, power: live?.power ?? null, running: Boolean(live && live.state !== "restart") };
  });
}

/** One sentence each for the page, the search result and the preview image. */
export function restartAnswer(plants) {
  const back = plants.filter((p) => p.running);
  const waiting = plants.filter((p) => !p.running);
  const dates = waiting.map((p) => `${shortName(p)} (${p.target === "No date given" ? "no date given" : p.target.toLowerCase()})`);
  if (!back.length) return `Three closed US nuclear plants are being brought back: ${joinNames(dates)}. None is producing power yet.`;
  return `${joinNames(back.map(shortName))} ${back.length === 1 ? "has" : "have"} restarted.${waiting.length ? ` Still to come: ${joinNames(dates)}.` : ""}`;
}

export function renderRestartsPage(history) {
  const plants = restartStates(history);
  const reportDate = history?.dates.at(-1);
  const answer = restartAnswer(plants);
  const palisades = plants.find((p) => p.id === "palisades");
  const crane = plants.find((p) => p.id === "crane");
  const total = plants.reduce((sum, p) => sum + p.mw, 0).toLocaleString("en-US");
  const live = (p) => `The NRC report for ${formatDate(reportDate)} shows it at ${p.power}% power.`;
  const palisadesAnswer = palisades.running
    ? `Yes, it has restarted. ${live(palisades)}`
    : `Not yet. ${palisades.power == null ? "" : `${live(palisades)} `}${palisades.summary}`;

  const main = `
    <section class="group" aria-labelledby="compare">
      <h2 id="compare">The three restarts side by side</h2>
      <div class="table-wrap"><table class="stack">
        <thead><tr><th>Plant</th><th>Owner</th><th>Closed</th><th>Where it stands</th><th>Target</th><th class="num">Size</th></tr></thead>
        <tbody>${plants.map((p) => `<tr><td class="lead"><a href="#${p.id}">${esc(p.name)}</a><span class="desc">${esc(p.near)}</span></td><td data-label="Owner">${esc(p.owner)}</td><td data-label="Closed">${p.closed}</td><td data-label="Where it stands">${p.running ? "Restarted" : esc(p.stage)}</td><td data-label="Target">${p.running ? "Done" : esc(p.target)}</td><td class="num" data-label="Size">${p.mw} MW</td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    ${plants.map((p) => `<section class="group" id="${p.id}" aria-labelledby="${p.id}-title">
      <h2 id="${p.id}-title">${esc(p.name)}</h2>
      <p>${p.running ? `${esc(shortName(p))} is back in service. ${live(p)}` : `${esc(p.summary)}${p.power == null ? "" : ` ${live(p)}`}`}</p>
      <dl class="facts">
        <div><dt>Power goes to</dt><dd>${esc(p.buyer)}</dd></div>
        <div><dt>Funding</dt><dd>${esc(p.loan)}</dd></div>
        <div><dt>Owner</dt><dd>${esc(p.owner)}${p.ticker ? ` (<a href="/uranium-stocks#${p.ticker}">${p.ticker}</a>)` : ""}</dd></div>
      </dl>
      ${p.running ? "" : `<h3>Done</h3>
      <ul class="changes">${p.done.map((s) => `<li>${esc(s)}.</li>`).join("")}</ul>
      <h3>Still to do</h3>
      <ul class="changes">${p.left.map((s) => `<li>${esc(s)}.</li>`).join("")}</ul>`}
      <p class="meta">Sources: ${p.sources.map(ext).join(", ")}</p>
      ${p.slug ? `<p><a href="/reactor-outages/${p.slug}">See ${esc(shortName(p))}'s power level in the latest NRC report</a></p>` : ""}
    </section>`).join("\n")}
    <section class="group" aria-labelledby="others">
      <h2 id="others">Closed plants that are not restarting</h2>
      ${NOT_RESTARTING.map((p) => `<h3>${esc(p.name)}</h3><p>${esc(p.text)} <span class="meta">Source: ${ext(p.source)}</span></p>`).join("")}
      <p>For new plants instead of old ones, see the <a href="/smr-tracker">small reactor tracker</a>. For the plants running today, see <a href="/reactor-outages">US reactor status</a>.</p>
    </section>`;

  return layout({
    slug: "nuclear-plant-restarts",
    crumb: "Plant restarts",
    offer: {
      title: "Know when one of them restarts",
      text: "The main nuclear stories, the uranium price and the week's biggest stock moves, in one free five-minute email every Sunday.",
    },
    share: { version: `${RESTARTS_REVIEWED_AT}${plants.map((p) => (p.running ? `-${p.id}` : "")).join("")}`, alt: answer },
    title: "Nuclear Plant Restarts: Palisades, Crane, Duane Arnold | Nuclear Pulse",
    description: `${answer} What is done and what is left at each plant.`,
    h1: `US nuclear plant <em>restarts</em>`,
    body: {
      intro: `<p class="answer">${esc(answer)}</p>
      <p>Together they would add about ${total} MW. No US nuclear plant had come back from permanent shutdown before these.</p>
      <p class="meta">Last checked <time datetime="${RESTARTS_REVIEWED_AT}">${formatDate(RESTARTS_REVIEWED_AT)}</time></p>`,
      main,
    },
    faq: [
      ["Is the Palisades nuclear plant running?", palisadesAnswer],
      ["Is Three Mile Island reopening?", crane.running ? "Unit 1, now called the Crane Clean Energy Center, has restarted. Unit 2, where the 1979 accident happened, is being dismantled." : `Unit 1 is, under a new name: the Crane Clean Energy Center. Constellation expects it back in the ${crane.target.toLowerCase()}, with Microsoft buying the power. Unit 2, where the 1979 accident happened, is being dismantled.`],
      ["Who approves a nuclear plant restart?", "The US Nuclear Regulatory Commission. It reviews the environmental effects and the safety case separately, and inspects the plant before it can run."],
      ["Why are closed nuclear plants restarting?", "Demand for electricity is rising, partly from data centers, and repairing an existing plant can be faster than building a new one. Microsoft and Google have signed long deals for the power from two of the three."],
    ],
    jsonLd: [{
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "US nuclear plants being restarted",
      numberOfItems: plants.length,
      itemListElement: plants.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE}/nuclear-plant-restarts#${p.id}` })),
    }],
  });
}

export async function sendRestartsPage(req, res) {
  // The page stands without the NRC reading, so a failed fetch only drops that line.
  const history = await loadFleet().catch(() => null);
  return sendPage(req, res, { html: renderRestartsPage(history) });
}
