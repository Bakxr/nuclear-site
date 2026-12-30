// Generates the static search page and the sitemap into public/ before
// `vite build`. Content comes from the same data files the app uses, so the
// page never drifts from the site.
//
//   /smr-tracker   /sitemap.xml
//
// /uranium-stocks, /reactor-outages and /nuclear-plant-restarts are rendered per request instead, so
// today's figures are in the HTML (api/_lib/searchPages/).
//
// Output is git-ignored; this runs on every build.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, esc, formatDate, joinNames, layout } from "../api/_lib/searchPages/layout.js";
import { SMR_PROJECTS, SMR_REVIEWED_AT, SMR_STAGE_NAMES, SMR_STATUS_ORDER, compareSmrProjects } from "../src/data/smrProjects.js";
import { RESTARTS_REVIEWED_AT } from "../src/data/plantRestarts.js";
import { US_PLANTS } from "../src/data/usPlants.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

// ── /smr-tracker ─────────────────────────────────────────────────────────
const STAGES = {
  Operational: [SMR_STAGE_NAMES.Operational, "Producing power today."],
  Construction: [SMR_STAGE_NAMES.Construction, "Being built now."],
  Licensed: [SMR_STAGE_NAMES.Licensed, "The regulator has approved the design or issued a permit, but construction has not started."],
  Licensing: [SMR_STAGE_NAMES.Licensing, "Under formal review by a regulator."],
  Design: [SMR_STAGE_NAMES.Design, "Proposed, with no construction approval yet."],
};
const TYPES = {
  PWR: "Pressurized water", BWR: "Boiling water", HTGR: "High-temperature gas", SFR: "Sodium-cooled fast", FHR: "Fluoride salt-cooled", MSR: "Molten salt",
};
// Developers readers can look up on /uranium-stocks.
const LISTED = { "GE Vernova Hitachi": "GEV", NuScale: "SMR", "Rolls-Royce SMR": "RYCEY" };
const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function smrTrackerPage() {
  const projects = [...SMR_PROJECTS].sort(compareSmrProjects);
  const at = (status) => projects.filter((p) => p.status === status);
  const short = (p) => p.name.replace(/\s*\(.*\)$/, "");
  const link = (p) => `<a href="#${slugOf(p.name)}">${esc(short(p))}</a>`;
  const countries = [...new Set(projects.map((p) => p.country))].sort();
  const year = SMR_REVIEWED_AT.slice(0, 4);
  const operating = at("Operational");
  const building = at("Construction");
  const answer = `${operating.length} small modular reactor designs are operating (${joinNames(operating.map(short))}) and ${building.length} are under construction (${joinNames(building.map(short))}).`;

  const main = `
    <div class="stats">
      ${SMR_STATUS_ORDER.map((s) => `<div class="stat"><b>${at(s).length}</b><span>${STAGES[s][0]}</span></div>`).join("")}
    </div>
    ${SMR_STATUS_ORDER.filter((s) => at(s).length).map((s) => `<section class="group" aria-labelledby="stage-${slugOf(s)}">
      <h2 id="stage-${slugOf(s)}">${STAGES[s][0]}</h2>
      <p>${STAGES[s][1]}</p>
      <div class="table-wrap"><table class="stack smr">
        <thead><tr><th>Design</th><th>Developer</th><th>Country</th><th>Type</th><th class="num">Size</th><th class="num">${s === "Operational" ? "Started" : "Target"}</th></tr></thead>
        <tbody>
          ${at(s).map((p) => `<tr id="${slugOf(p.name)}"><td class="lead"><strong>${esc(p.name)}</strong><span class="desc">${esc(p.desc)}</span></td><td data-label="Developer">${esc(p.company)}${LISTED[p.company] ? ` (<a href="/uranium-stocks#${LISTED[p.company]}">${LISTED[p.company]}</a>)` : ""}</td><td data-label="Country">${esc(p.country)}</td><td data-label="Type">${esc(TYPES[p.type] || p.type)}</td><td class="num" data-label="Size">${esc(p.capacity)} MW</td><td class="num" data-label="${s === "Operational" ? "Started" : "Target"}">${esc(p.year ?? "TBD")}</td></tr>`).join("\n          ")}
        </tbody>
      </table></div>
    </section>`).join("\n")}
    <section class="group" aria-labelledby="countries">
      <h2 id="countries">SMR projects by country</h2>
      <dl class="states">${countries.map((c) => `<div><dt>${esc(c)}</dt><dd>${projects.filter((p) => p.country === c).map(link).join(", ")}</dd></div>`).join("")}</dl>
      <p>Want to follow the companies? See <a href="/uranium-stocks#reactors-smr">reactor and SMR stocks</a>.</p>
    </section>`;

  return layout({
    slug: "smr-tracker",
    crumb: "SMR tracker",
    offer: {
      title: "Follow what gets built next",
      text: "New reactors, the uranium price and the week's biggest stock moves, in one free five-minute email every Sunday.",
    },
    share: { version: SMR_REVIEWED_AT, alt: `Where ${projects.length} small modular reactor projects stand: ${SMR_STATUS_ORDER.map((s) => `${at(s).length} ${STAGES[s][0].toLowerCase()}`).join(", ")}.` },
    title: `SMR Tracker ${year}: Small Modular Reactor Projects by Status | Nuclear Pulse`,
    description: `${operating.length} SMR designs operating, ${building.length} under construction. The status, developer, size and target date of ${projects.length} small modular reactor projects worldwide.`,
    h1: `Small modular reactor <em>tracker</em>`,
    body: {
      intro: `<p class="answer">${esc(answer)}</p>
      <p>Where ${projects.length} of the most-watched small modular reactors (SMRs) actually stand, from furthest along to earliest stage.</p>
      <p class="meta">Last checked <time datetime="${SMR_REVIEWED_AT}">${formatDate(SMR_REVIEWED_AT)}</time></p>`,
      main,
    },
    faq: [
      ["What is a small modular reactor?", "An SMR is a nuclear reactor of roughly 300 MW or less, designed to be built largely in factories and shipped to site. The goal is lower upfront cost and faster, more repeatable construction than large reactors."],
      ["Are any SMRs operating today?", "Yes. China's HTR-PM has been in commercial operation since December 2023, and Russia's RITM-200 reactors power its newest nuclear icebreakers. Most Western designs are still in licensing or construction."],
      ["Which SMR is closest to operation in North America?", "Ontario Power Generation's BWRX-300 at the Darlington site in Canada has been under construction since 2025, but OPG said in November 2026 that it will miss its October 2030 target and has not set a new date. In the US, TerraPower's Natrium in Wyoming and Kairos Power's Hermes 2 in Tennessee started construction in 2026, both with 2030 targets."],
    ],
    jsonLd: [{
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Small modular reactor projects",
      numberOfItems: projects.length,
      itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE}/smr-tracker#${slugOf(p.name)}` })),
    }],
  });
}

// ── /sitemap.xml ─────────────────────────────────────────────────────────
function sitemap() {
  const urls = [
    ["/"], ["/uranium-stocks"], ["/smr-tracker", SMR_REVIEWED_AT], ["/reactor-outages"], ["/nuclear-plant-restarts", RESTARTS_REVIEWED_AT], ["/learn"], ["/terminal"],
    ...US_PLANTS.map((p) => [`/reactor-outages/${p.slug}`]),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, lastmod]) => `  <url><loc>${SITE}${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
}

// Left over from older builds: a static file here would win over the live page.
for (const old of ["uranium-stocks", "reactor-outages", "nuclear-plant-restarts"]) rmSync(join(ROOT, old), { recursive: true, force: true });
mkdirSync(join(ROOT, "smr-tracker"), { recursive: true });
writeFileSync(join(ROOT, "smr-tracker", "index.html"), smrTrackerPage());
writeFileSync(join(ROOT, "sitemap.xml"), sitemap());
console.log("[seo] wrote /smr-tracker, /sitemap.xml");
