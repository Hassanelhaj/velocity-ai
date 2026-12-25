export interface Perf { maxFps: number; backend: 'auto' | 'wasm' }
const KEY = 'velocity.perf', DEFAULTS: Perf = { maxFps: 0, backend: 'auto' };
export function loadPerf(): Perf {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULTS; }
}
export function savePerf(p: Perf) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked: keep for this view only */ } }
