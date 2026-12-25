import { useState } from 'react';
import PerfSettings from '../components/PerfSettings';
import { button } from '../components/ui';
import { loadLimits, saveLimits } from '../services/storage/limits';

export default function Settings() {
  const [form, setForm] = useState(() => { const l = loadLimits(); return { limit: String(l.limit), tolerance: String(l.tolerance) }; });
  const [message, setMessage] = useState('');
  const limit = Number(form.limit), tolerance = Number(form.tolerance);
  const valid = limit >= 5 && limit <= 200 && form.tolerance !== '' && tolerance >= 0 && tolerance <= 30;
  return (
    <div className="space-y-4">
      {([['limit', 'Speed limit (km/h), 5 to 200'], ['tolerance', 'Tolerance (km/h), 0 to 30']] as const).map(([key, label]) =>
        <label key={key} className="block">{label}
          <input type="number" className="mt-1 block w-32 rounded-md border border-kerb bg-lane px-3 py-2" value={form[key]}
            onChange={e => { setMessage(''); setForm({ ...form, [key]: e.target.value }); }} />
        </label>)}
      <button className={button} disabled={!valid}
        onClick={() => setMessage(saveLimits({ limit, tolerance }) ? 'Settings saved.' : 'This browser blocked local storage.')}>Save settings</button>
      <p role="status">{message}</p>
      <PerfSettings />
    </div>
  );
}
