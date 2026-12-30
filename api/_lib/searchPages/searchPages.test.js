// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockReq, createMockRes } from '../../../tests/serverTestUtils.js';
import { STOCKS_BASE } from '../../../src/data/constants.js';
import { NUCLEAR_PLANTS } from '../../../src/data/plants.js';
import { US_PLANTS, plantBySlug, plantForUnit } from '../../../src/data/usPlants.js';
import { PAGE_META } from '../../../src/data/pageMeta.js';
import { routePage } from '../../../scripts/build-route-pages.mjs';

const fetchNrcFleetHistory = vi.fn();
const fetchNrcFleetStatus = vi.fn();
vi.mock('../nrcFleet.js', async (original) => ({ ...(await original()), fetchNrcFleetHistory: () => fetchNrcFleetHistory(), fetchNrcFleetStatus: () => fetchNrcFleetStatus() }));
const fetchBatchQuotes = vi.fn();
vi.mock('../market.js', () => ({ fetchBatchQuotes: (t) => fetchBatchQuotes(t) }));
const fetchPriceHistories = vi.fn();
vi.mock('../priceHistory.js', async (original) => ({ ...(await original()), fetchPriceHistories: (t) => fetchPriceHistories(t) }));
vi.mock('../uranium.js', () => ({ fetchUraniumPrice: async () => null }));

const { parseFleetHistory } = await import('../nrcFleet.js');
const { findOutages, renderOutagesPage, renderPlantPage } = await import('./outages.js');
const { renderRestartsPage } = await import('./restarts.js');
const { summarizeStock } = await import('./stocks.js');
const { default: news } = await import('../../news.js');
const { default: quotes } = await import('../../market/quotes.js');

// Unit names exactly as in the NRC report of 2026-12-23.
const NRC_UNITS = JSON.parse(readFileSync('tests/nrcUnits.fixture.json', 'utf8'));

const history = {
  dates: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'],
  units: {
    'Palisades': [0, 0, 0, 0],
    'Salem 1': [100, 100, 0, 0],
    'Salem 2': [100, 100, 100, 98],
    'Waterford 3': [0, 0, 0, 18],
  },
};
const get = async (handler, query, method = 'GET') => {
  const res = createMockRes();
  await handler(createMockReq({ method, query }), res);
  return res;
};

describe('US plant list', () => {
  it('covers every unit in the NRC report, and lists no plant the report lacks', () => {
    expect(NRC_UNITS.filter((u) => !plantForUnit(u))).toEqual([]);
    const seen = new Set(NRC_UNITS.map((u) => plantForUnit(u).slug));
    expect(US_PLANTS.filter((p) => !seen.has(p.slug))).toEqual([]);
  });

  it('has unique addresses, and names and tickers that exist elsewhere in the data', () => {
    expect(new Set(US_PLANTS.map((p) => p.slug)).size).toBe(US_PLANTS.length);
    const plants = new Set(NUCLEAR_PLANTS.filter((p) => p.country === 'USA').map((p) => p.name));
    const tickers = new Set(STOCKS_BASE.map((s) => s.ticker));
    US_PLANTS.forEach((p) => {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(plants).toContain(p.plant);
      if (p.ticker) expect(tickers).toContain(p.ticker);
    });
  });
});

describe('parseFleetHistory', () => {
  it('orders days oldest first, joins files, and marks missing readings as null', () => {
    const text = `ReportDt|Unit|Power
1/2/2027 12:00:00 AM|Vogtle 3|0
1/2/2027 12:00:00 AM|Vogtle 4|100
1/1/2027 12:00:00 AM|Vogtle 3|100
ReportDt|Unit|Power
12/31/2026 12:00:00 AM|Vogtle 3|90
12/31/2026 12:00:00 AM|Vogtle 4|
12/31/2026 12:00:00 AM|Closed 1|50`;
    expect(parseFleetHistory(text)).toEqual({
      dates: ['2026-12-31', '2027-01-01', '2027-01-02'],
      units: { 'Vogtle 3': [90, 100, 0], 'Vogtle 4': [null, null, 100] },
    });
    expect(parseFleetHistory(text, 1).dates).toEqual(['2027-01-02']);
    expect(parseFleetHistory('<html>error</html>')).toBeNull();
  });
});

