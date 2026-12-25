// US power plants as the NRC names them in its daily Power Reactor Status
// Report. `nrc` is the unit name without its number ("Vogtle 3" -> "Vogtle").
// `plant` is the name in plants.js (capacity and reactor type come from there).
// `ticker` is only set when the operator's parent is in STOCKS_BASE.
// Imported by serverless code: keep it free of anything client-only.
const row = (nrc, name, near, state, operator, extra = {}) => ({ nrc, name, near, state, operator, plant: name, ...extra });

export const US_PLANTS = [
  row("Arkansas Nuclear", "Arkansas Nuclear One", "Russellville", "Arkansas", "Entergy", { ticker: "ETR" }),
  row("Beaver Valley", "Beaver Valley", "Shippingport", "Pennsylvania", "Vistra", { ticker: "VST" }),
  row("Braidwood", "Braidwood", "Braceville", "Illinois", "Constellation", { ticker: "CEG" }),
  row("Browns Ferry", "Browns Ferry", "Athens", "Alabama", "Tennessee Valley Authority"),
  row("Brunswick", "Brunswick", "Southport", "North Carolina", "Duke Energy", { ticker: "DUK" }),
  row("Byron", "Byron", "Byron", "Illinois", "Constellation", { ticker: "CEG" }),
  row("Callaway", "Callaway", "Fulton", "Missouri", "Ameren Missouri"),
  row("Calvert Cliffs", "Calvert Cliffs", "Lusby", "Maryland", "Constellation", { ticker: "CEG" }),
  row("Catawba", "Catawba", "York", "South Carolina", "Duke Energy", { ticker: "DUK" }),
  row("Clinton", "Clinton", "Clinton", "Illinois", "Constellation", { ticker: "CEG" }),
  row("Columbia Generating Station", "Columbia", "Richland", "Washington", "Energy Northwest"),
  row("Comanche Peak", "Comanche Peak", "Glen Rose", "Texas", "Vistra", { ticker: "VST" }),
  row("Cooper", "Cooper", "Brownville", "Nebraska", "Nebraska Public Power District"),
  row("D.C. Cook", "D.C. Cook", "Bridgman", "Michigan", "Indiana Michigan Power"),
  row("Davis-Besse", "Davis-Besse", "Oak Harbor", "Ohio", "Vistra", { ticker: "VST" }),
  row("Diablo Canyon", "Diablo Canyon", "Avila Beach", "California", "Pacific Gas and Electric", { ticker: "PCG" }),
  row("Dresden", "Dresden", "Morris", "Illinois", "Constellation", { ticker: "CEG" }),
  row("Farley", "Farley", "Dothan", "Alabama", "Southern Nuclear", { ticker: "SO" }),
  row("Fermi", "Fermi", "Monroe", "Michigan", "DTE Energy"),
  row("FitzPatrick", "FitzPatrick", "Oswego", "New York", "Constellation", { ticker: "CEG" }),
  row("Ginna", "Ginna", "Ontario", "New York", "Constellation", { ticker: "CEG" }),
  row("Grand Gulf", "Grand Gulf", "Port Gibson", "Mississippi", "Entergy", { ticker: "ETR" }),
  row("Harris", "Shearon Harris", "New Hill", "North Carolina", "Duke Energy", { ticker: "DUK" }),
  row("Hatch", "Hatch", "Baxley", "Georgia", "Southern Nuclear", { ticker: "SO" }),
  row("Hope Creek", "Hope Creek", "Salem", "New Jersey", "PSEG Nuclear", { ticker: "PEG" }),
  row("LaSalle", "LaSalle", "Marseilles", "Illinois", "Constellation", { ticker: "CEG" }),
  row("Limerick", "Limerick", "Pottstown", "Pennsylvania", "Constellation", { ticker: "CEG" }),
  row("McGuire", "McGuire", "Huntersville", "North Carolina", "Duke Energy", { ticker: "DUK" }),
  row("Millstone", "Millstone", "Waterford", "Connecticut", "Dominion Energy", { ticker: "D" }),
  row("Monticello", "Monticello", "Monticello", "Minnesota", "Xcel Energy"),
  row("Nine Mile Point", "Nine Mile Point", "Oswego", "New York", "Constellation", { ticker: "CEG" }),
  row("North Anna", "North Anna", "Mineral", "Virginia", "Dominion Energy", { ticker: "D" }),
  row("Oconee", "Oconee", "Seneca", "South Carolina", "Duke Energy", { ticker: "DUK" }),
  // Counted apart from outages until the NRC first reports it above 0%.
  row("Palisades", "Palisades", "Covert", "Michigan", "Holtec", {
    awaitingRestart: true,
    note: "Palisades was shut down in 2022 and Holtec is working to restart it. The NRC lists it at 0%, but it is not counted as an outage here.",
  }),
  row("Palo Verde", "Palo Verde", "Tonopah", "Arizona", "Arizona Public Service"),
  row("Peach Bottom", "Peach Bottom", "Delta", "Pennsylvania", "Constellation", { ticker: "CEG" }),
  row("Perry", "Perry", "Perry", "Ohio", "Vistra", { ticker: "VST" }),
  row("Point Beach", "Point Beach", "Two Rivers", "Wisconsin", "NextEra Energy"),
  row("Prairie Island", "Prairie Island", "Red Wing", "Minnesota", "Xcel Energy"),
  row("Quad Cities", "Quad Cities", "Cordova", "Illinois", "Constellation", { ticker: "CEG" }),
  row("River Bend Station", "River Bend", "St. Francisville", "Louisiana", "Entergy", { ticker: "ETR" }),
  row("Robinson", "Robinson", "Hartsville", "South Carolina", "Duke Energy", { ticker: "DUK" }),
  row("Saint Lucie", "St. Lucie", "Fort Pierce", "Florida", "Florida Power & Light"),
  row("Salem", "Salem", "Salem", "New Jersey", "PSEG Nuclear", { ticker: "PEG" }),
  row("Seabrook", "Seabrook", "Seabrook", "New Hampshire", "NextEra Energy"),
  row("Sequoyah", "Sequoyah", "Soddy-Daisy", "Tennessee", "Tennessee Valley Authority"),
  row("South Texas", "South Texas", "Bay City", "Texas", "STP Nuclear Operating Company"),
  row("Summer", "Summer", "Jenkinsville", "South Carolina", "Dominion Energy", { ticker: "D" }),
  row("Surry", "Surry", "Surry", "Virginia", "Dominion Energy", { ticker: "D" }),
  row("Susquehanna", "Susquehanna", "Berwick", "Pennsylvania", "Talen Energy", { ticker: "TLN" }),
  row("Turkey Point", "Turkey Point", "Homestead", "Florida", "Florida Power & Light"),
  row("Vogtle", "Vogtle", "Waynesboro", "Georgia", "Southern Nuclear", { ticker: "SO" }),
  row("Waterford", "Waterford", "Killona", "Louisiana", "Entergy", { ticker: "ETR" }),
  row("Watts Bar", "Watts Bar", "Spring City", "Tennessee", "Tennessee Valley Authority"),
  row("Wolf Creek", "Wolf Creek", "Burlington", "Kansas", "Wolf Creek Nuclear Operating Corporation"),
].map((p) => ({ ...p, slug: p.name.toLowerCase().replace(/\./g, "").replace(/[^a-z0-9]+/g, "-") }));

const byNrcName = new Map(US_PLANTS.map((p) => [p.nrc, p]));
const bySlug = new Map(US_PLANTS.map((p) => [p.slug, p]));

export const plantForUnit = (unit) => byNrcName.get(String(unit).replace(/\s+\d+$/, "")) || null;
export const plantBySlug = (slug) => bySlug.get(String(slug || "").toLowerCase()) || null;
