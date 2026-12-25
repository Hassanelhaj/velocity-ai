import { expect, test } from 'vitest';
import { accumulate, summarize, toCsv, toRecord } from './records';
import type { Track } from '../../types';

test('integrates distance and exports it', () => {
  const k = { id: 1, vehicleClass: 'car', firstSeen: 0, lastSeen: 2, speed: { kmh: 36, quality: 'high' } } as Track;
  [0, 0.5, 1, 1.5, 2].forEach(t => accumulate(k, t));
  const r = toRecord(k, 0, 'video');
  expect(r.distance).toBeCloseTo(20);
  expect(r.avg).toBeCloseTo(36);
  expect(summarize([r])).toMatchObject({ total: 1, perMinute: 30, violations: 0 });
  expect(toCsv([r]).split('\r\n')[1]).toContain('36.00,36.00,20.00,no,high');
});
