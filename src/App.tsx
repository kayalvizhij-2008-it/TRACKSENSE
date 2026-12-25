import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { TopBar } from './components/layout/TopBar';
import { GuidedDemo } from './components/layout/GuidedDemo';

const LandingPage = lazy(() => import('./components/landing/LandingPage'));
const DigitalTwinPage = lazy(() => import('./components/dashboard/DigitalTwinPage'));
const LiveSimulationPage = lazy(() => import('./pages/LiveSimulationPage'));
const InspectionPage = lazy(() => import('./pages/InspectionPage'));
const DefectMonitoringPage = lazy(() => import('./pages/DefectMonitoringPage'));
const SignalAnalysisPage = lazy(() => import('./pages/SignalAnalysisPage'));
const MaintenancePage = lazy(() => import('./pages/MaintenancePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

function RouteFallback() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-obsidian">
      <div className="flex flex-col items-center gap-3">
        <div className="label-caps text-emerald-bright/90">Loading TrackSense</div>
        <div className="loading-bar h-0.5 w-40 rounded-full" />
        <div className="text-[11px] text-muted">Conceptual digital twin · Synthetic demo data</div>
      </div>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isTwin = location.pathname === '/twin';
  const isLanding = location.pathname === '/';

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-[100dvh] bg-obsidian text-ivory">
      {!isLanding && <TopBar overlay={isTwin} />}
      <GuidedDemo />
      <Suspense fallback={<RouteFallback />}>
        <Routes location={location} key={location.pathname}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/twin" element={<DigitalTwinPage />} />
            <Route path="/simulation" element={<LiveSimulationPage />} />
            <Route path="/inspection" element={<InspectionPage />} />
            <Route path="/monitoring" element={<DefectMonitoringPage />} />
            <Route path="/signals" element={<SignalAnalysisPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}
