import { expect, test } from 'vitest';
import { decode, iou } from './yolox';

test('iou', () => {
  expect(iou([0, 0, 10, 10], [0, 0, 10, 10])).toBe(1);
  expect(iou([0, 0, 10, 10], [20, 20, 5, 5])).toBe(0);
});

test('decode maps to source pixels and suppresses duplicates', () => {
  const data = new Float32Array(3549 * 85);
  // Two neighbouring stride-8 anchors describing the same car.
  data.set([1, 0, 0, 0, 0.9], 0); data[7] = 1;
  data.set([0, 0, 0, 0, 0.8], 85); data[85 + 7] = 1;
  const out = decode(data, 0.5, 0.3);
  expect(out).toHaveLength(1);
  expect(out[0].vehicleClass).toBe('car');
  expect(out[0].box).toEqual([8, -8, 16, 16]);
});
