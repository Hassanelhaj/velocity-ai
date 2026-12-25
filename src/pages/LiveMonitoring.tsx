import { useEffect, useRef, useState } from 'react';
import ModelStatus from '../components/ModelStatus';
import Detector from '../components/Detector';
import { button } from '../components/ui';

const messages: Record<string, string> = {
  NotAllowedError: 'Camera permission was denied. Allow it in your browser’s site settings, then try again.',
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'The camera is in use by another app. Close it and try again.',
};

export default function LiveMonitoring() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const [status, setStatus] = useState<'off' | 'starting' | 'on'>('off');
  const [error, setError] = useState('');

  function stop() {
    request.current++; // cancels a pending permission request
    stream.current?.getTracks().forEach(t => t.stop());
    stream.current = null;
    setStatus('off');
  }
  useEffect(() => stop, []);

  async function start() {
    const id = ++request.current;
    setError(''); setStatus('starting');
    try {
      if (!navigator.mediaDevices) throw new Error('Camera access needs HTTPS or localhost.');
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (id !== request.current) return media.getTracks().forEach(t => t.stop());
      stream.current = media;
      media.getVideoTracks()[0].onended = () => { stop(); setError('The camera was disconnected.'); };
      video.current!.srcObject = media;
      await video.current!.play();
      setStatus('on');
    } catch (e) {
      if (id !== request.current) return;
      stop();
      const err = e as Error;
      setError(messages[err.name] ?? err.message);
    }
  }

  return (
    <div className="space-y-4">
      <ModelStatus />
      <div className="flex items-center gap-3">
        <button className={button} onClick={status === 'off' ? start : stop}>{status === 'off' ? 'Start camera' : 'Stop camera'}</button>
        <p role="status" className="text-muted">{{ off: 'Camera off', starting: 'Waiting for permission', on: 'Camera live' }[status]}</p>
      </div>
      {error && <p role="alert" className="text-signal">{error}</p>}
      <div className={status === 'on' ? '' : 'hidden'}>
        <Detector video={video} active={status === 'on'}>
          <video ref={video} muted playsInline className="block w-full rounded-lg bg-black" />
        </Detector>
      </div>
      <p className="text-sm text-muted">A webcam is not a calibrated traffic camera. Speeds need road calibration.</p>
    </div>
  );
}
