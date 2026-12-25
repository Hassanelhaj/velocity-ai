import { expect, test } from 'vitest';
import { Tracker } from './tracker';
import type { Detection } from '../detection/yolox';

const car = (x: number, confidence = 0.8): Detection => ({ box: [x, 0, 100, 60], vehicleClass: 'car', confidence });
const run = (tracker: Tracker, frames: Detection[][], start = 0) =>
  frames.map((f, i) => tracker.update(f, start + i * 0.1, 0.4));

test('keeps one ID while moving and counts it once', () => {
  const tracker = new Tracker();
  const out = run(tracker, [0, 30, 60, 90, 120].map(x => [car(x)]));
  expect(out[4].map(k => k.id)).toEqual([1]);
  expect(tracker.counts.car).toBe(1);
});

test('recovers the ID after occlusion', () => {
  const tracker = new Tracker();
  const out = run(tracker, [[car(0)], [car(30)], [car(60)], [], [], [car(150)]]);
  expect(out[5][0].id).toBe(1);
});

test('uses weak detections for existing tracks but never to start one', () => {
  const tracker = new Tracker();
  const out = run(tracker, [[car(0)], [car(5)], [car(10)], [car(15, 0.2), car(500, 0.2)]]);
  expect(out[3].map(k => k.id)).toEqual([1]);
  expect(tracker.tracks).toHaveLength(1);
});

test('expires old tracks', () => {
  const tracker = new Tracker();
  run(tracker, [[car(0)], [car(0)], [car(0)]]);
  run(tracker, [[car(0)]], 5);
  expect(tracker.tracks[0].id).toBe(2);
});
