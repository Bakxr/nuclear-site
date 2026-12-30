// @vitest-environment node
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockReq, createMockRes } from "../../tests/serverTestUtils.js";

const fetchNrcFleetHistory = vi.fn();
vi.mock("./nrcFleet.js", async (original) => ({ ...(await original()), fetchNrcFleetHistory: () => fetchNrcFleetHistory(), fetchNrcFleetStatus: async () => null }));
const fetchPriceHistories = vi.fn();
vi.mock("./priceHistory.js", async (original) => ({ ...(await original()), fetchPriceHistories: (t) => fetchPriceHistories(t) }));
vi.mock("./market.js", () => ({ fetchBatchQuotes: async () => ({}) }));
vi.mock("./uranium.js", () => ({ fetchUraniumPrice: async () => null }));
const { default: handler } = await import("../social/card.js");

const days = (n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 6, 1) + i * 86400000).toISOString().slice(0, 10));
const history = { dates: days(60), units: { "Salem 1": Array(60).fill(0), "Salem 2": days(60).map((_, i) => (i === 5 ? null : 100)) } };
const prices = (tickers) => Object.fromEntries(tickers.map((t, k) => [t, { points: days(126).map((date, i) => ({ date, close: 100 + i * (k % 2 ? 1 : -0.5) })) }]));

const get = async (page, plant) => {
  const res = createMockRes();
  await handler(createMockReq({ method: "GET", query: { view: "share", page, ...(plant ? { plant } : {}) } }), res);
  return res;
};

describe("/share preview images", () => {
  beforeEach(() => {
    fetchNrcFleetHistory.mockReset().mockResolvedValue(history);
    fetchPriceHistories.mockReset().mockImplementation(async (t) => prices(t));
  });

  it.each([["reactor-outages"], ["reactor-outages", "salem"], ["uranium-stocks"], ["smr-tracker"], ["nuclear-plant-restarts"], ["learn"]])("draws %s %s at 1200×630", async (page, plant) => {
    const res = await get(page, plant);
    expect(res.statusCode).toBe(200);
    expect(res.headers["Content-Type"]).toBe("image/png");
    expect([res.body.readUInt32BE(16), res.body.readUInt32BE(20)]).toEqual([1200, 630]);
  }, 20000);

  it("uses the site image for unknown pages and missing data, without caching that", async () => {
    fetchPriceHistories.mockRejectedValue(new Error("down"));
    const misses = [await get("nope"), await get("reactor-outages", "nope"), await get("learn", "salem"), await get("uranium-stocks")];
    fetchNrcFleetHistory.mockResolvedValue(null);
    misses.push(await get("reactor-outages"));
    for (const res of misses) {
      expect(res.statusCode).toBe(302);
      expect(res.headers).toMatchObject({ Location: "/og.png?v=2", "Cache-Control": "no-store" });
    }
  });

  it("has an address for every image the pages ask for", () => {
    const sources = JSON.parse(readFileSync("vercel.json", "utf8")).rewrites.map((r) => r.source);
    expect(sources).toEqual(expect.arrayContaining(["/share/:page", "/share/:page/:plant"]));
  });
});
