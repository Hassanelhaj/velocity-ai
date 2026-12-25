import { useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { button } from '../components/ui';
import { toCsv, type VehicleRecord } from '../services/analytics/records';
import { clearRecords, useRecords } from '../services/storage/records';

const columns = [['id', 'ID'], ['type', 'Type'], ['first', 'First (s)'], ['last', 'Last (s)'], ['avg', 'Avg km/h'],
  ['max', 'Max km/h'], ['distance', 'Distance (m)'], ['violation', 'Violation'], ['quality', 'Confidence']] as const;
const show = (v: unknown) => v === null ? '–' : typeof v === 'number' ? Math.round(v * 10) / 10 : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v);

export default function Records() {
  const { records, error, reload } = useRecords();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: keyof VehicleRecord; dir: 1 | -1 }>({ key: 'session', dir: -1 });
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<VehicleRecord>();
  const [confirming, setConfirming] = useState(false);

  const q = query.trim().toLowerCase();
  const rows = records.filter(r => `#${r.id} ${r.type} ${r.quality} ${r.violation ? 'violation overspeed' : ''}`.includes(q))
    .sort((a, b) => sort.dir * ((a[sort.key] ?? -1) > (b[sort.key] ?? -1) ? 1 : -1));
  const pages = Math.max(1, Math.ceil(rows.length / 10)), at = Math.min(page, pages - 1);

  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'velocity-records.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-over">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <input className="rounded-md border border-kerb bg-lane px-3 py-2" placeholder="Search type, #ID, violation" aria-label="Search records"
          value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} />
        <select aria-label="Sort records" className={`${button} md:hidden`} value={sort.key} onChange={e => setSort({ key: e.target.value as keyof VehicleRecord, dir: -1 })}>
          <option value="session">Newest first</option>
          {columns.map(([key, label]) => <option key={key} value={key}>Sort: {label}</option>)}
        </select>
        <button className={button} disabled={!rows.length} onClick={download}>Export CSV</button>
        <button className={button} disabled={!records.length} onClick={async () => {
          if (!confirming) return setConfirming(true);
          await clearRecords(); setConfirming(false); setSelected(undefined); reload();
        }}>{confirming ? 'Confirm: delete all records' : 'Clear records'}</button>
      </div>
      <div className="overflow-x-auto">
        <table className="stack w-full text-left text-sm tabular-nums [&_td]:p-2 [&_th]:p-2">
          <thead><tr>{columns.map(([key, label]) => <th key={key}>
            <button className="text-muted hover:text-paint" onClick={() => setSort({ key, dir: sort.key === key && sort.dir === 1 ? -1 : 1 })}>{label}</button>
          </th>)}</tr></thead>
          <tbody>{rows.slice(at * 10, at * 10 + 10).map(r => <tr key={r.key} className={`border-t border-kerb ${r.violation ? 'text-over' : ''}`}>
            {columns.map(([key, name]) => <td key={key} data-label={name}>{key === 'id'
              ? <button className="underline" onClick={() => setSelected(r)} aria-label={`History of vehicle ${r.id}`}>{r.id}</button>
              : show(r[key])}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      {!rows.length && <p className="text-muted">No records. Run detection on a video to create them.</p>}
      {pages > 1 && <div className="flex items-center gap-3">
        <button className={button} disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
        <span>Page {at + 1} of {pages}</span>
        <button className={button} disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</button>
      </div>}
      {selected && <section>
        <h2 className="mb-2 text-xl">Vehicle {selected.id}, speed history</h2>
        {selected.samples.length ? <ResponsiveContainer height={220}>
          <LineChart data={selected.samples}>
            <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tickFormatter={t => `${t.toFixed(1)}s`} />
            <YAxis width={40} unit="" /><Tooltip contentStyle={{ background: '#1d2127' }} />
            <Line dataKey="kmh" name="km/h" stroke="#ffc531" dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer> : <p className="text-muted">No speed was measured for this vehicle.</p>}
      </section>}
    </div>
  );
}
