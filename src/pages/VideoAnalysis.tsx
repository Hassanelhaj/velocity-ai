import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import ModelStatus from '../components/ModelStatus';
import Detector from '../components/Detector';
import { button } from '../components/ui';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function VideoAnalysis() {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState('');
  const [error, setError] = useState('');
  const [meta, setMeta] = useState<{ duration: number; size: string }>();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);

  // Frees the previous file when replaced or when leaving the page.
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMeta(undefined); setTime(0); setPlaying(false); setError(''); setSrc('');
    if (!file.type.startsWith('video/') || !document.createElement('video').canPlayType(file.type))
      return setError('This browser can’t play that file type. Try an MP4 (H.264) or WebM video.');
    setSrc(URL.createObjectURL(file));
  }

  const fail = () => { setSrc(''); setMeta(undefined); setError('The video could not be decoded. It may be corrupted or use an unsupported codec.'); };

  return (
    <div className="space-y-4">
      <ModelStatus />
      <label className={`${button} inline-block cursor-pointer focus-within:border-signal`}>
        Choose video<input type="file" accept="video/*" className="sr-only" onChange={pick} />
      </label>
      {error && <p role="alert" className="text-signal">{error}</p>}
      {src && <>
        <Detector key={src} video={video} active speeds controls={meta && <>
          <progress aria-label="Playback progress" className="h-2 w-full accent-signal" value={time} max={meta.duration || 1} />
          <div className="flex flex-wrap items-center gap-2">
            <button className={button} onClick={() => playing ? video.current?.pause() : video.current?.play().catch(fail)}>
              {playing ? 'Pause' : time > 0 ? 'Resume' : 'Play'}
            </button>
            <button className={button} onClick={() => { const v = video.current!; v.pause(); v.currentTime = 0; }}>Stop</button>
            <select aria-label="Playback speed" className={button} value={rate}
              onChange={e => { const r = Number(e.target.value); setRate(r); video.current!.playbackRate = r; }}>
              {[0.25, 0.5, 1, 1.5, 2].map(r => <option key={r} value={r}>{r}×</option>)}
            </select>
            <p className="w-full text-sm sm:ml-auto sm:w-auto text-muted tabular-nums">{clock(time)} / {clock(meta.duration)}, {meta.size}</p>
          </div>
        </>}>
          <video ref={video} src={src} muted playsInline preload="auto" className="block max-h-[60vh] w-full rounded-lg bg-black"
          onLoadedMetadata={e => {
            const v = e.currentTarget;
            v.playbackRate = rate;
            if (!v.videoWidth) return fail();
            setMeta({ duration: v.duration, size: `${v.videoWidth} × ${v.videoHeight}` });
          }}
          onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={fail} />
        </Detector>
      </>}
    </div>
  );
}
