import { expect, test } from 'vitest';
import { label, type Layers } from './annotate';
import type { Track } from '../../types';

const all: Layers = { boxes: true, ids: true, speeds: true, confidence: true, trails: true, zone: true };
const k = { id: 3, vehicleClass: 'car', confidence: 0.8, speed: { kmh: 71.6, quality: 'medium' }, status: 'overspeed' } as Track;

test('labels follow the layer toggles', () => {
  expect(label(k, all, true)).toBe('#3 car ~72 km/h 80% OVER');
  expect(label(k, { ...all, ids: false, confidence: false }, false)).toBe('OVER');
});
