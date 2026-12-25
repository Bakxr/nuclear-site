// ─── PLANT STATUS COLORS ─────────────────────────────────────────────────────
// Single source of truth — used by Globe, PlantModal, CountryModal, SearchOverlay, App
export const STATUS_COLORS = {
  Operating:    "#4ade80",
  Construction: "#fbbf24",
  Idle:         "#94a3b8",
  Shutdown:     "#ef4444",
};

// Status as text on themed backgrounds: deeper on light, bright on dark
// (tokens in index.css). STATUS_COLORS stays for dots and the globe.
export const STATUS_TEXT_COLORS = {
  Operating:    "var(--np-c-green)",
  Construction: "var(--np-c-amber)",
  Idle:         "var(--np-c-slate)",
  Shutdown:     "var(--np-c-red)",
};

// Three.js marker colors (numeric 0xRRGGBB format)
export const STATUS_COLORS_HEX = {
  Operating:    0x4ade80,
  Construction: 0xfbbf24,
  Idle:         0x94a3b8,
  Shutdown:     0xef4444,
};

// Tracked equities. Prices are fetched live (Finnhub); daily history via the
// server. `featured` names appear on the editorial homepage; the terminal
// tracks the full list. `group` drives the terminal board filter. `sec: false`
// marks ETFs and foreign OTC lines that don't file 10-Q/8-K/Form 4 with the SEC.
export const STOCK_GROUPS = ["Uranium", "Fuel cycle", "Reactors & SMR", "Utilities", "Services", "Funds"];

