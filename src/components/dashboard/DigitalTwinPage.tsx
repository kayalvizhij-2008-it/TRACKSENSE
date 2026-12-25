import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { useSimulationStore } from '../../store/simulationStore';
import { SideDrawer } from '../layout/SideDrawer';
import { BottomControlBar } from '../layout/BottomControlBar';
import { GAUGE_LABEL } from '../../data/demoRailway';

const SceneHost = lazy(() => import('../scene/SceneHost'));

const CAMERA_LABEL: Record<string, string> = {
  front: 'Front View',
  side: 'Side Tracking',
  elevated: 'Elevated View',
  isometric: 'Isometric View',
  free: 'Free Exploration',
};

/**
 * Digital Twin workspace: full-viewport 3D scene with peripheral HUD controls.
 */
export default function DigitalTwinPage() {
  const cameraMode = useSimulationStore((s) => s.cameraMode);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-0 h-[100dvh] w-screen overflow-hidden bg-obsidian"
    >
      <Suspense
        fallback={
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-obsidian">
            <div className="label-caps text-emerald-bright/90">Loading digital twin</div>
            <div className="loading-bar h-0.5 w-44 rounded-full" />
            <div className="text-[11px] text-muted">Conceptual digital twin · Synthetic demo data</div>
          </div>
        }
      >
        <SceneHost variant="twin" />
      </Suspense>

      {/* Persistent HUD label */}
      <div className="pointer-events-none absolute left-3 top-[64px] z-20 sm:left-5">
        <div className="hud-soft inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-green-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
          CONCEPTUAL DIGITAL TWIN · SYNTHETIC DEMO DATA
        </div>
        <div className="mt-2 hidden max-w-[250px] text-[10.5px] leading-relaxed text-[#A0AAA1]/90 lg:block">
          {GAUGE_LABEL} · 3.2 km synthetic loop
          <br />
          Camera: <span className="text-green-soft">{CAMERA_LABEL[cameraMode] ?? cameraMode}</span>
          {cameraMode === 'free' ? ' — drag to orbit, scroll to zoom, right-drag to pan' : ''}
        </div>
      </div>

      <SideDrawer />
      <BottomControlBar />
    </motion.div>
  );
}
