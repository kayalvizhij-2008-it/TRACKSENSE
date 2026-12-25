import { useEffect } from 'react';
import { advanceSimulation, syncTelemetry } from '../store/simulationStore';

/**
 * Headless simulation clock for pages without a mounted 3D scene.
 * Advances the shared runtime and mirrors telemetry to the store at ~10 Hz.
 */
export function useSimClock(enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      advanceSimulation(dt);
      syncTelemetry(now);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
}
