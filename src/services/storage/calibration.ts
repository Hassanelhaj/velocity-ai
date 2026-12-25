import type { Point } from '../calibration/homography';

/** Image points are fractions of frame width, so they survive a change of resolution. */
export interface Calibration { image: Point[]; road: Point[]; aspect: number }
const KEY = 'velocity.calibration';

export function loadCalibration(): Calibration | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
}
export function saveCalibration(c: Calibration) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch { return false; }
}
