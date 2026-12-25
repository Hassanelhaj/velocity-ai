import { loadModel, useModel } from '../services/inference/modelStore';
import { button } from './ui';

export default function ModelStatus() {
  const m = useModel();
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-kerb bg-lane p-4">
      <p className="mr-auto">
        {m.status === 'idle' && 'Detection model not loaded'}
        {m.status === 'loading' && `Loading model ${m.progress === null ? '' : `${Math.round(m.progress * 100)}%`}`}
        {m.status === 'ready' && `Model ready (${m.backend === 'webgpu' ? 'WebGPU' : 'WebAssembly'})`}
        {m.status === 'error' && `Model failed to load: ${m.message}`}
      </p>
      {(m.status === 'idle' || m.status === 'error') &&
        <button className={button} onClick={loadModel}>{m.status === 'error' ? 'Retry' : 'Load model'}</button>}
      {m.status === 'loading' && <progress className="h-2 w-full accent-signal" value={m.progress ?? undefined} />}
    </div>
  );
}
