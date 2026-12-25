// Shared page shell for the search pages. The static one (/smr-tracker) is
// written at build time by scripts/build-seo-pages.mjs; the live ones
// (/reactor-outages, /uranium-stocks) are rendered per request by the API.

export const SITE = "https://thenuclearpulse.com";

export const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const NAV = [
  ["uranium-stocks", "Uranium stocks"],
  ["smr-tracker", "SMR tracker"],
  ["reactor-outages", "Reactor outages"],
];

export function layout({ slug, path = slug, crumb, parent, title, description, h1, body, faq = [], jsonLd = [], noindex = false }) {
  const url = `${SITE}/${path}`;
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
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${SITE}/og.png?v=2" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${SITE}/og.png?v=2" />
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
    ${body.main}
    <section class="cta" aria-label="Nuclear Pulse Pro">
      <h2>Follow it every day</h2>
      <p>The Nuclear Pulse terminal adds insider buying from SEC Form 4 filings, daily NRC status for every US reactor, and prediction-market odds on enrichment and policy. Try it free for 7 days.</p>
      <div class="cta-row">
        <a class="btn primary" href="/terminal">Start 7-day free trial</a>
      </div>
      <form class="signup" data-signup="seo-${slug}" novalidate>
        <label for="signup-email">Or get the free weekly briefing: uranium, reactors and nuclear stocks in five minutes, every Sunday.</label>
        <div class="signup-row">
          <input id="signup-email" type="email" name="email" placeholder="you@example.com" autocomplete="email" required />
          <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" />
          <button class="btn ghost" type="submit">Subscribe free</button>
        </div>
        <p class="signup-msg" role="status" aria-live="polite"></p>
      </form>
    </section>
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
