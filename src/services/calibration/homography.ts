export type Point = [number, number];

/** True when the four points, in order, form a non-degenerate convex quadrilateral. */
export function isConvexQuad(p: Point[]) {
  if (p.length !== 4) return false;
  const span = Math.max(...p.flatMap(a => p.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))));
  const turns = p.map((a, i) => {
    const b = p[(i + 1) % 4], c = p[(i + 2) % 4];
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  });
  const min = span * span * 1e-4;
  return turns.every(t => t > min) || turns.every(t => t < -min);
}

/** Solves the 3x3 matrix (h33 = 1) mapping four image points to road-plane metres. */
export function homography(from: Point[], to: Point[]): number[] | null {
  if (!isConvexQuad(from) || !isConvexQuad(to)) return null;
  // Solve around the quad's centre, so w = 1 there and stays positive across the visible road.
  const cx = from.reduce((s, p) => s + p[0], 0) / 4, cy = from.reduce((s, p) => s + p[1], 0) / 4;
  const m = from.flatMap(([px, py], i) => {
    const x = px - cx, y = py - cy;
    const [X, Y] = to[i];
    return [[x, y, 1, 0, 0, 0, -X * x, -X * y, X], [0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]];
  });
  for (let c = 0; c < 8; c++) {
    let pivot = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r;
    if (Math.abs(m[pivot][c]) < 1e-10) return null;
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let r = 0; r < 8; r++) if (r !== c) {
      const f = m[r][c] / m[c][c];
      for (let k = c; k < 9; k++) m[r][k] -= f * m[c][k];
    }
  }
  const [a, b, c, d, e, f, g, k] = m.map((row, i) => row[8] / row[i]);
  return [a, b, c - a * cx - b * cy, d, e, f - d * cx - e * cy, g, k, 1 - g * cx - k * cy];
}

/** Returns null for points at or beyond the horizon. */
export function project(h: number[], [x, y]: Point): Point | null {
  const w = h[6] * x + h[7] * y + h[8];
  if (w <= 1e-9) return null;
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}