export const STOCKS_BASE = [
  // ── Featured (homepage) ──
  { ticker: "CCJ", name: "Cameco Corporation", sector: "Uranium Mining", group: "Uranium", featured: true, desc: "One of the world's largest uranium producers, with mines in Saskatchewan and a 40% share of the Inkai mine in Kazakhstan. Owns 49% of Westinghouse." },
  { ticker: "UEC", name: "Uranium Energy Corp", sector: "Uranium Mining", group: "Uranium", featured: true, desc: "US uranium producer with in-situ recovery mines in Wyoming and South Texas, plus development projects in Canada's Athabasca Basin." },
  { ticker: "NXE", name: "NexGen Energy Ltd", sector: "Uranium Mining", group: "Uranium", featured: true, desc: "Building the Rook I uranium mine in Saskatchewan's Athabasca Basin. Construction began in August 2026 after federal approval in March." },
  { ticker: "LEU", name: "Centrus Energy Corp", sector: "Fuel Services", group: "Fuel cycle", featured: true, desc: "Supplies enriched uranium fuel. Produces HALEU, the higher-enriched fuel many advanced reactors need, at its Piketon, Ohio plant under a US government contract." },
  { ticker: "DNN", name: "Denison Mines Corp", sector: "Uranium Mining", group: "Uranium", featured: true, desc: "Building Phoenix in Saskatchewan's Athabasca Basin, planned as Canada's first in-situ recovery uranium mine. First production is targeted for mid-2028." },
  { ticker: "SMR", name: "NuScale Power Corp", sector: "SMR Technology", group: "Reactors & SMR", featured: true, desc: "Its small modular reactor was the first to win NRC design approval, and the 77 MW version was approved in 2025. No plant is under construction yet." },
  { ticker: "OKLO", name: "Oklo Inc", sector: "Advanced Reactors", group: "Reactors & SMR", featured: true, desc: "Developing sodium-cooled fast reactors that can run on recycled nuclear fuel. Its first power plant, up to 75 MW, is being built at Idaho National Laboratory." },
  { ticker: "CEG", name: "Constellation Energy", sector: "Nuclear Utility", group: "Utilities", featured: true, desc: "Largest US nuclear owner, with stakes in 26 reactors, 21 of which it operates. Working to restart the former Three Mile Island Unit 1 in 2027." },
  { ticker: "VST", name: "Vistra Corp", sector: "Nuclear Utility", group: "Utilities", featured: true, desc: "Owns six reactors at four plants: Comanche Peak in Texas, Davis-Besse and Perry in Ohio, and Beaver Valley in Pennsylvania." },
  { ticker: "UUUU", name: "Energy Fuels Inc", sector: "Uranium/REE", group: "Uranium", featured: true, desc: "US uranium producer that also processes rare earths at its White Mesa mill in Utah. Bought Australian Strategic Materials in 2026." },
  { ticker: "NNE", name: "Nano Nuclear Energy", sector: "Micro Reactors", group: "Reactors & SMR", featured: true, desc: "Developing microreactors led by the 15 MW KRONOS. The NRC is reviewing a construction permit application for one at the University of Illinois." },
  { ticker: "GEV", name: "GE Vernova", sector: "Nuclear Services", group: "Reactors & SMR", featured: true, desc: "Energy equipment maker spun out of GE in 2024. Designs the BWRX-300 small modular reactor, with the first under construction in Ontario." },

  // ── Uranium ──
  { ticker: "NATKY", name: "Kazatomprom", sector: "Uranium Mining", group: "Uranium", sec: false, countries: ["Kazakhstan"], desc: "World's largest uranium producer, majority-owned by the Kazakh state. OTC ADR; primary listings in London and Astana." },
  { ticker: "PALAF", name: "Paladin Energy", sector: "Uranium Mining", group: "Uranium", sec: false, countries: ["Namibia", "Canada"], desc: "Australian miner operating the Langer Heinrich mine in Namibia, with the Patterson Lake South project in Canada. OTC; primary listing ASX." },
  { ticker: "URG", name: "Ur-Energy Inc", sector: "Uranium Mining", group: "Uranium", countries: ["USA"], desc: "US in-situ recovery uranium producer operating Lost Creek in Wyoming." },
  { ticker: "EU", name: "enCore Energy Corp", sector: "Uranium Mining", group: "Uranium", countries: ["USA"], desc: "US in-situ recovery uranium producer with operations in South Texas and development projects in the western US." },
  { ticker: "ISOU", name: "IsoEnergy Ltd", sector: "Uranium Mining", group: "Uranium", countries: ["Canada", "USA", "Australia"], desc: "Uranium developer with high-grade Athabasca Basin assets in Canada, past-producing mines in the US and, since buying Toro Energy in 2026, projects in Australia." },
  { ticker: "UROY", name: "Uranium Royalty Corp", sector: "Uranium Royalties", group: "Uranium", countries: ["Canada", "USA"], desc: "Holds royalty interests in uranium projects alongside a physical uranium inventory." },

  // ── Fuel cycle ──
  { ticker: "ASPI", name: "ASP Isotopes", sector: "Enrichment", group: "Fuel cycle", countries: ["USA", "South Africa"], desc: "Developing isotope enrichment technology, including HALEU for advanced reactors." },
  { ticker: "LTBR", name: "Lightbridge Corp", sector: "Nuclear Fuel", group: "Fuel cycle", countries: ["USA"], desc: "Developing metallic nuclear fuel designed for existing and advanced reactors." },

  // ── Reactors & SMR ──
  { ticker: "RYCEY", name: "Rolls-Royce Holdings", sector: "SMR Technology", group: "Reactors & SMR", sec: false, countries: ["UK"], desc: "Aerospace and defense group whose Rolls-Royce SMR business is developing a 470 MW small modular reactor. OTC ADR; primary listing London." },
  { ticker: "FRMI", name: "Fermi Inc", sector: "Power Development", group: "Reactors & SMR", countries: ["USA"], desc: "Developing a large Texas power campus for data centers, with an application at the NRC for four AP1000 reactors." },

  // ── Utilities ──
  { ticker: "TLN", name: "Talen Energy", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "Independent power producer that owns the Susquehanna nuclear plant in Pennsylvania, which supplies an adjacent data-center campus." },
  { ticker: "PCG", name: "PG&E Corp", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "California utility operating Diablo Canyon, the state's last operating nuclear plant." },
  { ticker: "SO", name: "Southern Company", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "Utility holding company whose Georgia Power unit operates Plant Vogtle, including the new Units 3 and 4." },
  { ticker: "DUK", name: "Duke Energy", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "Operates one of the largest regulated nuclear fleets in the US, concentrated in the Carolinas." },
  { ticker: "ETR", name: "Entergy Corp", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "Gulf South utility operating nuclear plants including Grand Gulf, River Bend, Waterford 3 and Arkansas Nuclear One." },
  { ticker: "D", name: "Dominion Energy", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "Virginia-based utility whose nuclear stations include North Anna and Surry. Agreed in May 2026 to merge with NextEra Energy; closing is expected in the second half of 2027." },
  { ticker: "PEG", name: "PSEG", sector: "Nuclear Utility", group: "Utilities", countries: ["USA"], desc: "New Jersey utility holding company whose nuclear fleet includes the Salem and Hope Creek stations." },

  // ── Services & supply chain ──
  { ticker: "BWXT", name: "BWX Technologies", sector: "Nuclear Components", group: "Services", countries: ["USA", "Canada"], desc: "Supplies naval nuclear reactors, nuclear components and fuel, and is developing microreactors." },
  { ticker: "CW", name: "Curtiss-Wright", sector: "Nuclear Components", group: "Services", countries: ["USA"], desc: "Supplies reactor coolant pumps, valves and components for commercial and naval nuclear programs." },
  { ticker: "MIR", name: "Mirion Technologies", sector: "Radiation Detection", group: "Services", countries: ["USA"], desc: "Radiation detection and measurement products for nuclear power, defense and medicine." },
  { ticker: "FLR", name: "Fluor Corp", sector: "Engineering", group: "Services", countries: ["USA"], desc: "Global engineering and construction firm that works on nuclear projects. Sold its last NuScale Power shares in April 2026." },

  // ── Physical uranium & ETFs ──
  { ticker: "SRUUF", name: "Sprott Physical Uranium Trust", sector: "Physical Uranium", group: "Funds", sec: false, countries: ["Canada"], desc: "Closed-end trust holding physical U3O8 and a major source of spot-market demand. OTC; primary listing TSX (U.U)." },
  { ticker: "YLLXF", name: "Yellow Cake plc", sector: "Physical Uranium", group: "Funds", sec: false, countries: ["UK", "Kazakhstan"], desc: "Holds physical U3O8, with a purchase agreement with Kazatomprom. OTC; primary listing London (YCA)." },
  { ticker: "URA", name: "Global X Uranium ETF", sector: "ETF", group: "Funds", sec: false, desc: "Largest uranium ETF, holding uranium miners and nuclear component companies." },
  { ticker: "URNM", name: "Sprott Uranium Miners ETF", sector: "ETF", group: "Funds", sec: false, desc: "Tracks uranium miners and physical uranium holders." },
  { ticker: "NLR", name: "VanEck Uranium & Nuclear ETF", sector: "ETF", group: "Funds", sec: false, desc: "Tracks uranium miners, nuclear utilities and nuclear component suppliers." },
  { ticker: "NUKZ", name: "Range Nuclear Renaissance ETF", sector: "ETF", group: "Funds", sec: false, desc: "Tracks the nuclear fuel cycle, reactor builders and nuclear utilities." },
];

