import type { Track } from '../../types';

export type Status = 'normal' | 'approaching' | 'overspeed' | 'insufficient';
export interface Limits { limit: number; tolerance: number }
export const STATUS_LABEL: Record<Status, string> = {
  normal: 'Normal', approaching: 'Approaching limit', overspeed: 'Overspeed', insufficient: 'Insufficient confidence',
};
const HOLD = 1; // seconds a speed must stay above the threshold to be confirmed

/** A violation sticks once confirmed; uncertain readings never contribute to one. */
export function assess(k: Track, t: number, { limit, tolerance }: Limits): Status {
  const s = k.speed && k.speed.quality !== 'low' ? k.speed : null;
  if (s) k.lastKmh = s.kmh;
  if (s && s.kmh > limit + tolerance) {
    k.overSince ??= t;
    if (k.violation || t - k.overSince >= HOLD)
      k.violation = { limit, kmh: Math.max(s.kmh, k.violation?.kmh ?? 0) };
  } else k.overSince = undefined;
  k.status = k.violation ? 'overspeed' : !s ? 'insufficient' : s.kmh >= limit * 0.9 ? 'approaching' : 'normal';
  return k.status;
}
