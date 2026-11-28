import { Component, StrictMode, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, APP_ROUTES, useApp, type AppRoute } from './lib/store';
import { Toasts, Button } from './components/ui';
import { AppLayout } from './components/Layout';
import Landing from './pages/Landing';
import { Login, Signup, Forgot } from './pages/Auth';
import Overview from './pages/Overview';
import Sources from './pages/Sources';
import Consumers from './pages/Consumers';
import Matching from './pages/Matching';
import Satellite from './pages/Satellite';
import MapPage from './pages/MapPage';
import Feasibility from './pages/Feasibility';
import Sustainability from './pages/Sustainability';
import Messages from './pages/Messages';
import Reviews from './pages/Reviews';
import Settings, { Notifications } from './pages/Settings';
import Reports from './pages/Reports';
import Availability from './pages/Availability';
import Infrastructure from './pages/Infrastructure';
import HeatLoss from './pages/HeatLoss';
import Maintenance from './pages/Maintenance';
import Verification from './pages/Verification';
import SupplyContinuity from './pages/SupplyContinuity';
import Engineering from './pages/Engineering';
import Network from './pages/Network';

const PAGES: Record<AppRoute, () => ReactNode> = {
  overview: Overview, sources: Sources, availability: Availability, infrastructure: Infrastructure, consumers: Consumers, matching: Matching, satellite: Satellite, map: MapPage,
  feasibility: Feasibility, sustainability: Sustainability, messages: Messages, reviews: Reviews,
  settings: Settings, notifications: Notifications, reports: Reports, shutdowns: SupplyContinuity, heatloss: HeatLoss, maintenance: Maintenance, verify: Verification, continuity: SupplyContinuity, engineering: Engineering, network: Network,
};

class Boundary extends Component<{ children: ReactNode; resetKey: string }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidUpdate(p: { resetKey: string }) { if (p.resetKey !== this.props.resetKey && this.state.err) this.setState({ err: null }); }
  componentDidCatch(e: Error) { console.error('HEATBRIDGE view error', e); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="panel p-8 max-w-lg mx-auto mt-10 text-center">
        <h2 className="font-display text-xl text-white">Something went wrong on this page</h2>
        <p className="text-sm text-slate-400 mt-2">{this.state.err.message}</p>
        <div className="flex justify-center gap-2 mt-5">
          <Button onClick={() => this.setState({ err: null })}>Try again</Button>
          <Button variant="primary" onClick={() => { try { localStorage.removeItem('heatbridge:v11'); } catch { /* ignore */ } location.reload(); }}>Reset demo data</Button>
        </div>
      </div>
    );
  }
}

function Router() {
  const { route, user, go, navId } = useApp();
  const isApp = (APP_ROUTES as readonly string[]).includes(route);
  useEffect(() => { if (isApp && !user) go('login'); }, [isApp, user, go]);
  useEffect(() => { document.title = `HEATBRIDGE${route !== 'home' ? ' · ' + route[0].toUpperCase() + route.slice(1) : ' — Industrial Waste Heat Matching'}`; }, [route]);
  if (route === 'home') return <Landing />;
  if (route === 'login') return <Login />;
  if (route === 'signup') return <Signup />;
  if (route === 'forgot') return <Forgot />;
  if (!user) return null;
  const Page = PAGES[route as AppRoute];
  // remount the page on each navigation so intents (prefills, auto-runs) apply cleanly
  const k = `${route}-${navId}`;
  return <AppLayout><Boundary resetKey={k}><div key={k} className="rise"><Page /></div></Boundary></AppLayout>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <Router />
      <Toasts />
    </AppProvider>
  </StrictMode>,
);
