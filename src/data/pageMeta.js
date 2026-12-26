// Titles and descriptions for the app's own pages. Used in two places:
// scripts/build-route-pages.mjs bakes them into each page's HTML for search
// engines and link previews, and useDocumentMeta keeps them right when a
// reader moves between pages without a reload.
export const SITE_URL = "https://thenuclearpulse.com";

export const PAGE_META = {
  home: {
    path: "/",
    title: "Nuclear Pulse | Nuclear Energy Data, Markets, and Industry News",
    description: "Nuclear Pulse is an interactive nuclear information hub covering reactor data, market activity, SMR development, and curated industry news.",
  },
  learn: {
    path: "/learn",
    title: "How Nuclear Reactors Work: Types, 3D Models, History | Nuclear Pulse",
    description: "The main reactor designs explained with cutaway 3D models, how much electricity each country gets from nuclear power, and a timeline of nuclear history.",
    // Drawn by api/_lib/shareCards.js. Raise v when the drawing or its figures change.
    shareImage: { path: "/share/learn?v=1", alt: "How the world's nuclear reactors work: the main designs and how many of each are operating." },
  },
  terminal: {
    path: "/terminal",
    title: "Nuclear Market Terminal: Stocks, Filings, Reactor Data | Nuclear Pulse",
    description: "Follow nuclear stocks, insider trades from SEC filings, daily status for every US reactor and prediction-market odds in one screen. Free for 7 days.",
  },
};
