import type { Track, VehicleClass } from '../../types';
import { iou, type Detection } from '../detection/yolox';

const MIN_IOU = 0.2, LOW = 0.1, MAX_LOST = 1.5, CONFIRM_HITS = 3, MAX_HISTORY = 300;

/**
 * ByteTrack-style two-stage association. Simplified from the paper:
 * constant-velocity prediction (no Kalman filter) and greedy matching (no Hungarian).
 */
export class Tracker {
  tracks: Track[] = [];
  readonly counts: Record<VehicleClass, number> = { car: 0, motorcycle: 0, bus: 0, truck: 0 };
  private nextId = 1;
  private time = -1;

  update(detections: Detection[], t: number, high: number): Track[] {
    if (t < this.time) this.tracks = []; // seek backwards or restart
    const previous = this.time;
    this.time = t;
    // Unconfirmed tracks must be seen in consecutive processed frames.
    this.tracks = this.tracks.filter(k => t - k.lastSeen <= MAX_LOST && (k.confirmed || k.lastSeen === previous));

    const free = new Set(this.tracks);
    const match = (pool: Detection[]) => {
      const pairs = [...free].flatMap(track => pool.map(det => ({ track, det, score: iou(predict(track, t), det.box) })))
        .filter(p => p.score >= MIN_IOU).sort((a, b) => b.score - a.score);
      const used = new Set<Detection>();
      for (const { track, det } of pairs) {
        if (!free.has(track) || used.has(det)) continue;
        this.apply(track, det, t);
        free.delete(track); used.add(det);
      }
      return pool.filter(d => !used.has(d));
    };

    const unmatched = match(detections.filter(d => d.confidence >= high));
    // Second pass: weak boxes (often occluded vehicles) may only extend recently seen tracks.
    for (const k of free) if (!k.confirmed || k.lastSeen !== previous) free.delete(k);
    match(detections.filter(d => d.confidence < high && d.confidence >= Math.min(LOW, high)));

    for (const det of unmatched) {
      const track: Track = {
        id: this.nextId++, vehicleClass: det.vehicleClass, box: det.box, confidence: det.confidence,
        firstSeen: t, lastSeen: t, history: [], velocity: [0, 0], votes: {}, hits: 0, confirmed: false,
      };
      this.apply(track, det, t);
      this.tracks.push(track);
    }
    return this.tracks.filter(k => k.confirmed && k.lastSeen === t);
  }

  private apply(k: Track, d: Detection, t: number) {
    const dt = t - k.lastSeen;
    if (dt > 0) k.velocity = k.velocity.map((v, i) => {
      const now = (center(d.box)[i] - center(k.box)[i]) / dt;
      return k.hits === 1 ? now : 0.6 * now + 0.4 * v;
    }) as [number, number];
    k.box = d.box; k.confidence = d.confidence; k.lastSeen = t; k.hits++;
    k.votes[d.vehicleClass] = (k.votes[d.vehicleClass] ?? 0) + d.confidence;
    const winner = (Object.keys(k.votes) as VehicleClass[]).sort((a, b) => k.votes[b]! - k.votes[a]!)[0];
    if (k.confirmed && winner !== k.vehicleClass) { this.counts[k.vehicleClass]--; this.counts[winner]++; }
    k.vehicleClass = winner;
    if (!k.confirmed && k.hits >= CONFIRM_HITS) { k.confirmed = true; this.counts[winner]++; }
    // Bottom-center approximates the road contact point used for speed later.
    k.history.push({ t, x: d.box[0] + d.box[2] / 2, y: d.box[1] + d.box[3] });
    if (k.history.length > MAX_HISTORY) k.history.shift();
  }
}

const center = ([x, y, w, h]: Detection['box']) => [x + w / 2, y + h / 2];

function predict(k: Track, t: number): Detection['box'] {
  const [x, y, w, h] = k.box, dt = t - k.lastSeen;
  return [x + k.velocity[0] * dt, y + k.velocity[1] * dt, w, h];
}
