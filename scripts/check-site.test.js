// @vitest-environment node
import { describe, expect, it } from "vitest";
import { alarmKey, newsProblems, parseMarker, quoteProblems, shouldAlarm } from "./check-site.mjs";

const now = Date.parse("2026-12-29T12:00:00Z");
const news = (over = {}) => ({
  articles: Array.from({ length: 12 }, () => ({ pubDate: "2026-12-28T17:00:00Z" })),
  uranium: { pricePerLb: 89.75, asOf: "2026-12-24T00:00:00Z" },
  fleet: { total: 94, reportDate: "12/28/2026" },
  ...over,
});

describe("site check", () => {
  it("accepts a normal holiday week", () => {
    expect(newsProblems(news(), now)).toEqual([]);
    expect(quoteProblems({ quotes: { CCJ: { price: 67, asOf: Date.parse("2026-12-24T21:00:00Z") } } }, ["CCJ"], now)).toEqual([]);
  });

  it("reports missing and stale data", () => {
    expect(newsProblems({}, now)).toHaveLength(3);
    expect(newsProblems(news({ fleet: { total: 94, reportDate: "12/20/2026" } }), now)).toEqual(["The reactor outage report is more than 7 days old"]);
    expect(newsProblems(news({ uranium: { pricePerLb: 89.75 } }), now)).toEqual(["The uranium price is more than 8 days old"]);
    expect(quoteProblems({ quotes: {} }, ["CCJ"], now)).toEqual(["Stock prices are missing for CCJ"]);
  });

  it("raises an alarm once per fault, and again after it was fixed or 3 days pass", () => {
    const comment = (state, at) => parseMarker({ id: 1, created_at: at, body: `x\n<!-- site-check:${state}:${alarmKey(["a"])} -->` });
    expect(shouldAlarm(null, [], now)).toBe(false);
    expect(shouldAlarm(null, ["a"], now)).toBe(true);
    expect(shouldAlarm(comment("broken", "2026-12-29T06:00:00Z"), ["a"], now)).toBe(false);
    expect(shouldAlarm(comment("broken", "2026-12-29T06:00:00Z"), ["a", "b"], now)).toBe(true);
    expect(shouldAlarm(comment("broken", "2026-12-25T06:00:00Z"), ["a"], now)).toBe(true);
    expect(shouldAlarm(comment("fixed", "2026-12-29T06:00:00Z"), ["a"], now)).toBe(true);
  });
});