describe('findOutages', () => {
  const dates = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-05', '2026-01-06'];
  it('counts calendar days, and does not end an outage on a missing reading', () => {
    expect(findOutages(dates, [100, 0, null, 0, 50])).toEqual([
      { from: '2026-01-02', to: '2026-01-05', days: 4, openStart: false, ongoing: false },
    ]);
  });
  it('flags outages that began before the records or are still going', () => {
    expect(findOutages(dates, [0, 5, 100, 100, 0])).toEqual([
      { from: '2026-01-01', to: '2026-01-01', days: 1, openStart: true, ongoing: false },
      { from: '2026-01-06', to: '2026-01-06', days: 1, openStart: false, ongoing: true },
    ]);
  });
});

describe('/reactor-outages', () => {
  beforeEach(() => fetchNrcFleetHistory.mockReset().mockResolvedValue(history));

  it('answers in the HTML itself', async () => {
    const res = await get(news, { view: 'outages' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Type']).toContain('text/html');
    expect(res.body).toContain('1 of 3 operating US reactors is offline: Salem 1.');
    expect(res.body).toContain('December 23, 2026');
    expect(res.body).toContain('came back online and is at 18%');
    expect(res.body).not.toMatch(/undefined|NaN|\[object/);
  });

  it('does not count a plant that has never restarted, until it runs', () => {
    expect(renderPlantPage(plantBySlug('palisades'), history)).toContain('Palisades has not restarted and is at 0% power.');
    const restarted = { ...history, units: { ...history.units, Palisades: [0, 0, 30, 0] } };
    expect(renderOutagesPage(restarted)).toContain('2 of 4 operating US reactors are offline: Salem 1 and Palisades.');
  });

  it('counts 98% as normal running, not reduced power', () => {
    expect(renderOutagesPage(history)).toContain('<b>1</b><span>Reduced power</span>');
  });

  it('gives each plant its own page and address', async () => {
    const { body } = await get(news, { view: 'outages', plant: 'salem' });
    expect(body).toContain('<link rel="canonical" href="https://thenuclearpulse.com/reactor-outages/salem" />');
    expect(body).toContain('Salem 1 is offline and has been since December 22, 2026. Salem 2 is running at 98% power.');
    expect(body).not.toContain('Palisades</strong>');
    expect(renderPlantPage(plantBySlug('vogtle'), history)).toBeNull();
  });

  it('404s unknown plants without echoing the address', async () => {
    const res = await get(news, { view: 'outages', plant: '<script>x' });
    expect(res.statusCode).toBe(404);
    expect(res.body).toContain('noindex');
    expect(res.body).not.toContain('<script>x');
  });

  it('falls back to the one-day report when the yearly file fails', async () => {
    fetchNrcFleetHistory.mockResolvedValue(null);
    fetchNrcFleetStatus.mockResolvedValue({ reportDate: '12/23/2026', units: [{ unit: 'Salem 1', power: 0 }, { unit: 'Salem 2', power: 100 }], awaitingRestart: ['Palisades'] });
    expect((await get(news, { view: 'outages', plant: 'palisades' })).body).toContain('has not restarted');
    for (const plant of ['', 'salem']) {
      const { statusCode, body } = await get(news, { view: 'outages', plant });
      expect(statusCode).toBe(200);
      expect(body).toContain('Salem 1');
      expect(body).not.toMatch(/Over 1 day|Before December|class="chart"|undefined|NaN/);
    }
  });

  it('offers the newsletter by name on each page, and a preview image with its own address', async () => {
    const { body } = await get(news, { view: 'outages', plant: 'salem' });
    expect(body).toContain('Keep up with nuclear beyond Salem');
    expect(body.match(/data-signup="/g)).toHaveLength(2);
    expect(body).toContain('content="https://thenuclearpulse.com/share/reactor-outages/salem?v=2026-12-23"');
    expect(body).toContain('<meta property="og:title" content="Salem Nuclear Plant Status Today and Outages" />');
    expect((await get(news, { view: 'outages', plant: 'nope' })).body).not.toContain('data-signup');
  });

  it('says so, uncached, when the NRC data is unavailable', async () => {
    fetchNrcFleetHistory.mockResolvedValue(null);
    fetchNrcFleetStatus.mockResolvedValue(null);
    const res = await get(news, { view: 'outages' });
    expect(res.statusCode).toBe(503);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body).toContain('could not be loaded');
  });

  it('answers HEAD and refuses POST', async () => {
    expect((await get(news, { view: 'outages' }, 'HEAD')).statusCode).toBe(200);
    expect((await get(news, { view: 'outages' }, 'POST')).statusCode).toBe(405);
  });
});

describe('/nuclear-plant-restarts', () => {
  it('gives the NRC reading and changes its answer once a plant runs', () => {
    const waiting = renderRestartsPage(history);
    expect(waiting).toContain('None is producing power yet.');
    expect(waiting).toContain('Not yet. The NRC report for December 23, 2026 shows it at 0% power.');
    const started = renderRestartsPage({ ...history, units: { ...history.units, Palisades: [0, 0, 5, 30] } });
    expect(started).toContain('Palisades has restarted. Still to come: Crane (second half of 2027) and Duane Arnold (late 2028 or 2029).');
    expect(started).toContain('Yes, it has restarted. The NRC report for December 23, 2026 shows it at 30% power.');
    expect(started).not.toContain('None is producing');
  });

  it('still answers when the NRC data is unavailable', async () => {
    fetchNrcFleetHistory.mockResolvedValue(null);
    fetchNrcFleetStatus.mockResolvedValue(null);
    const { statusCode, body } = await get(news, { view: 'restarts' });
    expect(statusCode).toBe(200);
    expect(body).toContain('<link rel="canonical" href="https://thenuclearpulse.com/nuclear-plant-restarts" />');
    expect(body).not.toMatch(/undefined|NaN|null|NRC report for/);
  });
});

describe('/uranium-stocks', () => {
  const points = Array.from({ length: 126 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 6, 1) + i * 86400000).toISOString().slice(0, 10), close: 100 + i,
  }));

  it('works out changes from real closes, and falls back to the last close', () => {
    const live = summarizeStock({ ticker: 'X' }, { price: 250, pct: 2 }, { points });
    expect(live).toMatchObject({ price: 250, dayPct: 2, halfYearPct: 150 });
    expect(live.monthPct).toBeCloseTo((250 / 195 - 1) * 100);
    expect(summarizeStock({ ticker: 'X' }, { price: 0, pct: 0 }, { points }).price).toBe(225);
    expect(summarizeStock({ ticker: 'X' }, null, null)).toMatchObject({ price: null, dayPct: null, monthPct: null, halfYearPct: null });
  });

  it('puts prices in the HTML and still lists every stock when feeds fail', async () => {
    fetchBatchQuotes.mockResolvedValue({ CCJ: { price: 91.5, pct: 1.25 }, UEC: { price: 6, pct: -0.01 } });
    fetchPriceHistories.mockRejectedValue(new Error('down'));
    const { body, headers } = await get(quotes, { view: 'stocks' });
    expect(body).toContain('$91.50');
    expect(body).toContain('>0.0%<');
    expect(body).not.toContain('−0.0%');
    STOCKS_BASE.forEach((s) => expect(body).toContain(`id="${s.ticker}"`));
    expect(body).not.toMatch(/undefined|NaN|\[object/);
    expect(headers['Cache-Control']).toContain('s-maxage=60');
  });
});

describe('static output', () => {
  it('lists every page in the sitemap once', () => {
    execFileSync('node', ['scripts/build-seo-pages.mjs']);
    const urls = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
    expect(urls).toHaveLength(7 + US_PLANTS.length);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it.each(['learn', 'terminal'])('/%s gets its own title, address and readable text', (view) => {
    const html = routePage(readFileSync('index.html', 'utf8'), view);
    expect(html).toContain(`<title>${PAGE_META[view].title}</title>`);
    expect(html).toContain(`<link rel="canonical" href="https://thenuclearpulse.com/${view}" />`);
    expect(html).not.toContain(PAGE_META.home.description);
    expect(html).toContain('<noscript><h1>');
    expect(html.includes('content="https://thenuclearpulse.com/share/learn?v=1"')).toBe(view === 'learn');
  });

  it('keeps the home page tags in step with the shared copy', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain(`<title>${PAGE_META.home.title}</title>`);
    expect(html).toContain(PAGE_META.home.description);
  });
});
