import { lazy, Suspense, useEffect, useState } from 'react';
import { routes } from './routes';
import Overview from '../pages/Overview';
import VideoAnalysis from '../pages/VideoAnalysis';
import LiveMonitoring from '../pages/LiveMonitoring';
import Calibration from '../pages/Calibration';
import Settings from '../pages/Settings';
import Guide from '../components/Guide';
import Pending from '../pages/Pending';

const Records = lazy(() => import('../pages/Records'));
const Analytics = lazy(() => import('../pages/Analytics'));
const current = () => routes.find(r => `#${r.id}` === location.hash) ?? routes[0];

export default function App() {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const sync = () => setRoute(current());
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-kerb bg-lane md:border-r md:border-b-0">
        <div className="p-5">
          <p className="text-2xl font-bold tracking-wide">VELOCITY AI</p>
          <div className="lane-line mt-2 w-32" />
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col">
          {routes.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#${id}`} aria-current={route.id === id ? 'page' : undefined}
              className="flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-muted transition-colors hover:text-paint aria-[current=page]:bg-kerb aria-[current=page]:text-signal">
              <Icon size={18} />{label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-5xl p-5 md:p-10">
        <Guide />
        <h1 className="mb-6 text-3xl font-semibold">{route.label}</h1>
        <Suspense fallback={<p className="text-muted">Loading</p>}>
        {route.id === 'overview' ? <Overview />
          : route.id === 'video' ? <VideoAnalysis />
          : route.id === 'live' ? <LiveMonitoring />
          : route.id === 'calibration' ? <Calibration />
          : route.id === 'settings' ? <Settings />
          : route.id === 'records' ? <Records />
          : route.id === 'speed' ? <Analytics />
          : <Pending route={route} />}
      </Suspense>
      </main>
    </div>
  );
}