// Homepage (editorial) set — the public quote endpoint caps batch size.
export const FEATURED_STOCKS = STOCKS_BASE.filter((stock) => stock.featured);

// Nuclear share by country: every country that generated nuclear power in 2025
// and still has a reactor able to run. Bangladesh joins once it has a full
// year of output. Update the rows and both dates together.
//   nuclear   share of the country's electricity in NUCLEAR_SHARE_YEAR
//   reactors  operable reactors, and their net capacity, on NUCLEAR_SHARE_CHECKED_AT
// Source: World Nuclear Association, "World Nuclear Power Reactors & Uranium
// Requirements" (22 December 2026). Japan is the exception: that table counts
// all 33 operable units, so this uses the 15 that have actually restarted.
export const NUCLEAR_SHARE_YEAR = 2025;
export const NUCLEAR_SHARE_CHECKED_AT = "2026-12-25";
export const NUCLEAR_SHARE = [
  { country: "France", nuclear: 68.2, flag: "🇫🇷", reactors: 57, capacity: "63.0 GW" },
  { country: "Slovakia", nuclear: 65.2, flag: "🇸🇰", reactors: 6, capacity: "2.7 GW" },
  { country: "Ukraine", nuclear: 54.8, flag: "🇺🇦", reactors: 15, capacity: "13.1 GW" },
  { country: "Czech Rep.", nuclear: 42.1, flag: "🇨🇿", reactors: 6, capacity: "4.0 GW" },
  { country: "Hungary", nuclear: 40.9, flag: "🇭🇺", reactors: 4, capacity: "1.9 GW" },
  { country: "Finland", nuclear: 39.5, flag: "🇫🇮", reactors: 5, capacity: "4.4 GW" },
  { country: "Belarus", nuclear: 38.8, flag: "🇧🇾", reactors: 2, capacity: "2.2 GW" },
  { country: "Slovenia", nuclear: 38.8, flag: "🇸🇮", reactors: 1, capacity: "0.7 GW" },
  { country: "Bulgaria", nuclear: 38.2, flag: "🇧🇬", reactors: 2, capacity: "2.0 GW" },
  { country: "Belgium", nuclear: 32.6, flag: "🇧🇪", reactors: 2, capacity: "2.1 GW" },
  { country: "S. Korea", nuclear: 29.4, flag: "🇰🇷", reactors: 26, capacity: "25.6 GW" },
  { country: "Armenia", nuclear: 29.3, flag: "🇦🇲", reactors: 1, capacity: "0.4 GW" },
  { country: "Sweden", nuclear: 27.4, flag: "🇸🇪", reactors: 6, capacity: "7.0 GW" },
  { country: "Switzerland", nuclear: 27.1, flag: "🇨🇭", reactors: 4, capacity: "3.0 GW" },
  { country: "Romania", nuclear: 21.2, flag: "🇷🇴", reactors: 2, capacity: "1.3 GW" },
  { country: "UAE", nuclear: 21.2, flag: "🇦🇪", reactors: 4, capacity: "5.3 GW" },
  { country: "Russia", nuclear: 18.3, flag: "🇷🇺", reactors: 34, capacity: "28.0 GW" },
  { country: "Spain", nuclear: 18.0, flag: "🇪🇸", reactors: 7, capacity: "7.1 GW" },
  { country: "USA", nuclear: 17.3, flag: "🇺🇸", reactors: 94, capacity: "97.0 GW" },
  { country: "Pakistan", nuclear: 13.9, flag: "🇵🇰", reactors: 6, capacity: "3.3 GW" },
  { country: "Canada", nuclear: 12.8, flag: "🇨🇦", reactors: 17, capacity: "12.7 GW" },
  { country: "UK", nuclear: 12.3, flag: "🇬🇧", reactors: 9, capacity: "5.9 GW" },
  { country: "Japan", nuclear: 9.2, flag: "🇯🇵", reactors: 15, capacity: "13.9 GW" },
  { country: "Argentina", nuclear: 7.0, flag: "🇦🇷", reactors: 3, capacity: "1.6 GW" },
  { country: "China", nuclear: 4.6, flag: "🇨🇳", reactors: 66, capacity: "66.3 GW" },
  { country: "South Africa", nuclear: 4.6, flag: "🇿🇦", reactors: 2, capacity: "1.9 GW" },
  { country: "Netherlands", nuclear: 3.0, flag: "🇳🇱", reactors: 1, capacity: "0.5 GW" },
  { country: "India", nuclear: 2.6, flag: "🇮🇳", reactors: 24, capacity: "7.9 GW" },
  { country: "Mexico", nuclear: 2.6, flag: "🇲🇽", reactors: 2, capacity: "1.6 GW" },
  { country: "Brazil", nuclear: 2.1, flag: "🇧🇷", reactors: 2, capacity: "1.9 GW" },
  { country: "Iran", nuclear: 1.4, flag: "🇮🇷", reactors: 1, capacity: "0.9 GW" },
];

