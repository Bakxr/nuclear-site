/**
 * Country profiles, keyed by the names NUCLEAR_SHARE uses (constants.js).
 * A country without a profile here simply has no "Country profile" button.
 * Share and capacity are not repeated as key facts: getCountryProfile()
 * (utils/countries.js) adds them from NUCLEAR_SHARE so the two can't disagree.
 * "First reactor" is the year the country's first power reactor joined a grid.
 *
 * Sources: World Nuclear Association country profiles, the regulators and
 * industry press. Every profile was checked on the date below.
 */
export const COUNTRY_PROFILES_CHECKED_AT = "2026-12-25";

export const COUNTRY_PROFILES = {
  USA: {
    summary: "The United States runs the world's largest reactor fleet: 94 units in 28 states. They supply about 17% of the country's electricity and more than 40% of its low-carbon power.",
    policy: "Support crosses party lines. Tax credits help keep existing plants open, the 2024 ADVANCE Act told the NRC to license faster, and executive orders in May 2025 set a goal of 400 GW by 2050, about four times today's capacity.",
    futurePlans: "Closed plants are coming back: Palisades finished loading fuel in November 2026 and Crane (Three Mile Island 1) is due in 2027. In 2026 the NRC issued construction permits for TerraPower's Natrium in Wyoming, a BWRX-300 at Clinch River and X-energy's Xe-100 in Texas.",
    firstReactor: "1957 (Shippingport)",
    keyTechnology: "PWR / BWR",
  },
  France: {
    summary: "France gets a larger share of its electricity from nuclear than any other country. State-owned EDF runs all 57 reactors, at 18 plants.",
    policy: "President Macron reversed a planned reduction in 2022, calling nuclear essential to energy security and climate goals. France leads the pro-nuclear group inside the EU.",
    futurePlans: "Six EPR2 reactors are planned, in pairs at Penly, Gravelines and Bugey. EDF's board approved the investment in December 2026, subject to EU clearance of state support, and eight more units have been chosen for a second phase.",
    firstReactor: "1963 (Chinon A1)",
    keyTechnology: "PWR",
  },
  China: {
    summary: "China is building more reactors than any other country: 41 under construction on top of 66 in operation. Nuclear is still under 5% of its electricity because the grid itself is so large.",
    policy: "The 2026–2030 Five-Year Plan targets 110 GW of nuclear capacity by 2030. China builds mostly its own designs, led by the Hualong One, and wants to export them.",
    futurePlans: "The small modular Linglong One on Hainan is in final testing. Two CFR-600 fast reactors are being built at Xiapu, and larger versions of the HTR-PM gas-cooled reactor have started construction.",
    firstReactor: "1991 (Qinshan 1)",
    keyTechnology: "PWR (Hualong One / CPR-1000)",
  },
  Japan: {
    summary: "Japan shut its whole fleet after the 2011 Fukushima Daiichi accident. Fifteen reactors have restarted under stricter safety rules, most recently Kashiwazaki-Kariwa 6 in 2026. Another 18 could still run but have not.",
    policy: "The 2025 energy plan dropped the goal of relying on nuclear as little as possible and aims for about 20% of electricity from nuclear in 2040. Reactors can now run beyond 60 years by not counting time spent offline.",
    futurePlans: "Seven more reactors are going through restart approval. Tomari 3 is cleared and expected around 2027, once its new seawall is finished, while Tokai 2 has slipped to the second half of fiscal 2028.",
    firstReactor: "1965 (Tokai 1)",
    keyTechnology: "BWR / PWR",
  },
  Russia: {
    summary: "Russia operates 34 reactors, most of them west of the Urals, and is the leading exporter of nuclear plants through the state company Rosatom.",
    policy: "Rosatom covers the whole chain, from uranium mining and enrichment to building reactors and reprocessing spent fuel. The national energy strategy targets 25% nuclear electricity by 2045.",
    futurePlans: "Kursk II-1, the first VVER-TOI, entered commercial operation in April 2026. A lead-cooled fast reactor, BREST-300, is being built at Seversk, and Rosatom is building about 20 reactors abroad, including in Egypt, Turkey, Bangladesh and India.",
    firstReactor: "1954 (Obninsk, first on a grid)",
    keyTechnology: "VVER (PWR variant)",
  },
  "S. Korea": {
    summary: "South Korea operates 26 reactors, which supply close to a third of its electricity. It is also one of the few countries exporting complete plants.",
    policy: "President Lee Jae-myung took office in 2025 more cautious about nuclear, but in January 2026 his government confirmed two new large reactors. The current plan targets 35.6% nuclear electricity by 2038.",
    futurePlans: "Saeul 3 reached criticality in April 2026 and Saeul 4 is waiting for its licence. KHNP picked Yeongdeok as the candidate site for the two new large units, and signed a contract in 2025 to build two reactors at Dukovany in the Czech Republic.",
    firstReactor: "1977 (Kori 1)",
    keyTechnology: "PWR (APR1400 / OPR1000)",
  },
  Canada: {
    summary: "Canada has 17 operable CANDU reactors, 16 in Ontario and one in New Brunswick. Nuclear supplies about half of Ontario's electricity.",
    policy: "A national Nuclear Energy Strategy published in June 2026 aims for up to ten new large reactors and a microreactor demonstration by 2035.",
    futurePlans: "The first BWRX-300 is under construction at Darlington, though it will miss its October 2030 target. Four Pickering units are offline for refurbishment, Bruce Power is part-way through renewing its fleet, and a new 4,800 MW station, Bruce C, is in federal review.",
    firstReactor: "1962 (NPD, Rolphton)",
    keyTechnology: "PHWR (CANDU)",
  },
  Ukraine: {
    summary: "Ukraine has 15 reactors, but the six at Zaporizhzhia have been under Russian occupation since March 2022 and have generated nothing since that September. The other nine supply about half of the country's electricity.",
    policy: "Nuclear is central to Ukraine's energy independence. It has replaced Russian fuel with fuel from Westinghouse.",
    futurePlans: "Agreements cover nine Westinghouse AP1000 reactors and up to 20 Holtec small modular reactors. The war has stalled progress on the first AP1000s at Khmelnytskyi.",
    firstReactor: "1977 (Chernobyl 1)",
    keyTechnology: "VVER-1000 / VVER-440",
  },
  UK: {
    summary: "The UK operates nine reactors. All but one are ageing gas-cooled units, now due to close in March 2030, which leaves Sizewell B. Calder Hall, opened in 1956, was the first full-scale nuclear power station.",
    policy: "The government is funding new plants directly. Great British Energy – Nuclear leads the small modular reactor programme, and Sizewell C uses a model that lets investors earn a return during construction.",
    futurePlans: "Hinkley Point C is due from 2030 at the earliest. Sizewell C won its final investment decision in July 2025, with full operation expected by 2039. Rolls-Royce SMR signed a contract in April 2026 for three units at Wylfa in Wales.",
    firstReactor: "1956 (Calder Hall)",
    keyTechnology: "AGR / PWR",
  },
  Spain: {
    summary: "Spain operates seven reactors at five sites, supplying a little under a fifth of its electricity.",
    policy: "Government policy is to close every reactor by 2035. Parliament and the industry have pushed to rethink that, but the end date has not moved.",
    futurePlans: "Almaraz, the first plant due to close, was given an extension in August 2026 and can now run until June 2030. No new reactors are planned.",
    firstReactor: "1968 (José Cabrera)",
    keyTechnology: "PWR / BWR",
  },
  Sweden: {
    summary: "Sweden operates six reactors at three sites. With hydropower, they give it one of the cleanest grids in the world.",
    policy: "Parliament has scrapped the ten-reactor limit and the rule confining new reactors to existing sites. A state aid scheme for new plants took effect in August 2025.",
    futurePlans: "The 2023 roadmap aims for two large reactors' worth of new capacity by 2035 and the equivalent of ten by 2045. In June 2026 a Vattenfall subsidiary picked Rolls-Royce SMR to build three units next to Ringhals, with first power in the mid-2030s.",
    firstReactor: "1964 (Ågesta)",
    keyTechnology: "BWR / PWR",
  },
  Belgium: {
    summary: "Belgium is down to two reactors, Doel 4 and Tihange 3, after closing three in 2025. In that year nuclear still supplied about a third of its electricity.",
    policy: "Parliament repealed the 2003 phase-out law in May 2025. The government now wants to keep its existing capacity and add about 4 GW more.",
    futurePlans: "Both reactors have been extended to 2035, and the government wants to go to 2045. Talks on the state taking over Engie's nuclear business were paused in December 2026 when the governing coalition collapsed.",
    firstReactor: "1962 (BR3, Mol)",
    keyTechnology: "PWR",
  },
  "Czech Rep.": {
    summary: "The Czech Republic operates six reactors at two sites, Dukovany and Temelín, supplying about 42% of its electricity.",
    policy: "Nuclear has support across the main parties as the replacement for coal. Government policy targets 68% nuclear electricity by 2040.",
    futurePlans: "South Korea's KHNP signed a contract in June 2025 for two new reactors at Dukovany. The first is due in 2036, and the EU approved the state funding in December 2026. A Rolls-Royce SMR is planned at Temelín in the second half of the 2030s.",
    firstReactor: "1985 (Dukovany 1)",
    keyTechnology: "VVER-440 / VVER-1000",
  },
  Slovakia: {
    summary: "Slovakia operates six reactors at Bohunice and Mochovce. The newest, Mochovce 4, joined the grid in October 2026. Only France relies on nuclear for a larger share of its electricity.",
    policy: "Government support is strong. A January 2026 agreement with the United States covers a new state-owned reactor.",
    futurePlans: "The next unit, a Westinghouse AP1000 at Bohunice, is in preparatory studies with a target date of 2040.",
    firstReactor: "1972 (Bohunice A1)",
    keyTechnology: "VVER-440",
  },
  Hungary: {
    summary: "Hungary's four reactors, all at Paks, produce about 40% of its electricity.",
    policy: "The government elected in 2026 is reviewing the Russian-built Paks II project. Hungary has also signed a nuclear cooperation agreement with the United States and will buy fuel from Framatome and Westinghouse.",
    futurePlans: "First concrete for Paks II-1 was poured in February 2026, and work has continued during the review. The existing units are licensed into the 2030s, and their owner wants to run them for 70 years.",
    firstReactor: "1982 (Paks 1)",
    keyTechnology: "VVER-440",
  },
  Switzerland: {
    summary: "Switzerland operates four reactors at three sites. With hydropower, they give it one of the lowest-carbon grids in the world.",
    policy: "A 2017 vote banned new reactors. Parliament voted in June 2026 to lift the ban, but opponents have collected enough signatures to seek a referendum on it.",
    futurePlans: "Beznau 1, running since 1969, is one of the world's oldest working power reactors. Its owner plans to close it in 2033 and Beznau 2 in 2032. The other two plants have no fixed closing date.",
    firstReactor: "1969 (Beznau 1)",
    keyTechnology: "PWR / BWR",
  },
  Finland: {
    summary: "Finland operates five reactors at two sites, supplying about 40% of its electricity. Olkiluoto 3, at 1.6 GW, is one of Europe's largest.",
    policy: "Nuclear has broad political and public support. In October 2026 Finland became the first country to license a permanent repository for spent fuel, at Onkalo.",
    futurePlans: "A small reactor pilot for district heating is being built in Helsinki. Fortum is studying new reactors but has not decided to invest. The Russian-backed Hanhikivi 1 project was cancelled in 2022, before it received a construction licence.",
    firstReactor: "1977 (Loviisa 1)",
    keyTechnology: "BWR / VVER / EPR",
  },
  India: {
    summary: "India operates 24 reactors, which supply under 3% of its electricity. Its long-term plan is to use the country's large thorium reserves.",
    policy: "The government wants at least 100 GW of nuclear capacity by 2047. The SHANTI Act, passed in December 2025, lets private companies build, own and operate plants for the first time.",
    futurePlans: "Eight reactors are under construction, including Russian units at Kudankulam. India's prototype fast breeder reactor reached criticality in April 2026, and Rajasthan 8 followed late in the year.",
    firstReactor: "1969 (Tarapur 1)",
    keyTechnology: "PHWR / VVER / BWR",
  },
  Pakistan: {
    summary: "Pakistan operates six reactors, all supplied by China: four at Chashma and two larger ones at Karachi.",
    policy: "The Pakistan Atomic Energy Commission runs the programme. Pakistan is outside the Non-Proliferation Treaty, so China is its only reactor supplier.",
    futurePlans: "Chashma 5, a Hualong One, has been under construction since December 2024 and is expected around 2030.",
    firstReactor: "1971 (KANUPP 1)",
    keyTechnology: "PWR (Hualong One / CNP-300)",
  },
  Argentina: {
    summary: "Argentina has three reactors, though Atucha 1 has been offline for refurbishment since September 2024 and is due back in the second half of 2027.",
    policy: "The government is seeking private money for nuclear. A plan approved in 2025 would sell up to 49% of the state operator, NA-SA.",
    futurePlans: "Work on the small CAREM-25 reactor stopped in 2024. Attention has moved to the ACR-300, another small modular design, and NA-SA opened a tender for a first unit at Atucha in December 2026.",
    firstReactor: "1974 (Atucha 1)",
    keyTechnology: "PHWR",
  },
  Brazil: {
    summary: "Brazil has two reactors, Angra 1 and 2, on the coast west of Rio de Janeiro. Hydropower supplies about half of its electricity, so nuclear's share is small.",
    policy: "Brazil endorsed the pledge to triple global nuclear capacity in March 2026. Its long-term energy plan sees room for up to 14 GW of nuclear.",
    futurePlans: "Angra 3 is part-built, and the government has still not decided whether to finish it. Angra 1 is cleared to run until 2044.",
    firstReactor: "1982 (Angra 1)",
    keyTechnology: "PWR",
  },
};
