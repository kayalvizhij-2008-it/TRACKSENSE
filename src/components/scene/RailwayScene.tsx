import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useSimulationStore } from '../../store/simulationStore';
import { getInspectionEvents } from '../../services/inspectionService';
import { getSignalData } from '../../services/signalService';
import { useServiceQuery } from '../../hooks/useServiceQuery';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Environment } from './Environment';
import { RailwayTrack } from './RailwayTrack';
import { Train } from './Train';
import { DefectMarkers } from './DefectMarkers';
import { InspectionEffects } from './InspectionEffects';
import { DustParticles, RailParticles } from './Particles';
import { CameraRig } from './CameraRig';
import { LandingCameraRig } from './LandingCameraRig';

export interface LandingSceneState {
  /** 0..5 active scroll stage */
  stage: number;
  scrollT: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

interface RailwaySceneProps {
  variant: 'landing' | 'twin';
  landing?: LandingSceneState;
}

/**
 * Shared 3D world: corridor, locomotive + carriages, atmosphere, inspection
 * layers and camera controller. Landing and Digital Twin use the same scene.
 */
export function RailwayScene({ variant, landing }: RailwaySceneProps) {
  const quality = useSimulationStore((s) => s.quality);
  const ut = useSimulationStore((s) => s.ut);
  const mfl = useSimulationStore((s) => s.mfl);
  const scanBeam = useSimulationStore((s) => s.scanBeam);
  const reduced = useReducedMotion();
  const eventsQ = useServiceQuery(getInspectionEvents);
  const signalsQ = useServiceQuery(getSignalData);
  const events = eventsQ.data ?? [];
  const signals = signalsQ.data ?? [];
  const focusRef = useRef(new THREE.Vector3());

  const isLanding = variant === 'landing';
  const stage = landing?.stage ?? 0;
  const lowMotion = isLanding ? Boolean(landing?.reducedMotion) : reduced;

  const utOn = isLanding ? stage === 2 : ut;
  const mflOn = isLanding ? stage === 3 : mfl;
  const scanOn = isLanding ? stage === 1 || stage === 2 : scanBeam;
  const markersVisible = isLanding ? stage >= 3 : undefined;

  const utAnchorU = useMemo(() => {
    if (!isLanding) return null;
    return events.find((e) => e.id === 'TS-005')?.u ?? 0.75;
  }, [isLanding, events]);
  const mflAnchorU = useMemo(() => {
    if (!isLanding) return null;
    return events.find((e) => e.id === 'TS-006')?.u ?? 0.9;
  }, [isLanding, events]);

  return (
    <>
      <Environment focusRef={focusRef} quality={quality} />
      <RailwayTrack showRisk={isLanding ? stage >= 4 : true} />
      <Train focusRef={focusRef} />

      <InspectionEffects
        events={events}
        signals={signals}
        utOn={utOn}
        mflOn={mflOn}
        scanOn={scanOn}
        utAnchorU={utAnchorU}
        mflAnchorU={mflAnchorU}
        utSide={isLanding ? 'LEFT RAIL' : undefined}
        mflSide={isLanding ? 'RIGHT RAIL' : undefined}
      />

      <DefectMarkers events={events} landing={isLanding} visibleOverride={markersVisible} />

      {!lowMotion && <RailParticles />}
      <DustParticles opacity={0.4} />

      {isLanding && landing ? (
        <LandingCameraRig scrollT={landing.scrollT} events={events} reducedMotion={landing.reducedMotion} />
      ) : (
        <CameraRig events={events} />
      )}

      {quality === 'high' && !lowMotion && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.5} luminanceThreshold={0.64} luminanceSmoothing={0.22} mipmapBlur={false} />
        </EffectComposer>
      )}
    </>
  );
}