// Reactor types
// Counts and shares: World Nuclear Association / IAEA PRIS, 437 operable
// reactors at the end of 2025. VVERs are pressurized water reactors, so they
// are inside the PWR figure as well as on their own card; the three operating
// SMRs are likewise counted under their underlying type.
export const REACTOR_TYPES = [
  { type: "PWR", full: "Pressurized Water Reactor", share: 71, desc: "Most common globally. Pressurized water cools the core and passes its heat to a separate steam loop. The count includes Russian VVERs.", color: "var(--np-c-blue)", reactorCount: 312, advantages: ["Proven 60+ year track record", "Radioactive water stays out of the turbine", "Extensive global operational experience"], countries: ["USA", "France", "China", "S. Korea", "Japan"], examples: ["Vogtle (USA)", "Gravelines (France)", "Shin-Kori (S. Korea)"] },
  { type: "BWR", full: "Boiling Water Reactor", share: 14, desc: "Water boils directly in the reactor core, producing steam that drives the turbine.", color: "var(--np-c-amber)", reactorCount: 60, advantages: ["Simpler single-loop design", "Lower operating pressure than PWR", "No steam generators needed"], countries: ["USA", "Japan", "Sweden", "Finland", "Switzerland"], examples: ["Browns Ferry (USA)", "Onagawa (Japan)", "Forsmark (Sweden)"] },
  { type: "PHWR", full: "Pressurized Heavy Water", share: 11, desc: "Uses heavy water as moderator. Includes CANDU reactors. Can run on natural uranium.", color: "var(--np-c-teal)", reactorCount: 47, advantages: ["Runs on natural uranium — no enrichment needed", "Online refueling capability", "Flexible fuel cycle (can use thorium)"], countries: ["Canada", "India", "Romania", "S. Korea", "Argentina"], examples: ["Bruce A & B (Canada)", "Rajasthan (India)", "Cernavoda (Romania)"] },
  { type: "VVER", full: "Russian Water-Water Reactor", share: 15, desc: "Russian-designed PWR. Widely exported to Eastern Europe, Asia, and the Middle East.", color: "var(--np-c-green)", reactorCount: 67, advantages: ["Horizontal steam generators hold a large water reserve", "Proven export model", "Enhanced passive safety (VVER-1200)"], countries: ["Russia", "Ukraine", "Czech Rep.", "Hungary", "India"], examples: ["Novovoronezh (Russia)", "Paks (Hungary)", "Kudankulam (India)"] },
  { type: "SMR", full: "Small Modular Reactor", share: 1, desc: "Factory-built, roughly 300 MW or less. The three in service are at two plants, one in China and one in Russia; the first in Canada and the US are being built.", color: "var(--np-c-violet)", reactorCount: 3, advantages: ["Designed for factory production", "Scalable — add modules as needed", "Many designs shut down and cool without operator action"], countries: ["China", "Russia"], examples: ["HTR-PM (China)", "Akademik Lomonosov (Russia, floating)", "Darlington SMR (Canada, under construction)"] },
  { type: "Other", full: "AGR, RBMK, FBR, HTGR", share: 4, desc: "Gas-cooled (UK), graphite-moderated RBMK (Russia), fast breeders and high-temperature gas reactors. Molten salt designs are still in development.", color: "var(--np-c-slate)", reactorCount: 18, advantages: ["Higher outlet temperatures for industrial heat (AGR, HTGR)", "Can breed more fuel than they consume (FBR)", "Fuel built to withstand very high temperatures (HTGR)"], countries: ["UK", "Russia", "China"], examples: ["Heysham (UK, AGR)", "BN-800 (Russia, FBR)", "HTR-PM (China, HTGR)"] },
];

