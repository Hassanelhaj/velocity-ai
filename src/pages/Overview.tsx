import { summarize } from '../services/analytics/records';
import { useRecords } from '../services/storage/records';
const stats = ['Vehicles detected', 'Average speed (km/h)', 'Maximum speed (km/h)', 'Violations'];
const steps = ['Upload a traffic video', 'Calibrate the road', 'Start vehicle detection',
  'Monitor speed estimates', 'Review analytics', 'Export results'];

export default function Overview() {
  const { records, latest } = useRecords();
  const s = summarize(records.filter(r => r.session === latest));
  const values = [s.total || null, s.average, s.maximum, s.total ? s.violations : null];
  return (
    <div className="space-y-8">
      <p className="text-muted">Intelligent Traffic Monitoring &amp; Speed Analytics.</p>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-kerb bg-kerb lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s} className="flex flex-col-reverse bg-lane p-4">
            <dt className="text-sm text-muted">{s}</dt>
            <dd className="text-4xl tabular-nums">{values[i] === null ? '–' : Math.round(values[i]!)}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h2 className="mb-3 text-xl">How a session works</h2>
        <ol className="list-inside list-decimal space-y-2 text-muted marker:text-signal">
          {steps.map(s => <li key={s}>{s}</li>)}
        </ol>
      </section>
      <p className="border-l-2 border-signal pl-3 text-sm text-muted">
        Privacy: video stays on your device. Nothing is uploaded.
      </p>
    </div>
  );
}
