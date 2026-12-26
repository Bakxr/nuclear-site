// Runs after `vite build`. Gives /learn and /terminal their own HTML file: the
// same app, but with their own title, description and canonical address.
// Without this both serve the home page's tags, which tells search engines
// they are copies of the home page.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LEARN_FACTS, REACTOR_TYPES } from "../src/data/constants.js";
import { PAGE_META, SITE_URL } from "../src/data/pageMeta.js";

const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// For crawlers and readers without JavaScript; the app draws the real page.
const NOSCRIPT = {
  learn: () => `<h1>Learn: how nuclear reactors work</h1>
${REACTOR_TYPES.map((r) => `<h2>${esc(r.full)} (${esc(r.type)})</h2><p>${esc(r.desc)}</p><ul>${r.advantages.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`).join("\n")}
<h2>Nuclear facts</h2>
${LEARN_FACTS.map((f) => `<h3>${esc(f.headline)}</h3><p>${esc(f.fact)} Source: ${esc(f.source)}.</p>`).join("\n")}`,
  terminal: () => `<h1>Nuclear Pulse terminal</h1><p>${esc(PAGE_META.terminal.description)}</p>`,
};
const LINKS = `<p><a href="/">Home</a> <a href="/uranium-stocks">Uranium stocks</a> <a href="/smr-tracker">SMR tracker</a> <a href="/reactor-outages">Reactor outages</a></p>`;

function swap(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`[routes] index.html no longer has ${pattern}`);
  return html.replace(pattern, () => replacement);
}

export function routePage(html, view) {
  const { path, title, description, shareImage } = PAGE_META[view];
  const url = `${SITE_URL}${path}`;
  // The site name is its own tag, so it isn't repeated in the shared headline.
  const shareTitle = title.replace(/ \| Nuclear Pulse$/, "");
  const content = (key, attr, value) => [new RegExp(`<meta ${attr}="${key}" content="[^"]*" ?/?>`), `<meta ${attr}="${key}" content="${esc(value)}" />`];
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`],
    [/<link rel="canonical" href="[^"]*" ?\/?>/, `<link rel="canonical" href="${url}" />`],
    content("description", "name", description),
    content("og:title", "property", shareTitle),
    content("og:description", "property", description),
    content("og:url", "property", url),
    content("twitter:title", "name", shareTitle),
    content("twitter:description", "name", description),
    ...(shareImage ? [
      content("og:image", "property", `${SITE_URL}${shareImage.path}`),
      content("og:image:alt", "property", shareImage.alt),
      content("twitter:image", "name", `${SITE_URL}${shareImage.path}`),
      content("twitter:image:alt", "name", shareImage.alt),
    ] : []),
    [/<div id="root"><\/div>/, `<div id="root"></div>\n    <noscript>${NOSCRIPT[view]()}${LINKS}</noscript>`],
  ];
  return swaps.reduce((out, [pattern, replacement]) => swap(out, pattern, replacement), html);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
  const html = readFileSync(join(dist, "index.html"), "utf8");
  for (const view of ["learn", "terminal"]) {
    mkdirSync(join(dist, view), { recursive: true });
    writeFileSync(join(dist, view, "index.html"), routePage(html, view));
  }
  console.log("[routes] wrote /learn, /terminal");
}