// Learn section category colors
export const LEARN_COLORS = {
  Environment: "var(--np-c-green)",
  Technology: "var(--np-c-teal)",
  History: "var(--np-c-blue)",
  Economics: "var(--np-c-amber)",
};

// Educational facts for the Learn section
export const LEARN_FACTS = [
  {
    category: "Environment",
    headline: "As Low-Carbon as Wind",
    fact: "Counting construction, fuel and decommissioning, nuclear emits about 12 grams of CO\u2082 per kilowatt-hour. That is level with wind, about a quarter of solar, and roughly 68 times less than coal.",
    source: "IPCC Fifth Assessment Report, median values",
    sourceUrl: "https://www.ipcc.ch/report/ar5/wg3/",
    comparison: { label: "gCO\u2082/kWh lifecycle", items: [{ name: "Wind", value: 11 }, { name: "Nuclear", value: 12 }, { name: "Solar", value: 48 }, { name: "Gas", value: 490 }, { name: "Coal", value: 820 }] },
  },
  {
    category: "Environment",
    headline: "1.8 Million Lives Saved",
    fact: "By replacing fossil fuels between 1971 and 2009, nuclear power prevented an estimated 1.8 million air pollution deaths and 64 billion tonnes of CO\u2082-equivalent emissions.",
    source: "NASA — Kharecha & Hansen, 2013",
    sourceUrl: "https://pubs.acs.org/doi/10.1021/es3051197",
  },
  {
    category: "Environment",
    headline: "Remarkably Small Waste Footprint",
    fact: "All the spent fuel US power reactors have produced since the 1950s, about 90,000 metric tons, would fit on a single football field stacked less than 10 yards deep.",
    source: "US Department of Energy",
    sourceUrl: "https://www.energy.gov/ne/articles/5-fast-facts-about-spent-nuclear-fuel",
  },
  {
    category: "Technology",
    headline: "One Pellet, Enormous Power",
    fact: "A single uranium fuel pellet the size of a fingertip creates as much energy as 17,000 cubic feet of natural gas, one ton of coal, or 149 gallons of oil.",
    source: "US Nuclear Energy Institute",
    sourceUrl: "https://www.nei.org/fundamentals/nuclear-fuel",
  },
  {
    category: "Technology",
    headline: "No Enrichment Required",
    fact: "Canada's CANDU reactors run on natural uranium, using heavy water as a moderator, and can be refueled without shutting down. Most other power reactors need enriched fuel and have to stop to refuel.",
    source: "World Nuclear Association",
    sourceUrl: "https://world-nuclear.org/information-library/nuclear-power-reactors/overview/nuclear-power-reactors",
  },
  {
    category: "Technology",
    headline: "Factory-Built Reactors",
    fact: "Small modular reactors are designed to be built largely in factories and assembled on site. Ontario is building Canada's first commercial SMR, a BWRX-300, at its Darlington nuclear site.",
    source: "World Nuclear Association",
    sourceUrl: "https://world-nuclear.org/information-library/country-profiles/countries-a-f/canada-nuclear-power",
  },
  {
    category: "History",
    headline: "France Decarbonized in 12 Years",
    fact: "France connected 46 of its 57 operating reactors to the grid between 1978 and 1989, one of the fastest shifts away from fossil-fuel power any country has made.",
    source: "World Nuclear Association — France Profile",
    sourceUrl: "https://world-nuclear.org/information-library/country-profiles/countries-a-f/france",
  },
  {
    category: "History",
    headline: "The First Nuclear Power Plant",
    fact: "Obninsk, in the Soviet Union, became the first nuclear plant to supply a power grid in June 1954. The 5 MW reactor ran for almost 48 years and shut down in April 2002.",
    source: "World Nuclear Association — Reactor Database",
    sourceUrl: "https://world-nuclear.org/nuclear-reactor-database/details/APS-1-Obninsk",
  },
  {
    category: "History",
    headline: "Tiny Radiation Doses at TMI",
    fact: "The 1979 Three Mile Island accident is the most serious in US commercial nuclear history. The 2 million people nearby received an average dose of about 1 millirem above background; a chest X-ray is about 6.",
    source: "US NRC — TMI Fact Sheet",
    sourceUrl: "https://www.nrc.gov/reading-rm/doc-collections/fact-sheets/3mile-isle.html",
  },
  {
    category: "Economics",
    headline: "60–80 Year Lifespan",
    fact: "US reactors were first licensed for 40 years, and most have been renewed to 60. As of December 2026, regulators have cleared 25 reactors to run for up to 80.",
    source: "US NRC License Renewal",
    sourceUrl: "https://www.nrc.gov/licensing-applications/operating-reactor-licensing/reactor-license-renewal/status-subsequent-license-renewal-applications",
  },
  {
    category: "Economics",
    headline: "Highest Capacity Factor",
    fact: "US nuclear plants ran at 91% of their maximum output in 2025, the highest of any major power source. Wind averaged 34% and solar 24%.",
    source: "US EIA Monthly Energy Review",
    sourceUrl: "https://www.eia.gov/totalenergy/data/monthly/",
    comparison: { label: "US capacity factor %, 2025", items: [{ name: "Nuclear", value: 91.1 }, { name: "Gas", value: 58.7 }, { name: "Wind", value: 33.8 }, { name: "Solar", value: 23.6 }] },
  },
  {
    category: "Economics",
    headline: "Costly to Build, Cheap to Run",
    fact: "Power from a new US nuclear plant costs an estimated $175 to $255 per megawatt-hour, more than new wind, solar or gas. Plants already built run for just $26 to $36, which is why owners are extending and restarting them.",
    source: "Lazard LCOE+, July 2026",
    sourceUrl: "https://www.lazard.com/research-insights/levelized-cost-of-energyplus/",
  },
];

