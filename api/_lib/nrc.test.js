import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildTerminalSnapshot } from '../../src/features/terminal/data.js';
import { buildSnapshotIndex, evaluateAlert } from './alerts.js';
import { toPlantStatusRows } from './nrc.js';

const NAMES = JSON.parse(readFileSync('tests/nrcUnits.fixture.json', 'utf8')).filter((name) => name !== 'Palisades');
const POWER = { 'Salem 1': 0, 'North Anna 2': 0, 'Vogtle 3': 70 };
const fleet = { reportDate: '12/23/2026', units: NAMES.map((unit) => ({ unit, power: POWER[unit] ?? 100 })) };

describe('US reactor status in the terminal', () => {
  const rows = toPlantStatusRows(fleet);
  const snapshot = buildTerminalSnapshot({ operationsSignals: rows, operationsLastUpdated: new Date().toISOString() });
  const signals = snapshot.entities.operationsSignals;

  it('covers every operating reactor, with the ones that are down first', () => {
    expect(rows).toHaveLength(94);
    expect(rows.slice(0, 3).map((r) => r.title)).toEqual(['North Anna 2 is offline', 'Salem 1 is offline', 'Vogtle 3 is at 70% power']);
  });

  it('links every reactor to its plant, with ids that do not depend on order', () => {
    expect(signals.filter((s) => !s.plantId).map((s) => s.name)).toEqual([]);
    expect(new Set(signals.map((s) => s.id)).size).toBe(94);
    expect(signals.find((s) => s.name === 'Salem 1')).toMatchObject({ id: 'ops:salem-1', plantName: 'Salem', reportDate: '12/23/2026' });
  });

  it('fires a plant alert only when a reactor is below normal power', () => {
    const index = buildSnapshotIndex(snapshot);
    const alertFor = (name) => evaluateAlert({ alert_type: 'entity_event', target_id: signals.find((s) => s.name === name).plantId }, index);
    expect(alertFor('Salem 1')).toMatchObject({ fired: true, observed: { formatted: 'Salem 1 is offline' } });
    expect(alertFor('Oconee 1')).toBeNull();
  });
});
