import { expect, test } from 'vitest';
import { assess } from './violation';
import type { Track } from '../../types';

const limits = { limit: 60, tolerance: 5 };
const feed = (readings: [number, number, 'high' | 'low'][]) => {
  const k = {} as Track;
  return readings.map(([t, kmh, quality]) => { k.speed = { kmh, quality }; return assess(k, t, limits); });
};

test('confirms only after a sustained reading, then stays', () =>
  expect(feed([[0, 80, 'high'], [0.5, 80, 'high'], [1, 80, 'high'], [1.5, 40, 'high']]))
    .toEqual(['approaching', 'approaching', 'overspeed', 'overspeed']));
test('never confirms from uncertain readings', () =>
  expect(feed([[0, 90, 'low'], [2, 90, 'low']])).toEqual(['insufficient', 'insufficient']));
test('respects tolerance and resets the hold', () =>
  expect(feed([[0, 80, 'high'], [0.5, 64, 'high'], [1.2, 80, 'high']]).at(-1)).toBe('approaching'));
