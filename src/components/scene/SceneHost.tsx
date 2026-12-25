import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { MonitorX } from 'lucide-react';
import { useWebGL } from '../../hooks/useWebGL';
import { useSimulationStore } from '../../store/simulationStore';
import { RailwayScene, type LandingSceneState } from './RailwayScene';

interface SceneHostProps {
  variant: 'landing' | 'twin';
  landing?: LandingSceneState;
}

export function WebGLFallback({ compact = false }: { compact?: boolean }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(32,201,130,0.16),transparent_55%),radial-gradient(circle_at_80%_70%,rgba(198,173,120,0.08),transparent_50%),#080d0a]">
      <div className={`tech-grid mx-4 w-full rounded-2xl border border-[#91d9b2]/15 bg-[#0a130e]/85 p-7 text-center ${compact ? 'max-w-md' : 'max-w-xl'}`}>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-amber/30 bg-amber/10 text-amber">
          <MonitorX size={22} />
        </div>
        <h2 className="font-display text-xl font-semibold text-ivory">3D view needs WebGL</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          Your browser or graphics driver did not start WebGL, so the interactive railway digital twin cannot be drawn here.
          Enable hardware acceleration or open TrackSense in a current desktop browser.
        </p>
        <div className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2 text-left">
          {[
            ['Corridor', '3.2 km loop'],
            ['Gauge', '1.435 m'],
            ['Events', '6 synthetic'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg border border-[#91d9b2]/12 bg-[#0d1711]/70 px-3 py-2.5">
              <div className="text-[9px] uppercase tracking-[0.14em] text-muted">{k}</div>
              <div className="num mt-1 text-xs font-medium text-green-soft">{v}</div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-[11px] text-muted">
          The analysis pages (Inspection Intelligence, Signal Analysis, Predictive Maintenance) remain available without WebGL.
        </p>
      </div>
    </div>
  );
}

/**
 * Client-only 3D host. Lazy-loaded by the landing and Digital Twin pages.
 * Handles WebGL detection, pixel-ratio caps, loading state and the fallback screen.
 */
export default function SceneHost({ variant, landing }: SceneHostProps) {
  const webgl = useWebGL();
  const quality = useSimulationStore((s) => s.quality);
  const [ready, setReady] = useState(false);

  if (webgl === false) return <WebGLFallback />;
  if (webgl === null) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-obsidian" aria-hidden="true">
        <div className="loading-bar h-0.5 w-40 rounded-full" />
      </div>
    );
  }

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows={quality === 'high'}
        dpr={quality === 'high' ? [1, 1.5] : [0.75, 1]}
        gl={{ antialias: quality === 'high', alpha: false, powerPreference: 'high-performance' }}
        camera={{ fov: 42, near: 0.15, far: 2200, position: [0, 8, 20] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          setReady(true);
        }}
        style={{ touchAction: variant === 'landing' ? 'pan-y' : 'none' }}
      >
        <Suspense fallback={null}>
          <RailwayScene variant={variant} landing={landing} />
        </Suspense>
      </Canvas>

      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-obsidian">
          <div className="label-caps text-emerald-bright/90">Assembling railway digital twin</div>
          <div className="loading-bar h-0.5 w-44 rounded-full" />
          <div className="text-[11px] text-muted">Conceptual digital twin · Synthetic demo data</div>
        </div>
      )}
    </div>
  );
}
