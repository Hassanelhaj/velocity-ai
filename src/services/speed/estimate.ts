import { homography, project, type Point } from '../calibration/homography';
import type { Calibration } from '../storage/calibration';

const WINDOW = 1.5, MAX_WINDOW = 4, MIN_SPAN = 0.5, MIN_SAMPLES = 5, STOPPED_KMH = 3, MAX_KMH = 250;
export interface Speed { kmh: number; quality: 'high' | 'medium' | 'low' }
type Sample = { t: number; x: number; y: number };

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Points outside the calibrated quad are extrapolation, so they are ignored. */
function inside(quad: Point[], [x, y]: Point) {
  const sides = quad.map((a, i) => {
    const b = quad[(i + 1) % 4];
    return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  });
  return sides.every(s => s >= 0) || sides.every(s => s <= 0);
}

/**
 * Theil-Sen velocity (median of pairwise slopes) on road-plane coordinates,
 * which tolerates box jitter and a few bad samples. History is in frame pixels.
 */
export function createEstimator(c: Calibration, frameWidth: number) {
  const h = homography(c.image, c.road);
  return (history: Sample[]): Speed | null => {
    const last = history.at(-1);
    if (!h || !last) return null;
    // At low frame rates, reach further back until there are enough samples.
    const recent = history.filter(s => last.t - s.t <= MAX_WINDOW);
    const wanted = Math.max(recent.filter(s => last.t - s.t <= WINDOW).length, MIN_SAMPLES);
    const pts = recent.slice(-wanted).flatMap(s => {
      const p: Point = [s.x / frameWidth, s.y / frameWidth];
      const w = inside(c.image, p) ? project(h, p) : null;
      return w ? [{ t: s.t, X: w[0], Y: w[1] }] : [];
    });
    // The vehicle must still be inside the zone and have enough history there.
    if (pts.length < MIN_SAMPLES || pts.at(-1)!.t !== last.t) return null;
    const span = last.t - pts[0].t;
    if (span < MIN_SPAN) return null;

    const vx: number[] = [], vy: number[] = [];
    pts.forEach((a, i) => pts.slice(i + 1).forEach(b => {
      const dt = b.t - a.t;
      if (dt > 0) { vx.push((b.X - a.X) / dt); vy.push((b.Y - a.Y) / dt); }
    }));
    const u = median(vx), v = median(vy), kmh = Math.hypot(u, v) * 3.6;
    if (kmh > MAX_KMH) return null;

    // Typical distance (m) of samples from the fitted straight-line motion.
    const x0 = median(pts.map(p => p.X - u * p.t)), y0 = median(pts.map(p => p.Y - v * p.t));
    const error = median(pts.map(p => Math.hypot(p.X - x0 - u * p.t, p.Y - y0 - v * p.t)));
    const quality = error > 1.5 ? 'low' : error < 0.5 && pts.length >= 8 && span >= 1 ? 'high' : 'medium';
    return { kmh: kmh < STOPPED_KMH ? 0 : kmh, quality };
  };
}
