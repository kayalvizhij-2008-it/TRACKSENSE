import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { InspectionEvent } from '../../types';
import { getTrackFrame, railPointAt, type TrackFrame } from '../../data/demoRailway';
import { simRuntime } from '../../store/simulationStore';
import { clamp, smoothstep } from '../../utils/format';

const UP = new THREE.Vector3(0, 1, 0);
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
const _off = new THREE.Vector3();
const _axis = new THREE.Vector3();

/** World-space anchor near a rail at a defect location. */
function railAnchor(events: InspectionEvent[], id: string, fallbackU: number, fallbackSide: 'LEFT RAIL' | 'RIGHT RAIL') {
  const ev = events.find((e) => e.id === id);
  return railPointAt(ev?.u ?? fallbackU, ev?.railSide ?? fallbackSide, 0.4);
}

interface LandingCameraRigProps {
  scrollT: React.MutableRefObject<number>;
  events: InspectionEvent[];
  reducedMotion: boolean;
}

/**
 * Scroll-driven cinematic camera for the landing page.
 * Six stages: railway reveal → rail-level inspection → UT cutaway →
 * MFL field → aerial risk view → workflow hero.
 */
export function LandingCameraRig({ scrollT, events, reducedMotion }: LandingCameraRigProps) {
  const { camera, gl } = useThree();
  const frame = useMemo<TrackFrame>(
    () => ({ position: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), yaw: 0 }),
    [],
  );
  const utFrame = useMemo<TrackFrame>(
    () => ({ position: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), yaw: 0 }),
    [],
  );
  const mflFrame = useMemo<TrackFrame>(
    () => ({ position: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), yaw: 0 }),
    [],
  );
  const drag = useMemo(() => ({ active: false, x: 0, y: 0, yaw: 0, pitch: 0, px: 0, py: 0 }), []);
  const utAnchor = useMemo(() => railAnchor(events, 'TS-005', 0.75, 'LEFT RAIL'), [events]);
  const mflAnchor = useMemo(() => railAnchor(events, 'TS-006', 0.9, 'RIGHT RAIL'), [events]);
  const utU = events.find((e) => e.id === 'TS-005')?.u ?? 0.75;
  const mflU = events.find((e) => e.id === 'TS-006')?.u ?? 0.9;

  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      drag.active = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      drag.px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      drag.py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (!drag.active) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.yaw -= dx * 0.0035;
      drag.pitch = clamp(drag.pitch + dy * 0.002, -0.22, 0.3);
    };
    const onUp = () => {
      drag.active = false;
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, gl]);

  useFrame((state) => {
    const t = reducedMotion ? 0 : clamp(scrollT.current, 0, 1);

    getTrackFrame(simRuntime.u, frame);
    const F = frame.tangent;
    const R = frame.right;
    const P = frame.position;

    // Keyframes: positions + targets for stages 0..5
    const pos: THREE.Vector3[] = [];
    const tgt: THREE.Vector3[] = [];

    // Stage 1 — the railway (three-quarter front view)
    pos.push(new THREE.Vector3().set(P.x, 6.4, P.z).addScaledVector(F, 25).addScaledVector(R, 11));
    tgt.push(new THREE.Vector3().set(P.x, 2.3, P.z).addScaledVector(F, 0.5));

    // Stage 2 — rail-level inspection
    pos.push(new THREE.Vector3().set(P.x, 1.55, P.z).addScaledVector(F, 14).addScaledVector(R, 5.6));
    tgt.push(new THREE.Vector3().set(P.x, 1.1, P.z).addScaledVector(F, 4.5).addScaledVector(R, 0.4));

    // Stage 3 — ultrasonic cutaway at TS-005
    getTrackFrame(utU, utFrame);
    pos.push(
      utAnchor
        .clone()
        .addScaledVector(utFrame.tangent, 4.2)
        .addScaledVector(utFrame.right, 3.4)
        .add(new THREE.Vector3(0, 1.7, 0)),
    );
    tgt.push(utAnchor.clone().addScaledVector(utFrame.right, 0.1).add(new THREE.Vector3(0, 0.4, 0)));

    // Stage 4 — MFL field at TS-006
    getTrackFrame(mflU, mflFrame);
    pos.push(
      mflAnchor
        .clone()
        .addScaledVector(mflFrame.tangent, 3.8)
        .addScaledVector(mflFrame.right, -3.3)
        .add(new THREE.Vector3(0, 1.6, 0)),
    );
    tgt.push(mflAnchor.clone().addScaledVector(mflFrame.right, -0.1).add(new THREE.Vector3(0, 0.45, 0)));

    // Stage 5 — aerial risk visualisation
    pos.push(new THREE.Vector3().set(P.x, 30, P.z).addScaledVector(F, -22).addScaledVector(R, 10));
    tgt.push(new THREE.Vector3().set(P.x, 0.5, P.z).addScaledVector(F, 28));

    // Stage 6 — workflow hero
    pos.push(new THREE.Vector3().set(P.x, 7.6, P.z).addScaledVector(F, 23).addScaledVector(R, -12.5));
    tgt.push(new THREE.Vector3().set(P.x, 2.4, P.z).addScaledVector(F, 2).addScaledVector(R, 0.5));

    const seg = t * 5;
    const i = Math.min(4, Math.floor(seg));
    const f = smoothstep(seg - i);

    _p.lerpVectors(pos[i], pos[i + 1], f);
    _t.lerpVectors(tgt[i], tgt[i + 1], f);

    // Subtle pointer parallax
    if (!reducedMotion) {
      _off.copy(_p).sub(_t);
      _off.addScaledVector(R, drag.px * 0.9);
      _p.y += -drag.py * 0.45 + Math.sin(state.clock.elapsedTime * 0.5) * 0.08;
      // Drag-to-look rotation around the target
      _off.copy(_p).sub(_t);
      _off.applyAxisAngle(UP, drag.yaw);
      _axis.crossVectors(UP, _off).normalize();
      if (_axis.lengthSq() > 0.001) _off.applyAxisAngle(_axis, drag.pitch);
      _p.copy(_t).add(_off);
    }

    camera.position.copy(_p);
    camera.lookAt(_t);
  });

  return null;
}
