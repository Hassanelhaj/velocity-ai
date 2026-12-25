import type { Track } from '../../types';

export interface VehicleRecord {
  key: string; session: number; source: 'video' | 'camera'; id: number; type: Track['vehicleClass'];
  first: number; last: number; avg: number | null; max: number | null; distance: number | null;
  violation: boolean; quality: string; samples: { t: number; kmh: number }[];
}

/** Adds the current reading; distance is speed integrated over consecutive readings. */
export function accumulate(k: Track, t: number) {
  const m = (k.stats ??= { distance: 0, time: 0, max: 0, samples: [] });
  const s = k.speed && k.speed.quality !== 'low' ? k.speed : null;
  if (!s) { m.lastT = undefined; return; }
  const dt = m.lastT === undefined ? 0 : t - m.lastT;
  if (dt > 0 && dt < 1) { m.distance += (s.kmh / 3.6) * dt; m.time += dt; }
  m.lastT = t; m.max = Math.max(m.max, s.kmh); m.quality = s.quality;
  m.samples = [...m.samples.slice(-299), { t, kmh: s.kmh }];
}

export function toRecord(k: Track, session: number, source: VehicleRecord['source']): VehicleRecord {
  const m = k.stats!, measured = m.samples.length > 0;
  return {
    key: `${session}-${k.id}`, session, source, id: k.id, type: k.vehicleClass, first: k.firstSeen, last: k.lastSeen,
    avg: m.time > 0 ? (m.distance / m.time) * 3.6 : m.samples[0]?.kmh ?? null,
    max: measured ? m.max : null, distance: measured ? m.distance : null,
    violation: !!k.violation, quality: m.quality ?? 'insufficient', samples: m.samples,
  };
}

export function summarize(r: VehicleRecord[]) {
  const speeds = r.flatMap(v => (v.avg === null ? [] : [v.avg]));
  const violations = r.filter(v => v.violation).length;
  const span = r.length ? Math.max(...r.map(v => v.last)) - Math.min(...r.map(v => v.first)) : 0;
  return {
    total: r.length, violations,
    violationPct: speeds.length ? (violations / speeds.length) * 100 : null,
    average: speeds.length ? speeds.reduce((a, b) => a + b, 0) / speeds.length : null,
    maximum: speeds.length ? Math.max(...r.map(v => v.max ?? 0)) : null,
    perMinute: span > 0 ? (r.length / span) * 60 : null,
  };
}

export function toCsv(r: VehicleRecord[]) {
  const n = (v: number | null) => (v === null ? '' : v.toFixed(2));
  const head = 'session,source,id,type,first_s,last_s,avg_kmh,max_kmh,distance_m,violation,confidence';
  return [head, ...r.map(v => [new Date(v.session).toISOString(), v.source, v.id, v.type, n(v.first), n(v.last),
    n(v.avg), n(v.max), n(v.distance), v.violation ? 'yes' : 'no', v.quality].join(','))].join('\r\n');
}
