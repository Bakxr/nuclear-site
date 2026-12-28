const PLANS = ["month", "year"];
const PATHS = { terminal: "/terminal", learn: "/learn" };

export function getAppViewFromLocation(locationLike = globalThis.location) {
  if (!locationLike) return "home";
  const pathname = (locationLike.pathname || "/").replace(/\/+$/, "");
  const search = typeof locationLike.search === "string" ? locationLike.search : "";
  const params = new URLSearchParams(search);

  if (pathname === "/terminal") return "terminal";
  if (pathname === "/learn") return "learn";
  if (params.get("view") === "terminal") return "terminal";
  return "home";
}

// `plan` ("month" | "year") carries the plan a reader picked on the home page
// to the sign-up page, so they are never shown a different price.
export function buildAppPath(view, { plan = "" } = {}) {
  const path = PATHS[view] || "/";
  return view === "terminal" && PLANS.includes(plan) ? `${path}?plan=${plan}` : path;
}