// Energy source colors for comparison charts
export const ENERGY_SOURCE_COLORS = {
  Nuclear: "var(--np-accent)",
  Wind:    "#7a9ea8",
  Solar:   "#c4935a",
  Hydro:   "#6b9e7a",
  Gas:     "#8b7355",
  Coal:    "#5c534a",
};

// Energy comparison data. A source that a study doesn't cover is left out of
// that metric's rows rather than filled from somewhere else.
export const ENERGY_COMPARISON = [
  {
    key: "co2",
    label: "CO\u2082 Emissions",
    unit: "gCO\u2082eq/kWh",
    description: "Lifecycle greenhouse gas emissions including construction, fuel, and decommissioning. Median values; solar is utility-scale.",
    source: "IPCC Fifth Assessment Report, 2014",
    sourceUrl: "https://www.ipcc.ch/report/ar5/wg3/",
    lowerIsBetter: true,
    data: [
      { name: "Nuclear", value: 12 },
      { name: "Wind",    value: 11 },
      { name: "Solar",   value: 48 },
      { name: "Hydro",   value: 24 },
      { name: "Gas",     value: 490 },
      { name: "Coal",    value: 820 },
    ],
    insight: "Nuclear is level with wind, and emits about 68\u00d7 less CO\u2082 than coal per kWh.",
  },
  {
    key: "capacity",
    label: "Capacity Factor",
    unit: "%",
    description: "How much US plants generated in 2025, as a share of running at full output all year.",
    source: "US EIA Monthly Energy Review, 2025 data",
    sourceUrl: "https://www.eia.gov/totalenergy/data/monthly/",
    lowerIsBetter: false,
    data: [
      { name: "Nuclear", value: 91.1 },
      { name: "Wind",    value: 33.8 },
      { name: "Solar",   value: 23.6 },
      { name: "Hydro",   value: 34.4 },
      { name: "Gas",     value: 58.7 },
      { name: "Coal",    value: 48.8 },
    ],
    insight: "A nuclear plant generates about 2.7\u00d7 as much per unit of capacity as wind, and 3.9\u00d7 as much as solar.",
  },
  {
    key: "land",
    label: "Land Use",
    unit: "m\u00b2 per MWh/yr",
    description: "Land needed over a plant's life for each megawatt-hour it generates in a year. Wind counts the whole farm, most of which can still be used for farming.",
    source: "Our World in Data / UNECE, 2021",
    sourceUrl: "https://ourworldindata.org/land-use-per-energy-source",
    lowerIsBetter: true,
    data: [
      { name: "Nuclear", value: 0.3 },
      { name: "Wind",    value: 99 },
      { name: "Solar",   value: 19 },
      { name: "Hydro",   value: 14 },
      { name: "Gas",     value: 1 },
      { name: "Coal",    value: 15 },
    ],
    insight: "Nuclear needs the least land of any source: about 50\u00d7 less than coal and 60\u00d7 less than ground-mounted solar.",
  },
  {
    key: "deaths",
    label: "Deaths per TWh",
    unit: "deaths/TWh",
    description: "Deaths from accidents and air pollution for each terawatt-hour of electricity. Nuclear includes Chernobyl and Fukushima.",
    source: "Our World in Data",
    sourceUrl: "https://ourworldindata.org/safest-sources-of-energy",
    lowerIsBetter: true,
    data: [
      { name: "Nuclear", value: 0.03 },
      { name: "Wind",    value: 0.04 },
      { name: "Solar",   value: 0.02 },
      { name: "Hydro",   value: 1.3 },
      { name: "Gas",     value: 2.8 },
      { name: "Coal",    value: 24.6 },
    ],
    insight: "Nuclear, wind and solar are the safest sources by far. Coal causes about 820\u00d7 more deaths than nuclear per unit of energy.",
  },
  {
    key: "lcoe",
    label: "New-Build Cost",
    unit: "$/MWh",
    description: "Average lifetime cost of electricity from a new US plant, without subsidies. Bars show the midpoint of Lazard's range.",
    source: "Lazard LCOE+, July 2026",
    sourceUrl: "https://www.lazard.com/research-insights/levelized-cost-of-energyplus/",
    lowerIsBetter: true,
    data: [
      { name: "Nuclear", value: 215 },
      { name: "Wind",    value: 68 },
      { name: "Solar",   value: 69 },
      { name: "Gas",     value: 90 },
      { name: "Coal",    value: 124.5 },
    ],
    insight: "New nuclear is the most expensive to build, at $175\u2013255 per MWh. Reactors already built run for $26\u201336, below any new plant.",
  },
];
