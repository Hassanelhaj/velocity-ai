import type { Point } from '../calibration/homography';
import type { Track } from '../../types';

export const LAYERS = { boxes: 'Boxes', ids: 'IDs', speeds: 'Speeds', confidence: 'Confidence', trails: 'Trails', zone: 'Road zone' };
export type Layers = Record<keyof typeof LAYERS, boolean>;
const COLORS = { normal: '#5ad19a', approaching: '#ffc531', overspeed: '#ff6b6b', insufficient: '#98a1ad' };

export function label(k: Track, layers: Layers, measure: boolean) {
  const reading = !k.speed ? 'measuring' : k.speed.quality === 'low' ? 'uncertain'
    : `${k.speed.quality === 'medium' ? '~' : ''}${Math.round(k.speed.kmh)} km/h`;
  return [layers.ids && `#${k.id} ${k.vehicleClass}`, layers.speeds && measure && reading,
    layers.confidence && `${Math.round(k.confidence * 100)}%`, k.status === 'overspeed' && 'OVER'].filter(Boolean).join(' ');
}

/** Draws the analyzed frame plus overlays. `zone` holds calibration points as fractions of width. */
export function annotate(canvas: HTMLCanvasElement, frame: ImageBitmap, tracks: Track[], layers: Layers, measure: boolean, zone?: Point[]) {
  if (canvas.width !== frame.width || canvas.height !== frame.height) { canvas.width = frame.width; canvas.height = frame.height; }
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(frame, 0, 0);
  frame.close();
  // Keep labels at least 11 CSS px when the frame is scaled down on a small screen.
  const scale = canvas.clientWidth ? canvas.width / canvas.clientWidth : 1;
  const size = Math.max(12, canvas.width / 60, 11 * scale);
  ctx.font = `${size}px sans-serif`; ctx.lineWidth = size / 6; ctx.textBaseline = 'top';
  if (layers.zone && zone) {
    const pts = zone.map(([x, y]) => [x * canvas.width, y * canvas.width]);
    ctx.strokeStyle = ctx.fillStyle = '#ffffff';
    ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.stroke();
    pts.forEach(([x, y], i) => ctx.fillText(String(i + 1), x + 4, y + 4));
  }
  for (const k of tracks) {
    const [x, y, w, h] = k.box;
    ctx.strokeStyle = ctx.fillStyle = measure ? COLORS[k.status ?? 'insufficient'] : '#ffc531';
    if (layers.boxes) ctx.strokeRect(x, y, w, h);
    if (layers.trails) { ctx.beginPath(); k.history.slice(-30).forEach(p => ctx.lineTo(p.x, p.y)); ctx.stroke(); }
    const text = label(k, layers, measure);
    if (!text) continue;
    ctx.fillRect(x, y - size * 1.3, ctx.measureText(text).width + 8, size * 1.3);
    ctx.fillStyle = '#15181c';
    ctx.fillText(text, x + 4, y - size * 1.15);
  }
}
