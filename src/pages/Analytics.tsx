import { useState, type ReactElement } from 'react';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { button } from '../components/ui';
import { summarize } from '../services/analytics/records';
import { useRecords } from '../services/storage/records';

export default function Analytics() {
  const { records, latest, error } = useRecords();
  const [picked, setPicked] = useState(0);
  const session = picked || latest;
  const r = records.filter(v => v.session === session);
  if (!r.length) return <p className="text-muted">{error || 'No data yet. Run detection on a video first.'}</p>;
  const s = summarize(r), f = (v: number | null, unit = '') => v === null ? '–' : `${v.toFixed(1)}${unit}`;
  const speeds = r.flatMap(v => v.avg === null ? [] : [{ t: v.first, kmh: Math.round(v.avg) }]).sort((a, b) => a.t - b.t);
  const bins = Array.from({ length: speeds.length ? Math.floor(Math.max(...speeds.map(v => v.kmh)) / 10) + 1 : 0 },
    (_, i) => ({ name: `${i * 10}`, vehicles: speeds.filter(v => Math.floor(v.kmh / 10) === i).length }));
  const types = ['car', 'motorcycle', 'bus', 'truck'].map(name => {
    const own = r.filter(v => v.type === name), over = own.filter(v => v.violation).length;
    return { name, within: own.length - over, violations: over };
  });
  const timeline = Array.from({ length: Math.floor(Math.max(...r.map(v => v.first)) / 10) + 1 },
    (_, i) => ({ name: `${i * 10}s`, vehicles: r.filter(v => Math.floor(v.first / 10) === i).length }));

  const chart = (title: string, node: ReactElement) => <section className="rounded-lg border border-kerb bg-lane p-3">
    <h2 className="mb-2">{title}</h2><ResponsiveContainer height={220}>{node}</ResponsiveContainer></section>;
  const tip = <Tooltip contentStyle={{ background: '#15181c' }} cursor={false} />;

  return (
    <div className="space-y-4">
      <select aria-label="Session" className={button} value={session} onChange={e => setPicked(+e.target.value)}>
        {[...new Set(records.map(v => v.session))].sort((a, b) => b - a).map(v => <option key={v} value={v}>{new Date(v).toLocaleString()}</option>)}
      </select>
      <p>{s.total} vehicles, {f(s.perMinute)} per minute. Average {f(s.average, ' km/h')}, maximum {f(s.maximum, ' km/h')}. {s.violations} violations ({f(s.violationPct, '%')} of measured vehicles).</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {chart('Speed distribution (km/h)', <BarChart data={bins}><XAxis dataKey="name" /><YAxis width={30} allowDecimals={false} />{tip}<Bar dataKey="vehicles" fill="#ffc531" /></BarChart>)}
        {chart('Categories and violations', <BarChart data={types}><XAxis dataKey="name" /><YAxis width={30} allowDecimals={false} />{tip}<Bar dataKey="within" stackId="a" fill="#5ad19a" /><Bar dataKey="violations" stackId="a" fill="#ff6b6b" /></BarChart>)}
        {chart('New vehicles per 10 s', <LineChart data={timeline}><XAxis dataKey="name" /><YAxis width={30} allowDecimals={false} />{tip}<Line dataKey="vehicles" stroke="#ffc531" /></LineChart>)}
        {chart('Speed by time first seen', <ScatterChart><XAxis dataKey="t" type="number" unit="s" /><YAxis dataKey="kmh" width={40} />{tip}<Scatter data={speeds} fill="#ffc531" /></ScatterChart>)}
      </div>
    </div>
  );
}
