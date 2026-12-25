import { describe, expect, it } from 'vitest';
import { nyseHoliday, usMarketSession } from './format.js';

const closures = (year) => {
  const days = [];
  for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += 86400000) {
    const d = new Date(t);
    if (d.getUTCDay() % 6 && nyseHoliday(year, d.getUTCMonth() + 1, d.getUTCDate()) === 'closed') days.push(d.toISOString().slice(5, 10));
  }
  return days;
};

describe('usMarketSession', () => {
  it('follows the NYSE holiday calendar', () => {
    expect(closures(2026)).toEqual(['01-01', '01-19', '02-16', '04-03', '05-25', '06-19', '07-03', '09-07', '11-26', '12-25']);
    expect(closures(2027)).toEqual(['01-01', '01-18', '02-15', '03-26', '05-31', '06-18', '07-05', '09-06', '11-25', '12-24']);
  });

  it('is closed on Christmas and open on a normal weekday', () => {
    expect(usMarketSession(new Date('2026-12-25T18:00:00Z')).id).toBe('closed');
    expect(usMarketSession(new Date('2026-12-28T18:00:00Z')).id).toBe('open');
    expect(usMarketSession(new Date('2026-12-28T13:00:00Z')).id).toBe('pre');
    expect(usMarketSession(new Date('2026-12-28T05:30:00Z')).id).toBe('closed');
  });

  it('closes at 1pm on Christmas Eve', () => {
    expect(usMarketSession(new Date('2026-12-24T17:59:00Z')).id).toBe('open');
    expect(usMarketSession(new Date('2026-12-24T18:01:00Z')).id).toBe('post');
  });
});
