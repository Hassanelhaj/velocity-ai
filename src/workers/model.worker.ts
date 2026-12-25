import * as ort from 'onnxruntime-web/webgpu';
import { INPUT, decode, toTensor, type Detection } from '../services/detection/yolox';

export type Request = { url: string; backend: 'auto' | 'wasm' } | { id: number; frame: ImageBitmap; threshold: number };
export type Result = { id: number; frame: ImageBitmap; detections: Detection[]; ms: number } | { id: number; error: string };

let session: ort.InferenceSession;
const canvas = new OffscreenCanvas(INPUT, INPUT);
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

async function detect({ id, frame, threshold }: Extract<Request, { id: number }>) {
  try {
    const start = performance.now();
    const scale = Math.min(INPUT / frame.width, INPUT / frame.height);
    ctx.fillStyle = 'rgb(114,114,114)';
    ctx.fillRect(0, 0, INPUT, INPUT);
    ctx.drawImage(frame, 0, 0, frame.width * scale, frame.height * scale);
    const input = new ort.Tensor('float32', toTensor(ctx.getImageData(0, 0, INPUT, INPUT).data), [1, 3, INPUT, INPUT]);
    const out = await session.run({ [session.inputNames[0]]: input });
    const detections = decode(out[session.outputNames[0]].data as Float32Array, scale, threshold);
    self.postMessage({ id, frame, detections, ms: performance.now() - start } satisfies Result, { transfer: [frame] });
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) } satisfies Result);
  }
}

export type ModelState =
  | { status: 'idle' }
  | { status: 'loading'; progress: number | null }
  | { status: 'ready'; backend: 'webgpu' | 'wasm' }
  | { status: 'error'; message: string };

const post = (s: ModelState) => self.postMessage(s);

async function download(url: string) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Model download failed (HTTP ${res.status}).`);
  const total = Number(res.headers.get('content-length'));
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    post({ status: 'loading', progress: total ? Math.min(received / total, 1) : null });
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

// ORT sessions can't run concurrently, so frames are processed one at a time.
let queue = Promise.resolve();

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  if ('id' in data) { queue = queue.then(() => detect(data)); return; }
  const { url } = data;
  try {
    const model = await download(url);
    const backends = data.backend === 'auto' && 'gpu' in navigator ? (['webgpu', 'wasm'] as const) : (['wasm'] as const);
    let failure: unknown;
    for (const backend of backends) {
      try {
        session = await ort.InferenceSession.create(model, { executionProviders: [backend] });
        return post({ status: 'ready', backend });
      } catch (e) { failure = e; }
    }
    throw failure;
  } catch (e) {
    post({ status: 'error', message: e instanceof Error ? e.message : String(e) });
  }
};
