import { useState } from 'react';
import { STATUS_LABEL, type Limits, type Status } from '../services/speed/violation';
import type { Track } from '../types';
import { button } from './ui';

export default function SpeedTable({ tracks, limits }: { tracks: Track[]; limits: Limits }) {
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const rows = tracks.filter(k => (!type || k.vehicleClass === type) && (!status || k.status === status));
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <select aria-label="Vehicle type" className={button} value={type} onChange={e => setType(e.target.value)}>
          <option value="">All vehicles</option>
          {['car', 'motorcycle', 'bus', 'truck'].map(c => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Status" className={button} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {(Object.keys(STATUS_LABEL) as Status[]).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="stack w-full text-left text-sm tabular-nums [&_td]:p-2 [&_th]:p-2">
          <thead className="text-muted"><tr>{['ID', 'Type', 'Speed', 'Limit', 'Excess', 'Status'].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map(k => {
            const limit = k.violation?.limit ?? limits.limit;
            const kmh = k.violation?.kmh ?? k.lastKmh;
            return <tr key={k.id} className={`border-t border-kerb ${k.violation ? 'text-over' : ''}`}>
              <td data-label="ID">{k.id}</td><td data-label="Type">{k.vehicleClass}</td>
              <td data-label="Speed">{kmh === undefined ? '–' : Math.round(kmh)}</td><td data-label="Limit">{limit}</td>
              <td data-label="Excess">{k.violation ? Math.round(k.violation.kmh - limit) : '–'}</td>
              <td data-label="Status">{STATUS_LABEL[k.status ?? 'insufficient']}</td>
            </tr>;
          })}</tbody>
        </table>
        {!rows.length && <p className="p-2 text-muted">No matching vehicles yet.</p>}
      </div>
    </section>
  );
}
