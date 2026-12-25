import { useEffect, useRef, useState, type RefObject } from 'react';

const TYPES = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

/** Records the annotated canvas in real time; pauses with the source video. */
export function useRecorder(canvas: RefObject<HTMLCanvasElement | null>, video: RefObject<HTMLVideoElement | null>, running: boolean) {
  const type = 'MediaRecorder' in window ? TYPES.find(t => MediaRecorder.isTypeSupported(t)) : undefined;
  const supported = !!type && 'captureStream' in HTMLCanvasElement.prototype;
  const active = useRef<{ stop: (keep: boolean) => void }>(null);
  const [recording, setRecording] = useState(false);

  function start() {
    const v = video.current!, stream = canvas.current!.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: type });
    const chunks: Blob[] = [];
    let keep = true;
    const pause = () => rec.state === 'recording' && rec.pause();
    const resume = () => rec.state === 'paused' && rec.resume();
    const end = () => stop(true);
    const events = [['pause', pause], ['play', resume], ['ended', end]] as const;
    function stop(save: boolean) { keep = save; if (rec.state !== 'inactive') rec.stop(); }

    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => {
      events.forEach(([n, f]) => v.removeEventListener(n, f));
      stream.getTracks().forEach(t => t.stop());
      active.current = null; setRecording(false);
      if (!keep || !chunks.length) return;
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      Object.assign(document.createElement('a'), { href: url, download: `velocity-annotated.${type!.includes('mp4') ? 'mp4' : 'webm'}` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    events.forEach(([n, f]) => v.addEventListener(n, f));
    rec.start(1000);
    if (v.paused) rec.pause();
    active.current = { stop };
    setRecording(true);
  }

  useEffect(() => { if (!running) active.current?.stop(true); }, [running]);
  useEffect(() => () => active.current?.stop(false), []); // leaving the page discards
  return { supported, recording, start, stop: () => active.current?.stop(true) };
}
