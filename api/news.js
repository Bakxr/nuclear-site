import { ensureAllowedOrigin } from "./_lib/http.js";
import { getLiveNewsPayload } from "./_lib/newsFeed.js";
import { fetchUraniumPrice } from "./_lib/uranium.js";
import { fetchNrcFleetStatus } from "./_lib/nrcFleet.js";
import { sendOutagesPage } from "./_lib/searchPages/outages.js";
import { sendRestartsPage } from "./_lib/searchPages/restarts.js";

export default async function handler(req, res) {
  // /reactor-outages and /reactor-outages/<plant> (vercel.json rewrites). They
  // share this function because the Hobby plan caps a deployment at 12.
  if (req.query?.view === "outages") return sendOutagesPage(req, res, String(req.query.plant || ""));
  if (req.query?.view === "restarts") return sendRestartsPage(req, res);

  if (!ensureAllowedOrigin(req, res, ["GET", "OPTIONS"])) return;
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  // News is the primary payload. Uranium spot and the NRC fleet snapshot are
  // bundled in as side payloads so the public homepage can show live data
  // without consuming additional serverless function slots (Hobby cap = 12).
  const [newsResult, uraniumResult, fleetResult] = await Promise.allSettled([
    getLiveNewsPayload(),
    fetchUraniumPrice(),
    fetchNrcFleetStatus(),
  ]);

  if (newsResult.status === "rejected") {
    console.error("[news]", newsResult.reason?.message || newsResult.reason);
    return res.status(502).json({ error: "No live articles available." });
  }

  // Feed health is for the owner's email, not the public payload.
  const { feedHealth: _feedHealth, ...news } = newsResult.value;
  const payload = news;
  if (uraniumResult.status === "fulfilled" && uraniumResult.value) {
    payload.uranium = uraniumResult.value;
  }
  if (fleetResult.status === "fulfilled" && fleetResult.value) {
    payload.fleet = fleetResult.value;
  }

  // Shared CDN cache: one function run per region every 5 minutes at most,
  // and readers get the cached copy instantly while it refreshes.
  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=1800");
  return res.status(200).json(payload);
}
