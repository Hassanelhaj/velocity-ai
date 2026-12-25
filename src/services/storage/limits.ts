import type { Limits } from '../speed/violation';
const KEY = 'velocity.limits', DEFAULTS: Limits = { limit: 60, tolerance: 5 };

export function loadLimits(): Limits {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULTS; }
}
export function saveLimits(l: Limits) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; }
}
