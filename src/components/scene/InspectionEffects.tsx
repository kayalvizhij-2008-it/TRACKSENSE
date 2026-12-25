import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { InspectionEvent, RailSide, SignalDataset } from '../../types';
import { CLASS_COLORS, CORRIDOR_LENGTH_M, GAUGE_M, getTrackFrame, type TrackFrame } from '../../data/demoRailway';
import { simRuntime, useSimulationStore } from '../../store/simulationStore';
import { makeBeamTexture, makeWaveformTexture } from '../../utils/three';

const RING_COUNT = 4;
const ARC_COUNT = 7;
const UT_WAVE_VERTS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

interface InspectionEffectsProps {
  events: InspectionEvent[];
  signals: SignalDataset[];
  utOn: boolean;
  mflOn: boolean;
  scanOn: boolean;
  /** Fixed anchor along the corridor. Omit/null to follow selection or the train. */
  utAnchorU?: number | null;
  mflAnchorU?: number | null;
  scanAnchorU?: number | null;
  utSide?: RailSide;
  mflSide?: RailSide;
}

/**
 * Explanatory UT and MFL inspection visualisations plus the moving scan beam.
 * These are illustrative effects, not validated physical simulations.
 */
export function InspectionEffects({
  events,
  signals,
  utOn,
  mflOn,
  scanOn,
  utAnchorU = null,
  mflAnchorU = null,
  scanAnchorU = null,
  utSide,
  mflSide,
}: InspectionEffectsProps) {
  const selectedId = useSimulationStore((s) => s.selectedDefectId);
  const quality = useSimulationStore((s) => s.quality);
  const selected = events.find((e) => e.id === selectedId) ?? null;

  const utRef = useRef<THREE.Group>(null);
  const mflRef = useRef<THREE.Group>(null);
  const scanRef = useRef<THREE.Group>(null);
  const beamMat = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const voidRef = useRef<THREE.Mesh>(null);
  const roiMat = useRef<THREE.MeshBasicMaterial>(null);
  const arcRefs = useRef<(THREE.Mesh | null)[]>([]);
  const anomalyRef = useRef<THREE.Mesh>(null);
  const anomalyMat = useRef<THREE.MeshBasicMaterial>(null);

  const frameTmp = useMemo<TrackFrame>(
    () => ({ position: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), yaw: 0 }),
    [],
  );

  /* ---------- shared geometry ---------- */
  const geo = useMemo(() => {
    const ghostBox = new THREE.BoxGeometry(0.22, 0.34, 3.1);
    const ghostEdges = new THREE.EdgesGeometry(ghostBox);
    const ring = new THREE.RingGeometry(0.93, 1.0, 48);
    const roi = new THREE.RingGeometry(0.2, 0.28, 32);
    const arc = new THREE.TorusGeometry(1, 0.022, 6, 34, Math.PI * 0.96);
    const crackPoints = [
      new THREE.Vector3(0.0, -0.1, -0.72),
      new THREE.Vector3(0.028, -0.09, -0.4),
      new THREE.Vector3(-0.02, -0.115, -0.08),
      new THREE.Vector3(0.018, -0.1, 0.22),
      new THREE.Vector3(-0.01, -0.085, 0.5),
      new THREE.Vector3(0.022, -0.12, 0.74),
    ];
    const toSegments = (pts: THREE.Vector3[]) => {
      const segs: THREE.Vector3[] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        segs.push(pts[i], pts[i + 1]);
      }
      return new THREE.BufferGeometry().setFromPoints(segs);
    };
    const crack = toSegments(crackPoints);
    const crack2Points = [
      new THREE.Vector3(0.0, -0.1, -0.72),
      new THREE.Vector3(-0.026, -0.12, -0.52),
      new THREE.Vector3(0.012, -0.14, -0.3),
    ];
    const crack2 = toSegments(crack2Points);
    return { ghostBox, ghostEdges, ring, roi, arc, crack, crack2 };
  }, []);

  useEffect(
    () => () => {
      geo.ghostBox.dispose();
      geo.ghostEdges.dispose();
      geo.ring.dispose();
      geo.roi.dispose();
      geo.arc.dispose();
      geo.crack.dispose();
      geo.crack2.dispose();
    },
    [geo],
  );

  const beamTex = useMemo(() => makeBeamTexture(), []);
  useEffect(() => () => beamTex.dispose(), [beamTex]);

  const utSignal = useMemo(() => {
    const id = selected?.id ?? events.find((e) => e.defectClass === 'Subsurface Void')?.id ?? events[0]?.id;
    return signals.find((s) => s.defectId === id) ?? null;
  }, [selected, events, signals]);

  const mflSignal = useMemo(() => {
    const id = selected?.id ?? events.find((e) => e.defectClass === 'Surface Spalling')?.id ?? events[0]?.id;
    return signals.find((s) => s.defectId === id) ?? null;
  }, [selected, events, signals]);

  const utTex = useMemo(() => (utSignal ? makeWaveformTexture(utSignal.processed, '#42E6A0') : null), [utSignal]);
  const mflTex = useMemo(() => (mflSignal ? makeWaveformTexture(mflSignal.mfl, '#C6AD78') : null), [mflSignal]);
  useEffect(() => () => utTex?.dispose(), [utTex]);
  useEffect(() => () => mflTex?.dispose(), [mflTex]);

  const arcRadii = useMemo(
    () => Array.from({ length: ARC_COUNT }, (_, i) => 0.36 + i * 0.075),
    [],
  );

  const roiColor = selected ? CLASS_COLORS[selected.defectClass] ?? '#42E6A0' : '#42E6A0';

  /* ---------- per-frame anchor + animation ---------- */
  const placeRail = (group: THREE.Group | null, u: number, side: RailSide) => {
    if (!group) return;
    getTrackFrame(u, frameTmp);
    const lateral = (GAUGE_M / 2) * (side === 'LEFT RAIL' ? 1 : -1);
    group.position.set(frameTmp.position.x + frameTmp.right.x * lateral, 0.4, frameTmp.position.z + frameTmp.right.z * lateral);
    group.rotation.set(0, frameTmp.yaw, 0);
  };

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const dynamicU = simRuntime.u + 7 / CORRIDOR_LENGTH_M;

    const utU = utAnchorU != null ? utAnchorU : selected ? selected.u : dynamicU;
    const utRailSide: RailSide = utSide ?? selected?.railSide ?? 'LEFT RAIL';
    placeRail(utRef.current, utU, utRailSide);

    const mflU = mflAnchorU != null ? mflAnchorU : selected ? selected.u : dynamicU;
    const mflRailSide: RailSide = mflSide ?? selected?.railSide ?? 'RIGHT RAIL';
    placeRail(mflRef.current, mflU, mflRailSide);

    const scanU = scanAnchorU != null ? scanAnchorU : dynamicU;
    const scan = scanRef.current;
    if (scan) {
      getTrackFrame(scanU, frameTmp);
      const sweep = Math.sin(t * 0.75) * 2.2;
      scan.position.set(
        frameTmp.position.x + frameTmp.tangent.x * sweep,
        0,
        frameTmp.position.z + frameTmp.tangent.z * sweep,
      );
      scan.rotation.set(0, frameTmp.yaw, 0);
    }
    if (beamMat.current) beamMat.current.opacity = 0.72 + Math.sin(t * 2.2) * 0.12;

    // UT expanding rings
    for (let i = 0; i < RING_COUNT; i++) {
      const mesh = ringRefs.current[i];
      const mat = ringMatRefs.current[i];
      if (!mesh || !mat) continue;
      const phase = (t * 0.5 + i / RING_COUNT) % 1;
      const s = 0.22 + phase * 2.5;
      mesh.scale.set(s, s, s);
      mat.opacity = (1 - phase) * (1 - phase) * 0.7 + 0.04;
    }
    if (voidRef.current) {
      const s = 1 + Math.sin(t * 4) * 0.12;
      voidRef.current.scale.set(s, s * 0.65, s * 1.5);
    }
    if (roiMat.current) roiMat.current.opacity = 0.6 + Math.sin(t * 3.4) * 0.28;

    // MFL field arcs
    for (let i = 0; i < ARC_COUNT; i++) {
      const mesh = arcRefs.current[i];
      if (!mesh) continue;
      const centerWeight = Math.max(0, 1 - Math.abs(i - (ARC_COUNT - 1) / 2) / 2.2);
      const r = arcRadii[i];
      const bulge = 1 + centerWeight * (0.1 + 0.09 * Math.sin(t * 2.6 + i * 0.5));
      mesh.scale.set(r * bulge, r * bulge * 1.05, 1);
      mesh.position.y = 0.02 + Math.sin(t * 2.0 + i * 0.8) * 0.03;
      mesh.rotation.z = Math.sin(t * 1.4 + i * 0.6) * 0.06 * centerWeight;
      mesh.position.z = -1.05 + i * 0.35 + Math.sin(t * 1.1 + i) * 0.03;
    }
    if (anomalyRef.current) {
      const s = 1 + Math.sin(t * 4.2) * 0.16;
      anomalyRef.current.scale.set(s, 1, s);
    }
    if (anomalyMat.current) anomalyMat.current.opacity = 0.55 + Math.sin(t * 4.2) * 0.25;
  });

  return (
    <>
      {/* ------------------------- ULTRASONIC ------------------------- */}
      {utOn && (
        <group ref={utRef}>
          {/* translucent rail cutaway */}
          <mesh geometry={geo.ghostBox} position={[0, -0.08, 0]}>
            <meshBasicMaterial
              color="#42E6A0"
              transparent
              opacity={0.1}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <lineSegments geometry={geo.ghostEdges} position={[0, -0.08, 0]}>
            <lineBasicMaterial color="#42E6A0" transparent opacity={0.72} toneMapped={false} />
          </lineSegments>

          {/* internal fatigue crack + subsurface void */}
          <lineSegments geometry={geo.crack}>
            <lineBasicMaterial color="#FFE2A8" transparent opacity={0.95} toneMapped={false} />
          </lineSegments>
          <lineSegments geometry={geo.crack2}>
            <lineBasicMaterial color="#EBA43B" transparent opacity={0.9} toneMapped={false} />
          </lineSegments>
          <mesh ref={voidRef} position={[0, -0.12, 0.12]}>
            <sphereGeometry args={[0.075, 14, 10]} />
            <meshBasicMaterial
              color="#EBA43B"
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* expanding acoustic wave rings */}
          {Array.from({ length: RING_COUNT }, (_, i) => (
            <mesh
              key={i}
              ref={(m) => {
                ringRefs.current[i] = m;
              }}
              geometry={geo.ring}
              position={[0, 0.03, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <meshBasicMaterial
                ref={(m) => {
                  ringMatRefs.current[i] = m;
                }}
                color="#42E6A0"
                transparent
                opacity={0.5}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}

          {/* region of interest */}
          <mesh geometry={geo.roi} position={[0, 0.02, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
              ref={roiMat}
              color={roiColor}
              transparent
              opacity={0.8}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>

          {/* synthetic A-scan panel */}
          {utTex && (
            <Billboard position={[0.3, 1.1, 0.35]}>
              <mesh>
                <planeGeometry args={[2.1, 0.66]} />
                <meshBasicMaterial map={utTex} transparent toneMapped={false} depthWrite={false} />
              </mesh>
            </Billboard>
          )}
        </group>
      )}

      {/* --------------------- MAGNETIC FLUX LEAKAGE --------------------- */}
      {mflOn && (
        <group ref={mflRef}>
          {Array.from({ length: ARC_COUNT }, (_, i) => (
            <mesh
              key={i}
              ref={(m) => {
                arcRefs.current[i] = m;
              }}
              geometry={geo.arc}
              position={[0, 0.02, -1.05 + i * 0.35]}
            >
              <meshBasicMaterial
                color={i % 2 === 0 ? '#C6AD78' : '#42E6A0'}
                transparent
                opacity={0.82}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}

          {/* surface anomaly highlight */}
          <mesh ref={anomalyRef} position={[0, 0.015, 0.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.1, 0.24, 28]} />
            <meshBasicMaterial
              ref={anomalyMat}
              color={selected ? CLASS_COLORS[selected.defectClass] ?? '#EA514A' : '#EA514A'}
              transparent
              opacity={0.7}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshBasicMaterial
              color="#C6AD78"
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {mflTex && (
            <Billboard position={[-0.3, 1.1, 0.35]}>
              <mesh>
                <planeGeometry args={[2.1, 0.66]} />
                <meshBasicMaterial map={mflTex} transparent toneMapped={false} depthWrite={false} />
              </mesh>
            </Billboard>
          )}
        </group>
      )}

      {/* ---------------------------- SCAN BEAM ---------------------------- */}
      {scanOn && (
        <group ref={scanRef}>
          <mesh position={[0, 1.7, 0]}>
            <planeGeometry args={[7.4, 3.5]} />
            <meshBasicMaterial
              ref={beamMat}
              map={beamTex}
              transparent
              opacity={0.8}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[7.4, 0.16]} />
            <meshBasicMaterial
              color="#8CFFD0"
              transparent
              opacity={0.9}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[4.6, 0.04, 0.05]} />
            <meshBasicMaterial
              color="#42E6A0"
              transparent
              opacity={0.8}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
    </>
  );
}

export const UT_WAVE_SHADER = UT_WAVE_VERTS;
