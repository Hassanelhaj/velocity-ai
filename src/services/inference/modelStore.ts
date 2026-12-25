import { useSyncExternalStore } from 'react';
import { loadPerf } from '../storage/perf';
import type { Request, Result, ModelState } from '../../workers/model.worker';

let state: ModelState = { status: 'idle' };
let worker: Worker | undefined;
const pending = new Map<number, (r: Result) => void>();
let nextId = 0;
const listeners = new Set<() => void>();

function set(next: ModelState) {
  state = next;
  listeners.forEach(l => l());
}

export function loadModel() {
  if (state.status === 'loading' || state.status === 'ready') return;
  worker?.terminate();
  worker = new Worker(new URL('../../workers/model.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<ModelState | Result>) => {
    if ('status' in data) return set(data);
    pending.get(data.id)?.(data);
    pending.delete(data.id);
  };
  worker.onerror = () => {
    set({ status: 'error', message: 'The model worker crashed.' });
    pending.forEach((done, id) => done({ id, error: 'The model worker crashed.' }));
    pending.clear();
  };
  set({ status: 'loading', progress: null });
  const url = new URL(`${import.meta.env.BASE_URL}models/yolox_tiny.onnx`, document.baseURI).href;
  worker.postMessage({ url, backend: loadPerf().backend } satisfies Request);
}

export function detect(frame: ImageBitmap, threshold: number) {
  return new Promise<Result>(resolve => {
    const id = ++nextId;
    pending.set(id, resolve);
    worker!.postMessage({ id, frame, threshold } satisfies Request, [frame]);
  });
}

export const useModel = () => useSyncExternalStore(
  l => { listeners.add(l); return () => { listeners.delete(l); }; },
  () => state,
);
