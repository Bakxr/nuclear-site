// Opens the live site the way a reader does and lists what is broken.
// Run by .github/workflows/site-check.yml. When something is broken it comments
// on the open pull request titled ALARM_TITLE, which wakes the Claude session
// that looks after the site. A clean run says nothing.
//
//   node scripts/check-site.mjs                 print problems only
//   ALARM=1 GITHUB_TOKEN=… node scripts/…       also raise the alarm
//
// It never signs up, signs in or buys anything: those requests are blocked, and
// so is visit tracking, so checks do not count as readers.

import { pathToFileURL } from "node:url";

const SITE = (process.env.SITE_URL || "https://thenuclearpulse.com").replace(/\/$/, "");
const DAY = 24 * 60 * 60 * 1000;
export const ALARM_TITLE = "Site alarm: keep this open";
const MARK = "<!-- site-check:";
// Repeat an unchanged alarm only after this long.
const REPEAT_MS = 3 * DAY;

// Pages whose content is in the HTML, with text that must be there.
const PAGES = {
  "/": "Nuclear Pulse",
  "/learn": "How Nuclear Reactors Work",
  "/terminal": "Nuclear Market Terminal",
  "/reactor-outages": "Every US reactor",
  "/reactor-outages/salem": "Power output, day by day",
  "/reactor-outages/vogtle": "Power output, day by day",
  "/nuclear-plant-restarts": "Duane Arnold",
  "/uranium-stocks": "Cameco",
  "/smr-tracker": "BWRX-300",
  "/legal/privacy.html": "Privacy Policy",
  "/legal/terms.html": "Terms",
};

const ageDays = (value, now) => (now - new Date(value).getTime()) / DAY;
const older = (value, days, now) => !(ageDays(value, now) <= days);

/** Problems in the /api/news payload. The limits allow for long holidays. */
export function newsProblems(data, now = Date.now()) {
  const out = [];
  const articles = data?.articles || [];
  if (articles.length < 10) out.push("The news list is empty or nearly empty");
  else if (older(Math.max(...articles.map((a) => new Date(a.pubDate).getTime() || 0)), 5, now)) out.push("No news story is newer than 5 days");
  if (!(data?.uranium?.pricePerLb > 0)) out.push("The uranium price is missing");
  else if (older(data.uranium.asOf, 8, now)) out.push("The uranium price is more than 8 days old");
  if (!(data?.fleet?.total > 80)) out.push("The US reactor count is missing");
  else if (older(data.fleet.reportDate, 7, now)) out.push("The reactor outage report is more than 7 days old");
  return out;
}

/** Problems in the /api/market/quotes payload. */
export function quoteProblems(data, tickers, now = Date.now()) {
  const out = [];
  const quotes = data?.quotes || {};
  const missing = tickers.filter((t) => !(quotes[t]?.price > 0));
  if (missing.length) out.push(`Stock prices are missing for ${missing.join(", ")}`);
  if (tickers.some((t) => quotes[t]?.price > 0 && older(quotes[t].asOf, 6, now))) out.push("Stock prices are more than 6 days old");
  return out;
}

/** Whether to comment, given the last alarm comment and today's problems. */
export function shouldAlarm(last, problems, now = Date.now()) {
  if (!problems.length) return false;
  if (!last || last.state !== "broken") return true;
  return last.key !== alarmKey(problems) || now - new Date(last.at).getTime() > REPEAT_MS;
}

export const alarmKey = (problems) => Buffer.from([...problems].sort().join("\n")).toString("base64url");
const marker = (state, key) => `${MARK}${state}:${key} -->`;

export function parseMarker(comment) {
  const match = String(comment?.body || "").match(/<!-- site-check:(broken|fixed):([\w-]*) -->/);
  return match ? { state: match[1], key: match[2], at: comment.created_at, id: comment.id, body: comment.body } : null;
}

async function get(path) {
  const res = await fetch(SITE + path, { signal: AbortSignal.timeout(45_000), headers: { "user-agent": "NuclearPulseSiteCheck/1.0" } });
  return { status: res.status, text: await res.text() };
}

