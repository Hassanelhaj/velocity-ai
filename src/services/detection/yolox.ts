import type { VehicleClass } from '../../types';

export const INPUT = 416;
const CLASSES: [number, VehicleClass][] = [[2, 'car'], [3, 'motorcycle'], [5, 'bus'], [7, 'truck']];
export interface Detection { box: [number, number, number, number]; vehicleClass: VehicleClass; confidence: number }

/** YOLOX 0.1.1 expects planar BGR in the 0-255 range. */
export function toTensor(rgba: Uint8ClampedArray) {
  const n = INPUT * INPUT, out = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    out[i] = rgba[i * 4 + 2]; out[n + i] = rgba[i * 4 + 1]; out[2 * n + i] = rgba[i * 4];
  }
  return out;
}

export function iou(a: Detection['box'], b: Detection['box']) {
  const w = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
  const h = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  return (w * h) / (a[2] * a[3] + b[2] * b[3] - w * h || 1);
}

/** Decodes [anchors, 85] output into source-pixel [x, y, w, h] boxes, then applies NMS. */
export function decode(data: Float32Array, scale: number, threshold: number, nms = 0.45) {
  const found: Detection[] = [];
  let row = 0;
  for (const stride of [8, 16, 32]) {
    const cells = INPUT / stride;
    for (let gy = 0; gy < cells; gy++) for (let gx = 0; gx < cells; gx++, row += 85) {
      let best = 0, vehicleClass: VehicleClass = 'car';
      for (const [id, name] of CLASSES)
        if (data[row + 5 + id] > best) { best = data[row + 5 + id]; vehicleClass = name; }
      const confidence = best * data[row + 4];
      if (confidence < threshold) continue;
      const w = Math.exp(data[row + 2]) * stride / scale, h = Math.exp(data[row + 3]) * stride / scale;
      const x = (data[row] + gx) * stride / scale - w / 2, y = (data[row + 1] + gy) * stride / scale - h / 2;
      found.push({ box: [x, y, w, h], vehicleClass, confidence });
    }
  }
  // Class-agnostic, so one vehicle isn't reported as both car and truck.
  found.sort((a, b) => b.confidence - a.confidence);
  return found.filter((d, i) => !found.slice(0, i).some(k => iou(k.box, d.box) > nms));
}
