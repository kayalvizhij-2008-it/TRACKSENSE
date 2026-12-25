import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import type { CameraMode, InspectionEvent } from '../../types';
import { getTrackFrame, railPointAt, type TrackFrame } from '../../data/demoRailway';
import { focusRuntime, simRuntime, useSimulationStore } from '../../store/simulationStore';
import { smoothstep } from '../../utils/format';

const _desiredPos = new THREE.Vector3();
const _desiredTgt = new THREE.Vector3();
const _finalTgt = new THREE.Vector3();

function computePresetPose(mode: CameraMode, frame: TrackFrame, outPos: THREE.Vector3, outTgt: THREE.Vector3) {
  const p = frame.position;
  const F = frame.tangent;
  const R = frame.right;
  if (mode === 'front') {
    outPos.set(p.x, 3.4, p.z).addScaledVector(F, 22).addScaledVector(R, 4.2);
    outTgt.set(p.x, 2.6, p.z).addScaledVector(F, 2);
  } else if (mode === 'side') {
    outPos.set(p.x, 3.9, p.z).addScaledVector(F, 2).addScaledVector(R, 17);
    outTgt.set(p.x, 2.4, p.z).addScaledVector(F, 1);
  } else if (mode === 'elevated') {
    outPos.set(p.x, 20, p.z).addScaledVector(F, -16).addScaledVector(R, 9);
    outTgt.set(p.x, 2, p.z).addScaledVector(F, 12);
  } else {
    // isometric
    outPos.set(p.x, 16, p.z).addScaledVector(F, -24).addScaledVector(R, 22);
    outTgt.set(p.x, 2.2, p.z).addScaledVector(F, 3);
  }
}

interface CameraRigProps {
  events: InspectionEvent[];
}

/**
 * Digital Twin camera controller.
 * Presets blend smoothly toward train-relative viewpoints using a GSAP-driven
 * blend factor; Free Exploration enables OrbitControls and GSAP flies to
 * selected defects or chainage posts.
 */
export function CameraRig({ events }: CameraRigProps) {
  const cameraMode = useSimulationStore((s) => s.cameraMode);
  const selectedDefectId = useSimulationStore((s) => s.selectedDefectId);
  const focusToken = useSimulationStore((s) => s.focusToken);
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const frame = useMemo<TrackFrame>(
    () => ({ position: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), yaw: 0 }),
    [],
  );
  const blend = useRef({ k: 1, fromPos: new THREE.Vector3(), fromTgt: new THREE.Vector3() });
  const lookRef = useRef(new THREE.Vector3(0, 2, 0));
  const lastFreeMode = useRef<CameraMode | null>(null);
  const firstRun = useRef(true);

  const flyTo = (pos: THREE.Vector3, tgt: THREE.Vector3, duration = 1.6) => {
    const controls = controlsRef.current;
    gsap.killTweensOf(camera.position);
    if (controls) {
      gsap.killTweensOf(controls.target);
      controls.enabled = false;
    }
    const targetObj = controls ? controls.target : lookRef.current;
    gsap.to(camera.position, {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.lookAt(targetObj);
      },
    });
    gsap.to(targetObj, {
      x: tgt.x,
      y: tgt.y,
      z: tgt.z,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.lookAt(targetObj);
      },
      onComplete: () => {
        lookRef.current.copy(targetObj);
        const c = controlsRef.current;
        if (c) {
          c.enabled = true;
          c.update();
        }
      },
    });
  };

  // React to camera mode, defect focus and chainage focus changes.
  useEffect(() => {
    const controls = controlsRef.current;
    if (cameraMode !== 'free') {
      if (controls) controls.enabled = false;
      gsap.killTweensOf(camera.position);
      if (controls) gsap.killTweensOf(controls.target);
      if (firstRun.current) {
        // Place the camera immediately so the first painted frame is composed.
        firstRun.current = false;
        getTrackFrame(simRuntime.u, frame);
        computePresetPose(cameraMode, frame, _desiredPos, _desiredTgt);
        camera.position.copy(_desiredPos);
        lookRef.current.copy(_desiredTgt);
        camera.lookAt(_desiredTgt);
        if (controls) controls.target.copy(_desiredTgt);
        blend.current.k = 1;
        blend.current.fromPos.copy(_desiredPos);
        blend.current.fromTgt.copy(_desiredTgt);
        return;
      }
      blend.current.fromPos.copy(camera.position);
      blend.current.fromTgt.copy(lookRef.current);
      gsap.killTweensOf(blend.current);
      gsap.fromTo(blend.current, { k: 0 }, { k: 1, duration: 1.5, ease: 'power3.inOut' });
      return;
    }

    // Free exploration mode
    const ev = selectedDefectId ? events.find((e) => e.id === selectedDefectId) : undefined;
    if (ev) {
      const railPos = railPointAt(ev.u, ev.railSide, 0.4);
      const f = getTrackFrame(ev.u);
      const sideSign = ev.railSide === 'LEFT RAIL' ? 1 : -1;
      const pos = railPos
        .clone()
        .addScaledVector(f.right, sideSign * 3.3)
        .addScaledVector(f.tangent, 2.7)
        .add(new THREE.Vector3(0, 1.35, 0));
      const tgt = railPos.clone().add(new THREE.Vector3(0, 0.15, 0));
      flyTo(pos, tgt);
      return;
    }
    if (focusRuntime.chainageU != null) {
      const u = focusRuntime.chainageU;
      focusRuntime.chainageU = null;
      const f = getTrackFrame(u);
      const pos = f.position
        .clone()
        .addScaledVector(f.right, -8.5)
        .addScaledVector(f.tangent, 6.5)
        .add(new THREE.Vector3(0, 4.4, 0));
      const tgt = f.position.clone().addScaledVector(f.right, -3.0).add(new THREE.Vector3(0, 0.85, 0));
      flyTo(pos, tgt, 1.5);
      return;
    }
    // Default orbit around the locomotive
    getTrackFrame(simRuntime.u, frame);
    const pos = frame.position
      .clone()
      .addScaledVector(frame.tangent, 17)
      .addScaledVector(frame.right, 12)
      .add(new THREE.Vector3(0, 7.5, 0));
    const tgt = frame.position.clone().add(new THREE.Vector3(0, 2.2, 0));
    flyTo(pos, tgt, 1.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraMode, focusToken, events, selectedDefectId]);

  useEffect(
    () => () => {
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(blend.current);
      const c = controlsRef.current;
      if (c) gsap.killTweensOf(c.target);
    },
    [camera],
  );

  useFrame(() => {
    const controls = controlsRef.current;
    if (cameraMode === 'free') {
      if (controls) {
        controls.update();
        lookRef.current.copy(controls.target);
      }
      lastFreeMode.current = 'free';
      return;
    }

    lastFreeMode.current = cameraMode;
    getTrackFrame(simRuntime.u, frame);
    computePresetPose(cameraMode, frame, _desiredPos, _desiredTgt);
    const k = smoothstep(blend.current.k);
    camera.position.lerpVectors(blend.current.fromPos, _desiredPos, k);
    _finalTgt.lerpVectors(blend.current.fromTgt, _desiredTgt, k);
    lookRef.current.copy(_finalTgt);
    camera.lookAt(_finalTgt);
    if (controls) {
      controls.target.copy(_finalTgt);
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={cameraMode === 'free'}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.65}
      zoomSpeed={0.8}
      panSpeed={0.7}
      minDistance={2.2}
      maxDistance={120}
      maxPolarAngle={Math.PI / 2 - 0.035}
      target={[0, 2, 0]}
    />
  );
}
