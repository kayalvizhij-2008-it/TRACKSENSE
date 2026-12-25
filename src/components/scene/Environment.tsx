import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment as DreiEnvironment, Lightformer } from '@react-three/drei';
import { getTrackFrame } from '../../data/demoRailway';

/** Seeded PRNG for deterministic scenery placement. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  void main() {
    float h = normalize(vDir).y;
    vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.5, h));
    vec3 sunDir = normalize(vec3(-0.45, 0.07, -0.85));
    float glow = pow(max(dot(normalize(vDir), sunDir), 0.0), 6.0);
    col += uGlow * glow * 0.42;
    float band = smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.16, 0.42, h));
    col += uGlow * band * 0.05;
    gl_FragColor = vec4(col, 1.0);
  }
`;

interface EnvironmentProps {
  focusRef: React.MutableRefObject<THREE.Vector3>;
  quality: 'high' | 'low';
  envIntensity?: number;
}

/**
 * Cinematic forest-corridor lighting, procedural sky dome, hills and tree line.
 * No blue light sources are used anywhere.
 */
export function Environment({ focusRef, quality, envIntensity = 1 }: EnvironmentProps) {
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const sunTarget = useMemo(() => new THREE.Object3D(), []);
  const treeMeshRef = useRef<THREE.InstancedMesh>(null);
  const hillMeshRef = useRef<THREE.InstancedMesh>(null);
  const { scene } = useThree();

  const skyUniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#050d09') },
      uHorizon: { value: new THREE.Color('#232b1c') },
      uGlow: { value: new THREE.Color('#c6ad78') },
    }),
    [],
  );

  const { treeMatrices, hillMatrices } = useMemo(() => {
    const rand = rng(987654);
    const dummy = new THREE.Object3D();
    const trees: THREE.Matrix4[] = [];
    const hills: THREE.Matrix4[] = [];
    const treeCount = quality === 'low' ? 90 : 170;
    for (let i = 0; i < treeCount; i++) {
      const u = rand();
      const f = getTrackFrame(u);
      const side = rand() > 0.5 ? 1 : -1;
      const lateral = side * (9 + rand() * 42);
      dummy.position.set(f.position.x + f.right.x * lateral, 0, f.position.z + f.right.z * lateral);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      const s = 0.7 + rand() * 1.3;
      dummy.scale.set(s, s * (0.9 + rand() * 0.7), s);
      dummy.updateMatrix();
      trees.push(dummy.matrix.clone());
    }
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + rand() * 0.25;
      const dist = 520 + rand() * 260;
      dummy.position.set(Math.cos(angle) * dist, -6, -500 + Math.sin(angle) * dist * 1.25);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(150 + rand() * 130, 34 + rand() * 44, 120 + rand() * 110);
      dummy.updateMatrix();
      hills.push(dummy.matrix.clone());
    }
    return { treeMatrices: trees, hillMatrices: hills };
  }, [quality]);

  const treeGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(1.5, 7.5, 6, 1);
    g.translate(0, 3.4, 0);
    return g;
  }, []);
  const hillGeo = useMemo(() => new THREE.SphereGeometry(1, 18, 10), []);

  useLayoutEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, matrices: THREE.Matrix4[]) => {
      if (!mesh) return;
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    apply(treeMeshRef.current, treeMatrices);
    apply(hillMeshRef.current, hillMatrices);
  }, [treeMatrices, hillMatrices]);

  useEffect(() => {
    const light = sunRef.current;
    if (light) light.target = sunTarget;
  }, [sunTarget]);

  useEffect(() => {
    scene.environmentIntensity = envIntensity;
  }, [scene, envIntensity]);

  useFrame(() => {
    const sun = sunRef.current;
    if (!sun) return;
    const f = focusRef.current;
    sun.position.set(f.x + 26, 54, f.z + 20);
    sunTarget.position.copy(f);
    sunTarget.updateMatrixWorld();
  });

  const start = focusRef.current;

  return (
    <>
      <color attach="background" args={['#060d09']} />
      <fogExp2 attach="fog" args={['#0c1711', 0.0082]} />

      <primitive object={sunTarget} />
      <hemisphereLight args={['#c8e6d5', '#06100a', 0.68]} />
      <ambientLight intensity={0.32} color="#9fd9bd" />
      <directionalLight
        ref={sunRef}
        position={[start.x + 26, 54, start.z + 20]}
        color="#ffe2b8"
        intensity={2.6}
        castShadow={quality === 'high'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />

      {quality === 'high' && (
        <DreiEnvironment resolution={64} frames={1}>
          <color attach="background" args={['#07100b']} />
          <Lightformer intensity={2.2} color="#d6f5e4" position={[0, 8, -6]} scale={[14, 5, 1]} />
          <Lightformer intensity={1.2} color="#42e6a0" position={[12, 4, 4]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} />
          <Lightformer intensity={1.3} color="#c6ad78" position={[-12, 3, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer intensity={0.5} color="#18382a" position={[0, -6, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
        </DreiEnvironment>
      )}

      {/* Sky dome */}
      <mesh frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[1500, 28, 16]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </mesh>

      {/* Ground */}
      <mesh position={[0, -0.42, -450]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1500, 48]} />
        <meshStandardMaterial color="#0a130d" roughness={1} metalness={0} />
      </mesh>

      {/* Distant hills */}
      <instancedMesh ref={hillMeshRef} args={[hillGeo, undefined, hillMatrices.length]} frustumCulled={false}>
        <meshStandardMaterial color="#0b1710" roughness={1} metalness={0} />
      </instancedMesh>

      {/* Low-poly forest silhouette */}
      <instancedMesh ref={treeMeshRef} args={[treeGeo, undefined, treeMatrices.length]} frustumCulled={false}>
        <meshStandardMaterial color="#0d1f15" roughness={0.95} metalness={0} />
      </instancedMesh>
    </>
  );
}
