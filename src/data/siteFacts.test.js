import { describe, expect, it } from "vitest";
import { ENERGY_COMPARISON, NUCLEAR_SHARE, REACTOR_TYPES } from "./constants.js";
import { COUNTRY_PROFILES } from "./countryProfiles.js";
import { NUCLEAR_PLANTS } from "./plants.js";
import { TIMELINE_EVENTS } from "./timeline.js";
import { getCountryProfile } from "../utils/countries.js";

describe("site facts", () => {
  it("lists each country once with a plausible share", () => {
    expect(new Set(NUCLEAR_SHARE.map((c) => c.country)).size).toBe(NUCLEAR_SHARE.length);
    for (const c of NUCLEAR_SHARE) {
      expect(c.nuclear, c.country).toBeGreaterThan(0);
      expect(c.nuclear, c.country).toBeLessThan(100);
      expect(c.reactors, c.country).toBeGreaterThan(0);
    }
  });

  it("builds every country profile from the share table", () => {
    for (const name of Object.keys(COUNTRY_PROFILES)) {
      expect(getCountryProfile(name)?.keyFacts, name).toBeTruthy();
    }
  });

  it("keeps reactor type shares in line with the counts", () => {
    // VVERs and SMRs are also counted inside other types, so use the fleet total.
    for (const t of REACTOR_TYPES) {
      expect(Math.round((t.reactorCount / 437) * 100), t.type).toBe(t.share);
    }
  });

  it("has unique timeline titles, used as list keys", () => {
    expect(new Set(TIMELINE_EVENTS.map((e) => e.title)).size).toBe(TIMELINE_EVENTS.length);
  });

  it("puts every plant at a valid location", () => {
    for (const p of NUCLEAR_PLANTS) {
      expect(Math.abs(p.lat), p.name).toBeLessThanOrEqual(90);
      expect(Math.abs(p.lng), p.name).toBeLessThanOrEqual(180);
    }
  });

  it("sources every energy comparison", () => {
    for (const metric of ENERGY_COMPARISON) {
      expect(metric.sourceUrl, metric.key).toMatch(/^https:/);
      expect(metric.data.every((row) => Number.isFinite(row.value)), metric.key).toBe(true);
    }
  });
});
