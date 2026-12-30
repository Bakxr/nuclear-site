// Shared page shell for the search pages. The static one (/smr-tracker) is
// written at build time by scripts/build-seo-pages.mjs; the live ones
// (/reactor-outages, /uranium-stocks) are rendered per request by the API.

export const SITE = "https://thenuclearpulse.com";

export const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const NAV = [
  ["uranium-stocks", "Uranium stocks"],
  ["smr-tracker", "SMR tracker"],
  ["reactor-outages", "Reactor outages"],
  ["nuclear-plant-restarts", "Plant restarts"],
];

// Only promise what the Sunday email carries (buildWeeklyEmail): the main
// stories, the uranium price, the three biggest stock moves and insider buying.
export const DEFAULT_OFFER = {
  title: "The week in nuclear, every Sunday",
  text: "A free five-minute email: top stories, the uranium price and the biggest stock moves.",
};

/** One sign-up form. `surface` names it in the sign-up records. */
export function signupForm(surface, id) {
  return `<form class="signup" data-signup="${esc(surface)}" novalidate>
        <div class="signup-row">
          <input id="${id}" type="email" name="email" placeholder="Your email" aria-label="Email address" aria-describedby="${id}-msg" autocomplete="email" autocapitalize="none" enterkeyhint="go" required />
          <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" />
          <button class="btn primary" type="submit">Sign up</button>
        </div>
        <p class="signup-msg" id="${id}-msg" role="status" aria-live="polite"></p>
      </form>`;
}

/**
 * `offer` is the newsletter pitch for this page. `share` is the version stamp
 * and description of its preview image, drawn by api/_lib/shareCards.js; without
 * it the site-wide image is used.
 */
export function layout({ slug, path = slug, crumb, parent, title, description, h1, body, faq = [], jsonLd = [], noindex = false, offer = DEFAULT_OFFER, share = null }) {
  const url = `${SITE}/${path}`;
  const image = share ? `${SITE}/share/${path}?v=${encodeURIComponent(share.version)}` : `${SITE}/og.png?v=2`;
  const imageAlt = share?.alt || "Nuclear Pulse: reactors, uranium, nuclear stocks and policy.";
  // The site name is its own tag, so it isn't repeated in the shared headline.
  const shareTitle = title.replace(/ \| Nuclear Pulse$/, "");
  const surface = `seo-${slug}`;
  const crumbName = crumb || title.split(" | ")[0];
  const crumbs = [["Nuclear Pulse", ""], ...(parent ? [parent] : []), [crumbName, path]];
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, to], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}/${to}` })),
    },
    ...(faq.length ? [{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    }] : []),
    ...jsonLd,
  ].map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`}
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Nuclear Pulse" />
<meta property="og:title" content="${esc(shareTitle)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${image}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${esc(imageAlt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:site" content="@thenuclearpulse" />
<meta name="twitter:image" content="${image}" />
<meta name="twitter:image:alt" content="${esc(imageAlt)}" />
<meta name="theme-color" content="#f5f2ea" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#121110" media="(prefers-color-scheme: dark)" />
<link rel="icon" type="image/png" href="/pwa-192.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Public+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400;500&display=swap" />
<link rel="stylesheet" href="/seo/seo.css" />
${ld}
</head>
<body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/">Nuclear <em>Pulse</em></a>
    <nav aria-label="Guides">
      ${NAV.map(([s, label]) => `<a href="/${s}"${s === slug ? ' aria-current="page"' : ""}>${label}</a>`).join("\n      ")}
      <a href="/terminal">Terminal</a>
    </nav>
  </header>
  <main>
    <div class="intro">
      <div class="crumbs"><a href="/">Nuclear Pulse</a> / ${parent ? `<a href="/${parent[1]}">${esc(parent[0])}</a> / ` : ""}${esc(crumbName)}</div>
      <h1>${h1}</h1>
      ${body.intro}
    </div>
    ${offer ? `<section class="offer" data-signup-block aria-labelledby="offer-title">
      <div class="offer-copy">
        <h2 id="offer-title">${esc(offer.title)}</h2>
        <p>${esc(offer.text)}</p>
      </div>
      ${signupForm(`${surface}-top`, "signup-top")}
    </section>` : ""}
    ${body.main}
    ${offer ? `<section class="cta" aria-labelledby="cta-title">
      <h2 id="cta-title">One email on Sunday, and you're caught up</h2>
      <p>The main nuclear stories, the uranium price, the biggest stock moves and what insiders bought. Free, and you can unsubscribe with one click.</p>
      ${signupForm(surface, "signup-end")}
      <p class="cta-pro">Need it every day? The <a href="/terminal">Nuclear Pulse terminal</a> tracks insider trades, reactor status and prediction-market odds. Free for 7 days.</p>
    </section>` : ""}
    ${faq.length ? `<section class="group" aria-labelledby="faq"><h2 id="faq">Questions</h2><div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div></section>` : ""}
  </main>
  <footer>
    <span>© ${new Date().getFullYear()} Nuclear Pulse · For informational purposes only, not investment advice</span>
    <a href="/legal/terms.html">Terms</a><a href="/legal/privacy.html">Privacy</a>
    <a href="mailto:support@thenuclearpulse.com">support@thenuclearpulse.com</a>
  </footer>
</div>
<script src="/attribution.js"></script>
<script src="/seo/live.js" defer></script>
<!-- Same Vercel Web Analytics script the app loads through @vercel/analytics. -->
<script src="/_vercel/insights/script.js" defer></script>
</body>
</html>
`;
}

export function formatDate(iso, options = { month: "long", day: "numeric", year: "numeric" }) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

export function joinNames(names) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function sendPage(req, res, { html, status = 200, maxAge = 900 }) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Method not allowed");
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (status === 503) res.setHeader("Retry-After", "600");
  res.setHeader("Cache-Control", status === 503 ? "no-store" : `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=86400`);
  return res.status(status).send(html);
}
