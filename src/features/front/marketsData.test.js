import { describe, expect, it } from "vitest";
import { quoteDay, recentCloses, sparkPoints, weekChange } from "./marketsData.js";

describe("recentCloses", () => {
  it("appends today's price and keeps the last 22 sessions", () => {
    const history = Array.from({ length: 30 }, (_, i) => ({ price: 10 + i }));
    const closes = recentCloses({ history, price: 50 });
    expect(closes).toHaveLength(22);
    expect(closes.at(-1)).toBe(50);
  });

  it("doesn't count a session twice when the quote and the close differ slightly", () => {
    const history = [{ price: 7, isoDate: "2026-12-23" }, { price: 7.41, isoDate: "2026-12-24" }];
    const asOf = Date.parse("2026-12-24T18:00:00Z");
    expect(recentCloses({ history, price: 7.42, asOf })).toEqual([7, 7.42]);
  });

  it("never invents a series", () => {
    expect(recentCloses({ history: [], price: 12 })).toEqual([]);
  });
});

describe("quoteDay", () => {
  const stock = { price: 10, asOf: Date.parse("2026-12-24T18:00:00Z") };

  it("only says today when the last trade was today in New York", () => {
    expect(quoteDay([stock], Date.parse("2026-12-24T23:00:00Z"))).toBe("today");
    expect(quoteDay([stock], Date.parse("2026-12-28T13:00:00Z"))).toBe("Thursday");
  });

  it("says nothing when the quotes carry no time", () => {
    expect(quoteDay([{ price: 10 }])).toBeNull();
    expect(quoteDay([])).toBeNull();
  });
});

describe("weekChange", () => {
  it("compares the latest price with the close five sessions earlier", () => {
    const history = [100, 101, 102, 103, 104].map((price) => ({ price }));
    expect(weekChange({ history, price: 110 })).toBeCloseTo(10);
  });

  it("is null without a full week of closes", () => {
    expect(weekChange({ history: [{ price: 1 }], price: 2 })).toBeNull();
  });
});

describe("sparkPoints", () => {
  it("scales to the series' own range", () => {
    expect(sparkPoints([1, 2, 3], 100, 28, 2)).toBe("0.0,26.0 50.0,14.0 100.0,2.0");
    expect(sparkPoints([5])).toBe("");
  });
});
