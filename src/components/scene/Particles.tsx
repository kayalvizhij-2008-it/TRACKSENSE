import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CORRIDOR_LENGTH_M, getTrackFrame } from '../../data/demoRailway';
import { simRuntime, useSimulationStore } from '../../store/simulationStore';

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uRise;
  attribute float aRand;
  varying float vFade;
  varying float vGold;
  void main() {
    vec3 p = position;
    float speed = 0.045 + 0.05 * fract(aRand * 7.13);
    float life = fract(aRand * 3.7 + uTime * speed);
    p.y = position.y + life * uRise;
    p.x += sin(uTime * 0.6 + aRand * 41.0 + life * 3.0) * 0.34;
    p.z += cos(uTime * 0.45 + aRand * 23.0 + life * 2.0) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (0.55 + fract(aRand * 13.0)) * (16.0 / max(1.5, -mv.z));
    gl_Position = projectionMatrix * mv;
    vFade = smoothstep(0.0, 0.2, life) * (1.0 - smoothstep(0.7, 1.0, life));
    vGold = step(0.9, fract(aRand * 31.7));
  }
`;

const FRAG = /* glsl */ `
  uniform float uOpacity;
  varying float vFade;
  varying float vGold;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    vec3 col = mix(vec3(0.259, 0.902, 0.627), vec3(0.776, 0.678, 0.471), vGold);
    gl_FragColor = vec4(col, a * vFade * uOpacity);
  }
`;

function makePointsGeometry(count: number, range: { x: number; y: number; zMin: number; zMax: number }, seed: number) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const aRand = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() * 2 - 1) * range.x;
    positions[i * 3 + 1] = (rand() * 2 - 1) * range.y;
    positions[i * 3 + 2] = range.zMin + rand() * (range.zMax - range.zMin);
    aRand[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 1));
  return geo;
}

/**
 * Inspection particles that rise gently around the inspected rail path and
 * follow the locomotive. Emerald primary, champagne as a small accent.
 */
export function RailParticles() {
  const count = useSimulationStore((s) => (s.quality === 'low' ? 110 : 220));
  const enabled = useSimulationStore((s) => s.particles);
  const groupRef = useRef<THREE.Group>(null);
  const frame = useMemo(
    () => ({ position: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), yaw: 0 }),
    [],
  );

  const geo = useMemo(() => makePointsGeometry(count, { x: 2.8, y: 0, zMin: -18, zMax: 12 }, 424242), [count]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 5.2 },
      uRise: { value: 4.4 },
      uOpacity: { value: 0.9 },
    }),
    [],
  );

  useEffect(
    () => () => {
      geo.dispose();
    },
    [geo],
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;
    // anchor particles a little ahead of the locomotive
    getTrackFrame(simRuntime.u + 7 / CORRIDOR_LENGTH_M, frame);
    g.position.set(frame.position.x, 0.08, frame.position.z);
    g.rotation.y = frame.yaw;
  });

  if (!enabled) return null;

  return (
    <group ref={groupRef}>
      <points geometry={geo} frustumCulled={false}>
        <shaderMaterial
          vertexShader={VERT}
          fragmentShader={FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}

/**
 * Ambient dust field that follows the camera, so the atmosphere reads in
 * every camera mode without paying for a corridor-wide particle volume.
 */
export function DustParticles({ opacity = 0.42 }: { opacity?: number }) {
  const count = useSimulationStore((s) => (s.quality === 'low' ? 110 : 240));
  const enabled = useSimulationStore((s) => s.particles);
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const geo = useMemo(() => makePointsGeometry(count, { x: 17, y: 1.5, zMin: -17, zMax: 17 }, 909090), [count]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 3.2 },
      uRise: { value: 4.0 },
      uOpacity: { value: opacity },
    }),
    [opacity],
  );

  useEffect(
    () => () => {
      geo.dispose();
    },
    [geo],
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;
    g.position.set(camera.position.x, camera.position.y - 1.5, camera.position.z);
    g.rotation.y = state.clock.elapsedTime * 0.012;
  });

  if (!enabled) return null;

  return (
    <group ref={groupRef}>
      <points geometry={geo} frustumCulled={false}>
        <shaderMaterial
          vertexShader={VERT}
          fragmentShader={FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
