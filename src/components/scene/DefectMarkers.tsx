import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { InspectionEvent } from '../../types';
import { CLASS_COLORS, SEVERITY_COLORS, getTrackFrame, railPointAt } from '../../data/demoRailway';
import { useSimulationStore } from '../../store/simulationStore';

interface MarkerProps {
  event: InspectionEvent;
  selected: boolean;
  interactive: boolean;
  onPick: (id: string) => void;
}

function Marker({ event, selected, interactive, onPick }: MarkerProps) {
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<THREE.Mesh>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const beaconMat = useRef<THREE.MeshBasicMaterial>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const columnMat = useRef<THREE.MeshBasicMaterial>(null);
  const diamondRef = useRef<THREE.Mesh>(null);

  const { anchor, yaw } = useMemo(() => {
    const pos = railPointAt(event.u, event.railSide, 0.62);
    const f = getTrackFrame(event.u);
    return { anchor: pos, yaw: f.yaw };
  }, [event.u, event.railSide]);

  const color = CLASS_COLORS[event.defectClass] ?? '#20C982';
  const ringColor = event.isDefect ? SEVERITY_COLORS[event.severity] ?? color : color;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const ring = ringRef.current;
    const mat = ringMat.current;
    if (ring && mat) {
      const phase = (t * (selected ? 0.85 : 0.45) + event.chainageM * 0.001) % 1;
      const s = 0.7 + phase * (selected ? 2.6 : 1.7);
      ring.scale.setScalar(s);
      mat.opacity = (1 - phase) * (selected ? 0.85 : 0.5);
    }
    if (beaconMat.current) beaconMat.current.opacity = 0.28 + 0.16 * Math.sin(t * 2.4 + event.chainageM);
    if (columnMat.current) columnMat.current.opacity = selected ? 0.75 : hovered ? 0.6 : 0.34;
    if (diamondRef.current) {
      diamondRef.current.rotation.y = t * 0.8;
      const sc = selected ? 1.35 : hovered ? 1.15 : 1;
      diamondRef.current.scale.setScalar(sc + Math.sin(t * 3 + event.chainageM) * 0.06);
    }
  });

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, interactive]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta < 6) onPick(event.id);
  };

  return (
    <group position={[anchor.x, 0.04, anchor.z]}>
      {/* rail overlay ribbon */}
      <group rotation={[0, yaw, 0]}>
        <mesh position={[0, anchor.y - 0.02, 0]}>
          <boxGeometry args={[0.13, 0.035, selected ? 3.4 : 2.2]} />
          <meshBasicMaterial color={ringColor} transparent opacity={selected ? 0.95 : 0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* marker beacon */}
      <mesh ref={beaconRef} position={[0, 0.46, 0]}>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshBasicMaterial ref={beaconMat} color={ringColor} transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh
        ref={diamondRef}
        position={[0, 0.46, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (interactive) setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <octahedronGeometry args={[0.13, 0]} />
        <meshBasicMaterial color={ringColor} toneMapped={false} />
      </mesh>
      {/* generous invisible hit target for easier selection */}
      <mesh
        position={[0, 0.5, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (interactive) setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* vertical light column */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.012, 0.03, 1.0, 6]} />
        <meshBasicMaterial ref={columnMat} color={ringColor} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* pulsing ground ring */}
      <mesh ref={ringRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.36, 0.44, 32]} />
        <meshBasicMaterial ref={ringMat} color={ringColor} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {(selected || (hovered && interactive)) && (
        <Html position={[0, 1.15, 0]} center distanceFactor={16} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-md border border-emerald-bright/30 bg-[#08100b]/90 px-2.5 py-1.5 shadow-panel">
            <div className="flex items-center gap-2 text-[10px] font-semibold tracking-wide text-ivory">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: ringColor }} />
              <span className="font-mono">{event.chainageLabel}</span>
              <span className="text-muted">·</span>
              <span>{event.railSide}</span>
            </div>
            <div className="mt-0.5 text-[10px]" style={{ color: ringColor }}>
              {event.defectClass} · {event.severity}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

interface DefectMarkersProps {
  events: InspectionEvent[];
  /** landing variant selects without flying the camera */
  landing?: boolean;
  visibleOverride?: boolean;
}

export function DefectMarkers({ events, landing = false, visibleOverride }: DefectMarkersProps) {
  const enabled = useSimulationStore((s) => s.markers);
  const selectedId = useSimulationStore((s) => s.selectedDefectId);
  const selectDefect = useSimulationStore((s) => s.selectDefect);
  const focusDefect = useSimulationStore((s) => s.focusDefect);
  const show = visibleOverride ?? enabled;

  if (!show) return null;

  return (
    <group>
      {events.map((event) => (
        <Marker
          key={event.id}
          event={event}
          selected={selectedId === event.id}
          interactive={!landing}
          onPick={(id) => {
            if (landing) selectDefect(id);
            else focusDefect(id);
          }}
        />
      ))}
    </group>
  );
}
