import { esc, formatDate } from "./layout.js";

const W = 960;
const H = 180;
const PAD = { top: 10, bottom: 24 };

const scaleY = (v, { max, height, top }) => +(top + (height - top) * (1 - Math.min(v, max) / max)).toFixed(1);

/** SVG paths for a daily series: the stepped line, and the area down to `height`. */
export function seriesPath({ values, max, width, height, top = 0 }) {
  const x = (i) => +(i * width / values.length).toFixed(1);
  const y = (v) => scaleY(v, { max, height, top });
  let line = "";
  let area = "";
  let start = null;
  for (let i = 0; i <= values.length; i += 1) {
    const v = values[i];
    if (v == null) {
      if (start != null) area += `V${height}H${start}Z`;
      start = null;
      continue;
    }
    if (start == null) {
      start = x(i);
      line += `M${start} ${y(v)}`;
      area += `M${start} ${height}V${y(v)}`;
    } else {
      line += `V${y(v)}`;
      area += `V${y(v)}`;
    }
    // Draw one segment per run of equal values.
    while (i + 1 < values.length && values[i + 1] === v) i += 1;
    line += `H${x(i + 1)}`;
    area += `H${x(i + 1)}`;
  }
  return { line, area };
}

/**
 * One daily series as a step-area SVG. Drawn on the server so it is there
 * without JavaScript; public/seo/live.js adds the crosshair from `data-chart`.
 * Days with no reading are left blank, never bridged.
 */
export function stepChart({ dates, values, max, ticks, suffix = "", label }) {
  if (dates.length < 2) return "";
  const step = W / dates.length;
  const x = (i) => +(i * step).toFixed(1);
  const y = (v) => scaleY(v, { max, height: H - PAD.bottom, top: PAD.top });
  const { line, area } = seriesPath({ values, max, width: W, height: H - PAD.bottom, top: PAD.top });

  // Labels are HTML so they keep their shape when the drawing stretches.
  const pct = (v, of) => `${(v / of * 100).toFixed(2)}%`;
  const grid = ticks.map((t) => `<line x1="0" x2="${W}" y1="${y(t)}" y2="${y(t)}" class="grid"/>`).join("");
  const yLabels = ticks.map((t) => `<span class="y" style="top:${pct(y(t), H)}">${t}${suffix}</span>`).join("");
  // A label on the first report of each month, skipping a stub at the edge.
  let lastX = -Infinity;
  const xLabels = dates.map((d, i) => {
    if (i === 0 || d.slice(0, 7) === dates[i - 1].slice(0, 7) || x(i) - lastX < 70 || x(i) > W - 50) return "";
    lastX = x(i);
    return `<span class="x" style="left:${pct(x(i), W)}">${formatDate(d, { month: "short" })}</span>`;
  }).join("");

  const data = { dates, values, left: 0, step, width: W, suffix };
  return `<div class="chart" tabindex="0" role="group" aria-label="${esc(label)}" data-chart="${esc(JSON.stringify(data))}">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${grid}<path d="${area}" class="area"/><path d="${line}" class="line"/></svg>
    <div class="labels" aria-hidden="true">${yLabels}${xLabels}</div>
  </div>`;
}
