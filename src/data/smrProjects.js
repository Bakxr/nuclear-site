// The one SMR list: the home page section, /smr-tracker and the terminal all read it.
// `year` is when the project started or is officially due to start operating;
// null means there is no current official date (shown as "TBD").
// Check every row against its regulator or developer, then move this date.
export const SMR_REVIEWED_AT = "2026-12-24";

export const SMR_PROJECTS = [
  { name: "BWRX-300", company: "GE Vernova Hitachi", country: "Canada", capacity: 300, type: "BWR", status: "Construction", year: null, desc: "First of four planned units at Ontario Power Generation's Darlington site, under construction since 2025. OPG said in November 2026 that it will miss its October 2030 target; a new schedule is due by mid-2027." },
  { name: "Xe-100", company: "X-energy", country: "USA", capacity: 80, type: "HTGR", status: "Licensed", year: null, desc: "Pebble-bed high-temperature gas-cooled reactor. The NRC issued a construction permit in November 2026 for four units at Dow's Long Mott site in Texas. Dow has not yet decided to build; startup would be early next decade." },
  { name: "Natrium", company: "TerraPower", country: "USA", capacity: 345, type: "SFR", status: "Construction", year: 2030, desc: "Sodium-cooled fast reactor with molten salt energy storage in Kemmerer, Wyoming. NRC construction permit issued in March 2026; construction started in April 2026." },
  { name: "Kairos KP-FHR", company: "Kairos Power", country: "USA", capacity: 50, type: "FHR", status: "Construction", year: 2030, desc: "Fluoride salt-cooled high-temperature reactor. The 50 MW Hermes 2 plant in Oak Ridge, Tennessee broke ground in April 2026 and will supply the TVA grid under a deal with Google. The smaller Hermes test reactor is being built next door." },
  { name: "SMR-300", company: "Holtec", country: "USA", capacity: 300, type: "PWR", status: "Licensing", year: 2030, desc: "Pressurized water reactor that replaced Holtec's earlier SMR-160 design. The NRC is reviewing a phased construction permit application for two units at the Palisades site in Michigan." },
  { name: "Rolls-Royce SMR", company: "Rolls-Royce SMR", country: "UK", capacity: 470, type: "PWR", status: "Licensing", year: null, desc: "In the third and final step of the UK design assessment. Contract signed in April 2026 for three units at Wylfa, Wales, with a final investment decision expected in 2029." },
  { name: "NuScale VOYGR", company: "NuScale", country: "USA", capacity: 77, type: "PWR", status: "Licensed", year: null, desc: "First SMR design approved by the NRC, with the 77 MW version approved in May 2025. No plant is under construction, and Romania's Nuclearelectrica said in December 2026 that it is ending its NuScale project." },
  { name: "ARC-100", company: "ARC Clean Technology", country: "Canada", capacity: 100, type: "SFR", status: "Design", year: null, desc: "Sodium-cooled fast reactor proposed for Point Lepreau, New Brunswick. Completed the Canadian regulator's pre-licensing design review in July 2025." },
  { name: "ACP100 (Linglong One)", company: "CNNC", country: "China", capacity: 125, type: "PWR", status: "Construction", year: null, desc: "Pressurized water SMR at Changjiang, Hainan, under construction since July 2021. Hot testing was reported under way in October 2026, the last major test phase before fuel loading." },
  { name: "HTR-PM", company: "CNNC / Huaneng", country: "China", capacity: 200, type: "HTGR", status: "Operational", year: 2023, desc: "Pebble-bed demonstration plant at Shidaowan, Shandong: two reactors driving one turbine, in commercial operation since December 2023." },
  { name: "RITM-200", company: "Rosatom", country: "Russia", capacity: 55, type: "PWR", status: "Operational", year: 2020, desc: "Operating on Russia's newest nuclear icebreakers. No land-based unit is running yet: the first concrete for one in Uzbekistan was poured in 2026, and another is planned in Yakutia." },
  { name: "ACPR50S", company: "CGN", country: "China", capacity: 60, type: "PWR", status: "Design", year: null, desc: "Floating reactor concept for islands and remote coasts. No active construction project is known." },
  { name: "ThorCon MSR", company: "ThorCon", country: "Indonesia", capacity: 500, type: "MSR", status: "Design", year: 2031, desc: "Molten salt reactor proposed for Kelasa Island. Indonesia's regulator approved the site evaluation plan in July 2025; site and design approvals are still needed. The date is the company's own target." },
];

export const SMR_STAGE_NAMES = {
  Operational: "Operating",
  Construction: "Under construction",
  Licensed: "Approved, not yet being built",
  Licensing: "In licensing",
  Design: "Design stage",
};
export const SMR_STATUS_ORDER = ["Operational", "Construction", "Licensed", "Licensing", "Design"];

// Furthest along first, then by date, with undated projects last in each group.
export function compareSmrProjects(a, b) {
  return SMR_STATUS_ORDER.indexOf(a.status) - SMR_STATUS_ORDER.indexOf(b.status)
    || (a.year ?? Infinity) - (b.year ?? Infinity) || a.name.localeCompare(b.name);
}

export const SMR_STATUS_COLORS = {
  Operational: "#4ade80",
  Construction: "#fbbf24",
  Licensed: "#60a5fa",
  Licensing: "#a78bfa",
  Design: "#94a3b8",
};
