import { useEffect, useState, type MouseEvent } from 'react';
import { button } from '../components/ui';
import { homography, project, type Point } from '../services/calibration/homography';
import { loadCalibration, saveCalibration } from '../services/storage/calibration';

const field = 'w-24 rounded-md border border-kerb bg-asphalt px-2 py-1';
const empty = () => Array.from({ length: 4 }, () => ['', '']);

export default function Calibration() {
  const [saved] = useState(loadCalibration);
  const [src, setSrc] = useState('');
  const [size, setSize] = useState<{ w: number; h: number; duration: number }>();
  const [points, setPoints] = useState<Point[]>(saved?.image ?? []);
  const [road, setRoad] = useState<string[][]>(saved ? saved.road.map(p => p.map(String)) : empty);
  const [rect, setRect] = useState(['', '']);
  const [probe, setProbe] = useState<Point[]>([]);
  const [measuring, setMeasuring] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

  const world = road.every(p => p.every(v => v.trim() && Number.isFinite(+v))) ? road.map(p => [+p[0], +p[1]] as Point) : null;
  const h = world && points.length === 4 ? homography(points, world) : null;
  const ends = h ? probe.map(p => project(h, p)) : [];
  const distance = ends[0] && ends[1] ? Math.hypot(ends[0][0] - ends[1][0], ends[0][1] - ends[1][1]) : null;
  const mismatch = saved && size && Math.abs(saved.aspect - size.w / size.h) > 0.01;

  const locate = (e: MouseEvent<Element>, svg: SVGSVGElement): Point => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    return [Math.min(Math.max(p.x, 0), size!.w) / size!.w, Math.min(Math.max(p.y, 0), size!.h) / size!.w];
  };

  function click(e: MouseEvent<SVGSVGElement>) {
    if ((e.target as Element).hasAttribute('data-handle')) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    if (p.x < 0 || p.y < 0 || p.x > size!.w || p.y > size!.h) return;
    const point: Point = [p.x / size!.w, p.y / size!.w];
    setMessage('');
    if (measuring) setProbe(a => a.length === 2 ? [point] : [...a, point]);
    else if (points.length < 4) setPoints([...points, point]);
  }
  const fillRect = () => {
    const [w, l] = rect;
    if (+w > 0 && +l > 0) setRoad([['0', l], [w, l], [w, '0'], ['0', '0']]);
  };
  const save = () => setMessage(saveCalibration({ image: points, road: world!, aspect: size!.w / size!.h })
    ? 'Calibration saved on this device.' : 'This browser blocked local storage, so nothing was saved.');
  const px = (p: Point) => `${p[0] * size!.w},${p[1] * size!.w}`;

  return (
    <div className="space-y-4">
      <p className="text-muted">Click four road points in order: far left, far right, near right, near left. Drag a point to adjust it.</p>
      <label className={`${button} inline-block cursor-pointer focus-within:border-signal`}>
        Choose video
        <input type="file" accept="video/*" className="sr-only" onChange={e => {
          const f = e.target.files?.[0];
          if (f) { setSize(undefined); setProbe([]); setMessage(''); setSrc(URL.createObjectURL(f)); }
        }} />
      </label>
      {src && <div className="relative">
        <video src={src} muted playsInline preload="auto" className="block w-full rounded-lg bg-black"
          onLoadedMetadata={e => {
            const v = e.currentTarget;
            setSize({ w: v.videoWidth, h: v.videoHeight, duration: v.duration });
            v.currentTime = 0.01;
          }}
          onError={() => { setSrc(''); setMessage('This video could not be decoded.'); }} />
        {size && <svg viewBox={`0 0 ${size.w} ${size.h}`} onClick={click} role="img" aria-label="Calibration points"
          className="absolute inset-0 size-full cursor-crosshair touch-none">
          {points.length > 1 && <polygon points={points.map(px).join(' ')} fill="#ffc53122" stroke="#ffc531" strokeWidth={size.w / 400} />}
          {probe.length === 2 && <polyline points={probe.map(px).join(' ')} stroke="#fff" strokeWidth={size.w / 400} />}
          {[...points, ...probe].map((p, i) => <g key={i} transform={`translate(${px(p)})`}>
            <circle r={size.w / 150} fill={i < points.length ? '#ffc531' : '#fff'} />
            {i < points.length && <text y={-size.w / 80} fill="#fff" fontSize={size.w / 22} textAnchor="middle">{i + 1}</text>}
            {i < points.length && <circle data-handle r={size.w / 22} fill="transparent" className="cursor-move"
              onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={e => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const next = locate(e, e.currentTarget.ownerSVGElement!);
                setPoints(all => all.map((q, j) => j === i ? next : q));
              }} />}
          </g>)}
        </svg>}
      </div>}
      {size && <input type="range" aria-label="Frame position" className="w-full accent-signal" min="0" max={size.duration} step="0.05" defaultValue="0"
        onChange={e => { (e.target.parentElement!.querySelector('video')!).currentTime = +e.target.value; }} />}
      {mismatch && <p role="alert" className="text-signal">The saved calibration is for a different frame shape. Reset the points.</p>}
      <fieldset className="space-y-2 rounded-lg border border-kerb p-4">
        <legend className="px-1">Road measurements (metres)</legend>
        <div className="flex flex-wrap items-center gap-2">
          {['Width', 'Length'].map((n, i) => <input key={n} className={field} type="number" min="0" placeholder={n} aria-label={n}
            value={rect[i]} onChange={e => setRect(rect.map((v, j) => j === i ? e.target.value : v))} />)}
          <button className={button} onClick={fillRect}>Fill rectangle</button>
        </div>
        {road.map((p, i) => <div key={i} className="flex items-center gap-2">
          <span className="w-16 text-muted">Point {i + 1}</span>
          {p.map((v, j) => <input key={j} className={field} type="number" aria-label={`Point ${i + 1} ${'XY'[j]}`} placeholder={'XY'[j]} value={v}
            onChange={e => setRoad(road.map((q, a) => q.map((u, b) => a === i && b === j ? e.target.value : u)))} />)}
        </div>)}
      </fieldset>
      <div className="flex flex-wrap items-center gap-2">
        <button className={button} disabled={!points.length} onClick={() => { setPoints(points.slice(0, -1)); setProbe([]); setMeasuring(false); }}>Undo point</button>
        <button className={button} disabled={!h} aria-pressed={measuring} onClick={() => { setMeasuring(!measuring); setProbe([]); }}>
          {measuring ? 'Stop measuring' : 'Check a distance'}
        </button>
        <button className={button} disabled={!h || !size} onClick={save}>Save calibration</button>
      </div>
      {points.length === 4 && world && !h && <p role="alert" className="text-signal">These points don’t form a valid four-sided area. Check their order.</p>}
      {measuring && <p>{distance === null ? 'Click two road points of known separation.' : `Measured: ${distance.toFixed(2)} m`}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
