import { expect, test } from 'vitest';
import { homography, project, type Point } from '../calibration/homography';
import { createEstimator } from './estimate';

const image: Point[] = [[0.4, 0.3], [0.6, 0.3], [0.9, 0.9], [0.1, 0.9]];
const road: Point[] = [[0, 40], [7, 40], [7, 0], [0, 0]];
const estimate = createEstimator({ image, road, aspect: 1 }, 1000);
const toImage = homography(road, image)!;
// A vehicle driving away along the road, sampled at 10 Hz, projected into the frame.
const drive = (speed: number, n = 15) => Array.from({ length: n }, (_, i) => {
  const [x, y] = project(toImage, [3.5, 5 + speed * i * 0.1])!;
  return { t: i * 0.1, x: x * 1000, y: y * 1000 };
});

test('recovers 72 km/h through perspective', () => {
  const s = estimate(drive(20))!;
  expect(s.kmh).toBeCloseTo(72, 4);
  expect(s.quality).toBe('high');
});
test('ignores a jitter outlier', () => {
  const h = drive(20);
  h[7] = { ...h[7], y: h[7].y + 40 };
  expect(Math.abs(estimate(h)!.kmh - 72)).toBeLessThan(2);
});
test('reports stopped vehicles as zero', () => expect(estimate(drive(0))!.kmh).toBe(0));
test('needs enough history', () => expect(estimate(drive(20, 4))).toBeNull());
test('gives nothing once outside the zone', () => expect(estimate([...drive(20), { t: 1.5, x: 10, y: 10 }])).toBeNull());
test('still measures at 2 FPS', () =>
  expect(estimate(drive(10, 30).filter((_, i) => i % 5 === 0))!.kmh).toBeCloseTo(36, 4));
