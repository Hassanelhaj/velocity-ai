import { useState } from 'react';
import { button } from './ui';

export default function Guide() {
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem('velocity.guided'); } catch { return true; } });
  if (!open) return null;
  return (
    <dialog ref={d => { if (d && !d.open) d.showModal(); }} onClose={() => { try { localStorage.setItem('velocity.guided', '1'); } catch { /* shown again next visit */ } setOpen(false); }}
      className="m-auto max-w-md rounded-lg border border-kerb bg-lane p-6 text-paint backdrop:bg-black/70">
      <h2 className="text-xl">Measure your first road</h2>
      <ol className="my-4 list-inside list-decimal space-y-1 text-muted">
        {['Calibrate the road with four points and real distances', 'Upload the traffic video under Video Analysis', 'Load the model and start detection',
          'Turn on speed estimation and press play', 'Review analytics and records', 'Export the CSV or an annotated video'].map(s => <li key={s}>{s}</li>)}
      </ol>
      <p className="mb-4 text-sm text-muted">Video stays on your device. Speeds are estimates and have not been independently validated.</p>
      <form method="dialog"><button className={button} autoFocus>Get started</button></form>
    </dialog>
  );
}
