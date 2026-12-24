// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { SMR_PROJECTS, SMR_REVIEWED_AT, SMR_STATUS_ORDER, compareSmrProjects } from './smrProjects.js';
import { NUCLEAR_PLANTS } from './plants.js';

const page = (slug) => readFileSync(`public/${slug}/index.html`, 'utf8');

describe('SMR project list', () => {
  it('uses known statuses, unique names, and a year or an explicit null', () => {
    expect(new Set(SMR_PROJECTS.map((p) => p.name)).size).toBe(SMR_PROJECTS.length);
    SMR_PROJECTS.forEach((p) => {
      expect(SMR_STATUS_ORDER).toContain(p.status);
      expect(p.year === null || Number.isInteger(p.year)).toBe(true);
    });
  });

  // The terminal builds project ids from names in both lists.
  it('never shares a name with a plant', () => {
    const plants = new Set(NUCLEAR_PLANTS.map((p) => p.name));
    expect(SMR_PROJECTS.filter((p) => plants.has(p.name))).toEqual([]);
  });

  it('sorts by stage, then date, with undated projects last', () => {
    const row = (name, status, year) => ({ name, status, year });
    const sorted = [row('d', 'Design', 2028), row('c', 'Construction', null), row('b', 'Construction', null), row('a', 'Construction', 2031)]
      .sort(compareSmrProjects);
    expect(sorted.map((p) => p.name)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('static search pages', () => {
  beforeAll(() => { execFileSync('node', ['scripts/build-seo-pages.mjs']); });

  it.each(['uranium-stocks', 'smr-tracker', 'reactor-outages'])('/%s loads visit tracking once', (slug) => {
    expect(page(slug).split('src="/_vercel/insights/script.js"').length - 1).toBe(1);
  });

  it('shows the review date and TBD instead of null', () => {
    const html = page('smr-tracker');
    expect(html).toContain(`Last checked ${SMR_REVIEWED_AT}`);
    expect(html).toContain('>TBD<');
    expect(html).not.toContain('>null<');
  });
});
