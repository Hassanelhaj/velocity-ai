import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { detect, useModel } from '../services/inference/modelStore';
import { Tracker } from '../services/tracking/tracker';
import { createEstimator } from '../services/speed/estimate';
import { loadCalibration } from '../services/storage/calibration';
import { assess } from '../services/speed/violation';
import { loadLimits } from '../services/storage/limits';
import SpeedTable from './SpeedTable';
import { accumulate, toRecord } from '../services/analytics/records';
import { putRecords } from '../services/storage/records';
import { annotate, LAYERS, type Layers } from '../services/video/annotate';
import { useRecorder } from './useRecorder';
import { button } from './ui';
import { loadPerf } from '../services/storage/perf';
import type { Track } from '../types';

interface Props { video: RefObject<HTMLVideoElement | null>; active: boolean; children: ReactNode; speeds?: boolean; controls?: ReactNode }

export default function Detector({ video, active, children, speeds = false, controls }: Props) {
  const ready = useModel().status === 'ready';
  const canvas = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [threshold, setThreshold] = useState(0.35);
  const [stats, setStats] = useState<{ visible: number; ms: number; fps: number }>();
  const [error, setError] = useState('');
  const [calibration] = useState(loadCalibration);
  const [measure, setMeasure] = useState(false);
  const [limits] = useState(loadLimits);
  const log = useRef(new Map<number, Track>()); // every vehicle measured this session
  const lastTime = useRef(0);
  const session = useRef(Date.now());
  const [layers, setLayers] = useState<Layers>({ boxes: true, ids: true, speeds: true, confidence: false, trails: true, zone: true });
  const shown = useRef(layers); // read by the frame loop without restarting it
  shown.current = layers;
  const tracker = useRef(new Tracker());
  const running = enabled && ready && active;

  useEffect(() => {
    if (!running) return;
    const v = video.current;
    if (!v) return;
    if (!('requestVideoFrameCallback' in v)) {
      setError('This browser lacks precise video frame timing. Update it and try again.');
      return setEnabled(false);
    }
    let cancelled = false, handle = 0, lastDone = 0, lastSave = 0, lastStart = 0;
    const { maxFps } = loadPerf();
    const save = () => {
      if (log.current.size) putRecords([...log.current.values()].map(k => toRecord(k, session.current, speeds ? 'video' : 'camera')))
        .catch(() => setError('Records could not be saved in this browser.'));
    };
    let estimate: ReturnType<typeof createEstimator> | null = null;
    // Each frame is grabbed with its own media timestamp; frames arriving while busy are skipped.
    async function onFrame(_: number, { mediaTime }: VideoFrameCallbackMetadata) {
      if (maxFps && performance.now() - lastStart < 1000 / maxFps) { handle = v!.requestVideoFrameCallback(onFrame); return; }
      lastStart = performance.now();
      try {
        const result = await detect(await createImageBitmap(v!), 0.1);
        if (cancelled) { if ('frame' in result) result.frame.close(); return; }
        if ('error' in result) throw new Error(result.error);
        const { frame } = result;
        const fits = calibration && Math.abs(calibration.aspect - frame.width / frame.height) < 0.01;
        if (measure && !fits) throw new Error('The saved calibration doesn’t match this video’s frame shape.');
        if (measure) estimate ??= createEstimator(calibration!, frame.width);
        const tracks = tracker.current.update(result.detections, mediaTime, threshold);
        if (mediaTime < lastTime.current) { save(); log.current.clear(); session.current = Date.now(); } // rewound or restarted
        lastTime.current = mediaTime;
        for (const k of tracks) {
          k.speed = estimate?.(k.history);
          if (measure) assess(k, mediaTime, limits);
          accumulate(k, mediaTime);
          log.current.set(k.id, k);
        }
        annotate(canvas.current!, frame, tracks, shown.current, measure, measure ? calibration!.image : undefined);
        const now = performance.now();
        if (now - lastSave > 2000) { save(); lastSave = now; }
        setStats({ visible: tracks.length, ms: result.ms, fps: lastDone ? 1000 / (now - lastDone) : 0 });
        lastDone = now;
        handle = v!.requestVideoFrameCallback(onFrame);
      } catch (e) {
        if (!cancelled) { setError((e as Error).message); setEnabled(false); }
      }
    }
    handle = v.requestVideoFrameCallback(onFrame);
    return () => { cancelled = true; v.cancelVideoFrameCallback(handle); save(); setStats(undefined); };
  }, [running, threshold, video, measure, calibration, limits, speeds]);

  const recorder = useRecorder(canvas, video, running);

  return (
    <div className="space-y-3">
      <div className="relative">
        {children}
        {/* Shows the exact analyzed frame, so boxes never drift from vehicles. */}
        <canvas ref={canvas} className={`pointer-events-none absolute inset-0 size-full object-contain ${running && stats ? '' : 'hidden'}`} />
      </div>
      {controls}
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="size-4 accent-signal" checked={enabled} disabled={!ready}
            onChange={e => { setError(''); setEnabled(e.target.checked); }} />
          Detect vehicles
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          Min confidence {Math.round(threshold * 100)}%
          <input type="range" min="0.1" max="0.9" step="0.05" className="accent-signal" value={threshold}
            onChange={e => setThreshold(Number(e.target.value))} />
        </label>
      </div>
      <fieldset className="flex flex-wrap gap-x-4 text-sm [&_label]:min-h-10">
        <legend className="sr-only">Overlay layers</legend>
        {(Object.keys(LAYERS) as (keyof Layers)[]).map(k => <label key={k} className="flex items-center gap-1">
          <input type="checkbox" className="accent-signal" checked={layers[k]} onChange={e => setLayers({ ...layers, [k]: e.target.checked })} />{LAYERS[k]}
        </label>)}
      </fieldset>
      {recorder.supported
        ? <div className="flex flex-wrap items-center gap-3">
            <button className={button} disabled={!recorder.recording && !(running && stats)} onClick={recorder.recording ? recorder.stop : recorder.start}>
              {recorder.recording ? 'Stop and download' : 'Record annotated video'}
            </button>
            <p className="text-sm text-muted">Records in real time at processing speed, without audio.</p>
          </div>
        : <p className="text-sm text-muted">This browser can’t record annotated video.</p>}
      {speeds && (calibration
        ? <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-signal" checked={measure} onChange={e => { setError(''); setMeasure(e.target.checked); }} />
            Estimate speed (same camera position as my saved calibration)
          </label>
        : <p className="text-sm text-muted"><a className="underline" href="#calibration">Calibrate the road</a> to estimate speed.</p>)}
      {measure && <SpeedTable tracks={[...log.current.values()]} limits={limits} />}
      {error && <p role="alert" className="text-signal">Detection failed: {error}</p>}
      {stats && <p className="text-sm text-muted tabular-nums">
        Tracked now: {stats.visible}. Unique vehicles: {Object.entries(tracker.current.counts).map(([c, n]) => `${c} ${n}`).join(', ')}.
        {' '}{stats.ms.toFixed(0)} ms{stats.fps > 0 && `, ${stats.fps.toFixed(1)} FPS`}
      </p>}
    </div>
  );
}