async function checkPages() {
  const out = [];
  for (const [path, text] of Object.entries(PAGES)) {
    try {
      const page = await get(path);
      if (page.status !== 200) out.push(`${path} does not load (error ${page.status})`);
      else if (!page.text.includes(text)) out.push(`${path} is missing its content`);
    } catch {
      out.push(`${path} does not respond`);
    }
  }
  for (const [path, judge] of [
    ["/api/news", newsProblems],
    ["/api/market/quotes?symbols=CCJ,LEU,OKLO,URA", (d) => quoteProblems(d, ["CCJ", "LEU", "OKLO", "URA"])],
  ]) {
    const name = path.split("?")[0];
    try {
      const res = await get(path);
      if (res.status !== 200) out.push(`${name} fails (error ${res.status})`);
      else out.push(...judge(JSON.parse(res.text)));
    } catch {
      out.push(`${name} does not respond`);
    }
  }
  return out;
}

// The home, Learn and terminal pages are drawn by JavaScript, so a 200 can
// still be a blank page. Open them in Chrome at both sizes.
async function checkInBrowser() {
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const out = [];
  try {
    for (const [size, viewport] of [["desktop", { width: 1366, height: 850 }], ["phone", { width: 390, height: 844 }]]) {
      const context = await browser.newContext({ viewport, serviceWorkers: "block" });
      await context.route(/\/api\/(subscribe|auth|billing)|\/_vercel\//, (route) => route.abort());
      for (const path of ["/", "/learn", "/terminal", "/uranium-stocks"]) {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        try {
          const res = await page.goto(SITE + path, { waitUntil: "load", timeout: 45_000 });
          await page.waitForTimeout(5000);
          const seen = await page.evaluate(() => ({
            length: document.body.innerText.length,
            wide: document.documentElement.scrollWidth > window.innerWidth + 2,
            email: Boolean(document.querySelector("input[type=email]")),
          }));
          if (!res.ok()) out.push(`${path} does not load on ${size}`);
          else if (seen.length < 800) out.push(`${path} is blank on ${size}`);
          else {
            if (seen.wide) out.push(`${path} is wider than the screen on ${size}`);
            if (!seen.email) out.push(`${path} has no sign-up form on ${size}`);
          }
          if (errors.length) out.push(`${path} has a script error on ${size}`);
          for (const message of errors) console.log(`  ${path} ${size}: ${message}`);
        } catch (error) {
          console.log(`  ${path} ${size}: ${error.message}`);
          out.push(`${path} does not open on ${size}`);
        } finally {
          await page.close();
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  return out;
}

async function github(path, options = {}) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${path}`, {
    ...options,
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`GitHub ${options.method || "GET"} ${path}: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

async function alarm(problems) {
  const pulls = await github("/pulls?state=open&per_page=100");
  const pull = pulls.find((p) => p.title === ALARM_TITLE && p.head.repo?.full_name === p.base.repo.full_name);
  if (!pull) throw new Error(`No open pull request titled "${ALARM_TITLE}"`);

  // Comments come oldest first; the last page holds the newest alarm.
  const { comments: count } = await github(`/pulls/${pull.number}`);
  const lastPage = Math.max(1, Math.ceil(count / 100));
  const comments = await github(`/issues/${pull.number}/comments?per_page=100&page=${lastPage}`);
  const last = comments.filter((c) => c.user?.login === "github-actions[bot]").map(parseMarker).filter(Boolean).at(-1);

  if (shouldAlarm(last, problems)) {
    const run = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;
    const body = `**The site check found a problem on ${SITE}**\n\n${problems.map((p) => `- ${p}`).join("\n")}\n\nSeen on three tries in a row. [Details](${run})\n${marker("broken", alarmKey(problems))}`;
    await github(`/issues/${pull.number}/comments`, { method: "POST", body: JSON.stringify({ body }) });
    console.log("Alarm raised.");
  } else if (!problems.length && last?.state === "broken") {
    // Mark the old alarm as over, so the same fault raises a new one next time.
    const body = `${last.body.replace(marker("broken", last.key), marker("fixed", last.key))}\n\n_Working again at ${new Date().toISOString()}._`;
    await github(`/issues/comments/${last.id}`, { method: "PATCH", body: JSON.stringify({ body }) });
    console.log("Earlier alarm marked as over.");
  }
}

async function main() {
  let problems = [];
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    problems = [...(await checkPages()), ...(await checkInBrowser())];
    console.log(`Try ${attempt}: ${problems.length ? problems.join("; ") : "all good"}`);
    if (!problems.length) break;
    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, Number(process.env.RETRY_MS || 90_000)));
  }
  if (process.env.ALARM) await alarm(problems);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main();
