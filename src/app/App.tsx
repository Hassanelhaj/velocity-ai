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
    <div className="min-h-dvh content-start md:grid md:content-stretch md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-kerb bg-lane pt-[env(safe-area-inset-top)] md:border-r md:border-b-0">
        <div className="px-4 py-3 md:p-5">
          <p className="text-xl font-bold tracking-wide md:text-2xl">VELOCITY AI</p>
          <div className="lane-line mt-2 w-32" />
        </div>
        {/* Bottom tab bar on phones, sidebar list from md up. */}
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-7 border-t border-kerb bg-lane pb-[env(safe-area-inset-bottom)] md:static md:flex md:flex-col md:gap-1 md:border-0 md:px-3">
          {routes.map(({ id, label, short, icon: Icon }) => (
            <a key={id} href={`#${id}`} aria-label={label} aria-current={route.id === id ? 'page' : undefined}
              className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 text-[10px] text-muted transition-colors hover:text-paint aria-[current=page]:text-signal md:min-h-0 md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3 md:py-2 md:text-base md:aria-[current=page]:bg-kerb">
              <Icon size={20} className="shrink-0" /><span className="md:hidden">{short}</span><span className="hidden md:inline">{label}</span>
            </a>
          ))}
        </nav>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-5xl p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] md:p-10">
        <Guide />
        <h1 className="mb-4 text-2xl md:mb-6 md:text-3xl font-semibold">{route.label}</h1>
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
