import { plantForUnit } from "../../src/data/usPlants.js";
import { fetchNrcFleetStatus } from "./nrcFleet.js";

const NRC_STATUS_PAGE = "https://www.nrc.gov/reading-rm/doc-collections/event-status/reactor-status/index.html";

function inferStatus(powerPct) {
  if (powerPct >= 95) return "Base load";
  if (powerPct >= 60) return "Reduced power";
  if (powerPct > 0) return "Low power";
  return "Offline";
}

/**
 * Terminal rows for every operating US reactor, lowest power first so the
 * emails (which show the first few) lead with what is down. Same source and
 * same count as the public outages page.
 */
export function toPlantStatusRows(fleet) {
  return [...(fleet?.units || [])]
    .sort((a, b) => a.power - b.power || a.unit.localeCompare(b.unit, "en", { numeric: true }))
    .map(({ unit, power }) => ({
      title: power > 0 ? `${unit} is at ${power}% power` : `${unit} is offline`,
      plantLabel: unit,
      plantName: plantForUnit(unit)?.plant || null,
      unitLabel: unit.match(/\s(\d+)$/)?.[1] || null,
      powerPct: power,
      status: inferStatus(power),
      reportDate: fleet.reportDate,
      url: NRC_STATUS_PAGE,
    }));
}

export async function fetchNrcPlantStatus() {
  const rows = toPlantStatusRows(await fetchNrcFleetStatus());
  if (!rows.length) throw new Error("NRC plant status unavailable");
  return rows;
}
