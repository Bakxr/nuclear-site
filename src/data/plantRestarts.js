// Closed US plants on their way back, for /nuclear-plant-restarts.
// `slug` links a plant to its page in usPlants.js; `unit` is its name in the
// NRC daily report, which decides whether it is running (never this file).
// Check every row against its owner or the NRC, then move this date.
export const RESTARTS_REVIEWED_AT = "2026-12-30";

export const PLANT_RESTARTS = [
  {
    id: "palisades", name: "Palisades", near: "Covert, Michigan", owner: "Holtec", mw: 805, unit: "Palisades", slug: "palisades",
    closed: "May 2022", target: "No date given", stage: "Fuel loaded, final tests",
    buyer: "Wolverine Power Cooperative, up to two-thirds of the power",
    loan: "$1.52 billion federal loan guarantee",
    summary: "All 204 fuel assemblies are in the reactor and its lid is back on, as of November 30, 2026. Holtec had aimed to restart before the end of 2026, but its latest update gave no date.",
    done: ["The NRC moved the plant back to operating status in August 2025", "Fuel loading finished in November 2026, after a tilted fuel assembly stopped work in August"],
    left: ["Finish reassembly, then test the control and safety systems", "Bring the reactor up to normal temperature and pressure", "Start the nuclear reaction, connect to the grid and raise power in steps"],
    sources: [["NucNet", "https://www.nucnet.org/news/holtec-completes-fuel-loading-as-work-gathers-pace-on-palisades-restart-12-2-2026"], ["ExchangeMonitor", "https://www.exchangemonitor.com/holtecs-palisades-plant-revival-nearly-complete/"]],
  },
  {
    id: "crane", name: "Crane (Three Mile Island Unit 1)", short: "Crane", near: "Middletown, Pennsylvania", owner: "Constellation", ticker: "CEG", mw: 835,
    closed: "September 2019", target: "Second half of 2027", stage: "Repairs and system tests",
    buyer: "Microsoft, under a 20-year deal",
    loan: "$1 billion federal loan",
    summary: "This is the undamaged reactor at Three Mile Island. The 1979 accident was in Unit 2, which has never run since. Constellation says the work is ahead of its original 2028 schedule.",
    done: ["The NRC finished its environmental review in September 2026 and found no significant impact", "The first new fuel is on site", "System tests began in December 2026"],
    left: ["NRC decisions on one exemption and three license changes, still pending when we last found them reported", "Load the fuel, test the plant and connect to the grid"],
    sources: [["World Nuclear News", "https://www.world-nuclear-news.org/articles/nrc-completes-environmental-review-of-crane-restart"], ["Constellation's third-quarter call", "https://finance.yahoo.com/energy/articles/constellation-energy-corporation-q3-2026-214847413.html"], ["WGAL", "https://www.wgal.com/article/pa-former-three-mile-island-steam-crane-clean-energy-center/74639941"]],
  },
  {
    id: "duane-arnold", name: "Duane Arnold", near: "Palo, Iowa", owner: "NextEra Energy", mw: 615,
    closed: "August 2020", target: "Late 2028 or 2029", stage: "Under NRC review",
    buyer: "Google, under a 25-year deal",
    loan: "Federal loan of up to $1.9 billion",
    summary: "A windstorm wrecked the cooling towers in August 2020, two months before the plant was due to close for good.",
    done: ["A federal loan closed in September 2026", "The NRC finished its environmental review in December 2026 and found no significant impact. That does not approve the restart"],
    left: ["The NRC's separate safety review and license decisions", "A changed water-discharge permit", "Repairs, fuel loading and testing"],
    sources: [["KCRG", "https://www.kyoutv.com/2026/12/30/report-says-restarting-iowas-nuclear-plant-will-be-environmentally-insignificant/"], ["Nuclear Newswire", "https://www.ans.org/news/2026-12-15/article-8666/nrc-revisits-north-anna-esp-issues-final-eafonsi-for-duane-arnold/"], ["US Department of Energy", "https://www.energy.gov/articles/energy-department-closes-19-billion-loan-restart-duane-arnold-nuclear-plant"]],
  },
];

// Closed plants people ask about that have no restart under way.
export const NOT_RESTARTING = [
  { name: "Indian Point, New York", text: "Closed in 2020 and 2021. Energy Secretary Chris Wright has backed reopening it, but owner Holtec says it is not working on a restart and Governor Kathy Hochul opposes one.", source: ["Inside Climate News", "https://insideclimatenews.org/news/25092026/new-york-indian-point-nuclear-future/"] },
  { name: "Kewaunee, Wisconsin", text: "Closed in 2013. The plan there is for new reactors: the local utility group says restarting the old one would not be practical.", source: ["Utility Dive", "https://www.yahoo.com/news/wisconsin-retired-nuclear-plant-gets-094408596.html"] },
];
