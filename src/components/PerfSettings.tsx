import { useState } from 'react';
import { loadPerf, savePerf, type Perf } from '../services/storage/perf';
import { button } from './ui';

export default function PerfSettings() {
  const [perf, setPerf] = useState(loadPerf);
  const update = (p: Perf) => { setPerf(p); savePerf(p); };
  return (
    <fieldset className="mt-8 space-y-3 rounded-lg border border-kerb p-4">
      <legend className="px-1">Performance</legend>
      <label className="flex items-center gap-3">Detection rate limit
        <select className={button} value={perf.maxFps} onChange={e => update({ ...perf, maxFps: +e.target.value })}>
          {[0, 5, 10, 15].map(n => <option key={n} value={n}>{n ? `${n} FPS` : 'No limit'}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-3">Compute backend
        <select className={button} value={perf.backend} onChange={e => update({ ...perf, backend: e.target.value as Perf['backend'] })}>
          <option value="auto">Automatic</option><option value="wasm">WebAssembly only</option>
        </select>
      </label>
      <p className="text-sm text-muted">A backend change applies after reloading the page. Lower rates save power but weaken tracking.</p>
    </fieldset>
  );
}
