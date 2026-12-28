import { describe, expect, it } from 'vitest';
import { buildAppPath } from './route.js';

describe('buildAppPath', () => {
  it('carries a known plan to the terminal page and ignores anything else', () => {
    expect(buildAppPath('terminal', { plan: 'month' })).toBe('/terminal?plan=month');
    expect(buildAppPath('terminal', { plan: undefined })).toBe('/terminal');
    expect(buildAppPath('terminal', { plan: 'free' })).toBe('/terminal');
    expect(buildAppPath('learn', { plan: 'month' })).toBe('/learn');
    expect(buildAppPath('home')).toBe('/');
  });
});
