import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { CORRIDOR_LENGTH_M, getTrackFrame, type TrackFrame } from '../../data/demoRailway';
import { advanceSimulation, simRuntime, syncTelemetry, useSimulationStore } from '../../store/simulationStore';
import { makeRadialTexture, makeTextTexture } from '../../utils/three';

const LOCO_LEN = 19.0;
const CAR_LEN = 17.4;
const GAP = 1.05;
const LOCO_WHEEL_R = 0.46;
const CAR_WHEEL_R = 0.43;
const U_C1 = (LOCO_LEN / 2 + GAP + CAR_LEN / 2) / CORRIDOR_LENGTH_M;
const U_C2 = U_C1 + (CAR_LEN + GAP) / CORRIDOR_LENGTH_M;

const _look = new THREE.Vector3();

type Mats = Record<string, THREE.MeshStandardMaterial>;

function useTrainMaterials(): Mats {
  const mats = useMemo(() => {
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    return {
      body: std({ color: '#1e3f2b', metalness: 0.5, roughness: 0.4, envMapIntensity: 1.1 }),
      bodyAlt: std({ color: '#22462f', metalness: 0.5, roughness: 0.42, envMapIntensity: 1.1 }),
      dark: std({ color: '#101713', metalness: 0.6, roughness: 0.52, envMapIntensity: 0.9 }),
      darker: std({ color: '#0b100d', metalness: 0.55, roughness: 0.62 }),
      roof: std({ color: '#0e1b14', metalness: 0.45, roughness: 0.6 }),
      glass: std({
        color: '#05100b',
        metalness: 0.85,
        roughness: 0.07,
        emissive: new THREE.Color('#123a27'),
        emissiveIntensity: 0.55,
        envMapIntensity: 1.8,
      }),
      steel: std({ color: '#262f2a', metalness: 0.9, roughness: 0.32, envMapIntensity: 1.4 }),
      champagne: std({
        color: '#c6ad78',
        metalness: 0.75,
        roughness: 0.3,
        emissive: new THREE.Color('#3a2e18'),
        emissiveIntensity: 0.25,
        envMapIntensity: 1.3,
      }),
      emerald: std({
        color: '#20c982',
        emissive: new THREE.Color('#20c982'),
        emissiveIntensity: 1.8,
        roughness: 0.3,
        metalness: 0.2,
      }),
      headlight: std({
        color: '#ffe9c2',
        emissive: new THREE.Color('#ffd99a'),
        emissiveIntensity: 3.2,
        roughness: 0.2,
      }),
      amber: std({
        color: '#eba43b',
        emissive: new THREE.Color('#eba43b'),
        emissiveIntensity: 2.0,
        roughness: 0.3,
      }),
      red: std({
        color: '#ea514a',
        emissive: new THREE.Color('#ea514a'),
        emissiveIntensity: 2.0,
        roughness: 0.3,
      }),
    } as Mats;
  }, []);

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
    [mats],
  );
  return mats;
}

/* ------------------------------------------------------------------ */
/* Bogie                                                               */
/* ------------------------------------------------------------------ */

interface BogieProps {
  position: [number, number, number];
  axles: number;
  wheelGeo: THREE.BufferGeometry;
  axleGeo: THREE.BufferGeometry;
  wheelRadius: number;
  mats: Mats;
  registerWheel: (m: THREE.Mesh | null) => void;
}

function Bogie({ position, axles, wheelGeo, axleGeo, wheelRadius, mats, registerWheel }: BogieProps) {
  const spacing = axles === 3 ? 1.5 : 1.2;
  const zs = Array.from({ length: axles }, (_, i) => (i - (axles - 1) / 2) * spacing);
  return (
    <group position={position}>
      <RoundedBox args={[2.2, 0.4, axles === 3 ? 4.5 : 3.9]} radius={0.06} smoothness={2} position={[0, 0.82, 0]} material={mats.darker} castShadow />
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.0, 0.62, 0]} material={mats.dark} castShadow>
          <boxGeometry args={[0.15, 0.44, axles === 3 ? 4.3 : 3.7]} />
        </mesh>
      ))}
      {zs.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh geometry={axleGeo} position={[0, wheelRadius, 0]} material={mats.steel} />
          {[-0.78, 0.78].map((x) => (
            <mesh
              key={x}
              ref={registerWheel}
              geometry={wheelGeo}
              position={[x, wheelRadius, 0]}
              material={mats.steel}
              castShadow
            />
          ))}
          {[-1.06, 1.06].map((x) => (
            <mesh key={x} position={[x, wheelRadius, 0]} material={mats.dark}>
              <boxGeometry args={[0.2, 0.24, 0.32]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Locomotive                                                          */
/* ------------------------------------------------------------------ */

interface VehicleProps {
  mats: Mats;
  wheelGeo: THREE.BufferGeometry;
  axleGeo: THREE.BufferGeometry;
  registerWheel: (m: THREE.Mesh | null) => void;
}

function Locomotive({ mats, wheelGeo, axleGeo, registerWheel }: VehicleProps) {
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.2, 60);
    return o;
  }, []);
  const glowTex = useMemo(() => makeRadialTexture('rgba(255,238,205,1)', 'rgba(255,214,150,0.38)', 96), []);
  const liveryTex = useMemo(
    () =>
      makeTextTexture('TRACKSENSE', {
        width: 768,
        height: 128,
        color: '#F3F3EA',
        font: '700 78px Sora, Inter, Arial, sans-serif',
      }),
    [],
  );
  const lensGeo = useMemo(() => new THREE.CylinderGeometry(0.13, 0.13, 0.08, 18).rotateX(Math.PI / 2), []);

  useEffect(() => {
    if (spotRef.current) spotRef.current.target = spotTarget;
  }, [spotTarget]);

  useEffect(
    () => () => {
      glowTex.dispose();
      liveryTex.dispose();
      lensGeo.dispose();
    },
    [glowTex, liveryTex, lensGeo],
  );

  const headlights: [number, number, number][] = [
    [-1.0, 2.28, 9.04],
    [1.0, 2.28, 9.04],
    [0, 2.6, 9.04],
  ];

  return (
    <group>
      {/* Underframe + buffer beams */}
      <RoundedBox args={[2.92, 0.36, 18.6]} radius={0.06} smoothness={2} position={[0, 1.04, 0]} material={mats.dark} castShadow receiveShadow />
      <mesh position={[0, 1.0, 9.0]} material={mats.darker} castShadow>
        <boxGeometry args={[2.96, 0.62, 0.34]} />
      </mesh>
      <mesh position={[0, 1.0, -9.0]} material={mats.darker} castShadow>
        <boxGeometry args={[2.96, 0.62, 0.34]} />
      </mesh>
      {/* Rear drawbar */}
      <mesh position={[0, 0.95, -9.35]} material={mats.dark}>
        <boxGeometry args={[0.26, 0.22, 1.3]} />
      </mesh>
      {/* Walkway edges */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.53, 1.27, -1.1]} material={mats.dark}>
          <boxGeometry args={[0.2, 0.06, 16.8]} />
        </mesh>
      ))}

      {/* Cab, hood and nose */}
      <RoundedBox args={[3.0, 2.95, 3.0]} radius={0.1} smoothness={2} position={[0, 2.75, 4.35]} material={mats.body} castShadow receiveShadow />
      <RoundedBox args={[2.8, 2.3, 11.9]} radius={0.1} smoothness={2} position={[0, 2.5, -2.7]} material={mats.body} castShadow receiveShadow />
      <RoundedBox args={[2.72, 1.7, 3.0]} radius={0.12} smoothness={2} position={[0, 1.98, 7.5]} material={mats.body} castShadow />
      <mesh position={[0, 2.93, 8.05]} rotation={[0.24, 0, 0]} material={mats.body} castShadow>
        <boxGeometry args={[2.6, 0.09, 1.5]} />
      </mesh>
      {/* Cab / nose connector */}
      <mesh position={[0, 1.72, 5.95]} material={mats.darker}>
        <boxGeometry args={[2.76, 0.8, 0.35]} />
      </mesh>

      {/* Windshield panes */}
      {[-0.7, 0.7].map((x) => (
        <RoundedBox
          key={x}
          args={[1.18, 0.86, 0.08]}
          radius={0.04}
          smoothness={2}
          position={[x, 3.42, 5.88]}
          rotation={[-0.07, 0, 0]}
          material={mats.glass}
        />
      ))}
      {/* Windshield centre pillar */}
      <mesh position={[0, 3.42, 5.9]} material={mats.dark}>
        <boxGeometry args={[0.12, 0.92, 0.06]} />
      </mesh>

      {/* Side cab windows */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[4.95, 3.85].map((z) => (
            <RoundedBox
              key={z}
              args={[0.06, 0.74, 0.78]}
              radius={0.03}
              smoothness={2}
              position={[side * 1.505, 3.36, z]}
              material={mats.glass}
            />
          ))}
          {/* cab door seam */}
          <mesh position={[side * 1.508, 2.6, 3.28]} material={mats.champagne}>
            <boxGeometry args={[0.02, 2.1, 0.035]} />
          </mesh>
          <mesh position={[side * 1.508, 2.6, 5.42]} material={mats.champagne}>
            <boxGeometry args={[0.02, 2.1, 0.035]} />
          </mesh>
          {/* handrails */}
          <mesh position={[side * 1.57, 2.28, 4.35]} material={mats.champagne}>
            <boxGeometry args={[0.035, 0.035, 2.8]} />
          </mesh>
          {[3.05, 5.65].map((z) => (
            <mesh key={z} position={[side * 1.57, 1.82, z]} material={mats.champagne}>
              <boxGeometry args={[0.035, 0.92, 0.035]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Nose grille + front details */}
      {[2.02, 2.2, 2.38].map((y) => (
        <mesh key={y} position={[0, y, 9.02]} material={mats.darker}>
          <boxGeometry args={[1.15, 0.07, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, 1.5, 9.03]} material={mats.dark}>
        <boxGeometry args={[2.2, 0.24, 0.08]} />
      </mesh>
      {/* step irons under buffer */}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.72, 9.05]} material={mats.dark}>
          <boxGeometry args={[0.34, 0.06, 0.24]} />
        </mesh>
      ))}

      {/* Headlight housings, lenses and glow */}
      {headlights.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 0, -0.04]} material={mats.darker}>
            <boxGeometry args={[0.44, 0.4, 0.1]} />
          </mesh>
          <mesh geometry={lensGeo} material={mats.headlight} />
          <sprite position={[0, 0, 0.16]} scale={[1.5, 1.5, 1]}>
            <spriteMaterial
              map={glowTex}
              color="#ffdca0"
              transparent
              opacity={0.72}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        </group>
      ))}
      {/* Amber marker lights */}
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 1.46, 9.03]} material={mats.amber}>
          <boxGeometry args={[0.18, 0.1, 0.06]} />
        </mesh>
      ))}

      {/* Warm headlight beam */}
      <spotLight
        ref={spotRef}
        position={[0, 2.4, 9.2]}
        color="#ffd9a0"
        intensity={340}
        angle={0.44}
        penumbra={0.72}
        distance={105}
        decay={1.45}
      />
      <primitive object={spotTarget} />

      {/* Roof equipment */}
      <RoundedBox args={[1.55, 0.32, 1.25]} radius={0.06} smoothness={2} position={[0, 3.78, 1.55]} material={mats.bodyAlt} castShadow />
      <RoundedBox args={[1.55, 0.3, 1.25]} radius={0.06} smoothness={2} position={[0, 3.77, -1.15]} material={mats.bodyAlt} castShadow />
      {[1.15, 1.55, 1.95].map((z) => (
        <mesh key={z} position={[0, 3.95, z]} material={mats.darker}>
          <boxGeometry args={[1.3, 0.05, 0.09]} />
        </mesh>
      ))}
      {/* Radiator fan */}
      <mesh position={[0, 3.7, -6.2]} material={mats.dark} castShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.14, 22]} />
      </mesh>
      <mesh position={[0, 3.78, -6.2]} material={mats.darker}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 16]} />
      </mesh>
      {/* Exhaust */}
      <mesh position={[0, 3.92, -4.5]} material={mats.darker} castShadow>
        <cylinderGeometry args={[0.16, 0.19, 0.55, 14]} />
      </mesh>
      <mesh position={[0, 3.7, -8.3]} material={mats.dark}>
        <boxGeometry args={[1.2, 0.16, 0.5]} />
      </mesh>
      {/* Roof conduits */}
      {[-0.85, 0.85].map((x) => (
        <mesh key={x} position={[x, 3.71, -2.6]} material={mats.darker}>
          <boxGeometry args={[0.055, 0.055, 9.6]} />
        </mesh>
      ))}
      {/* Beacon lights + antenna */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 4.3, 4.85]} material={mats.emerald}>
          <cylinderGeometry args={[0.07, 0.09, 0.14, 12]} />
        </mesh>
      ))}
      <mesh position={[0, 4.85, 0.4]} material={mats.steel}>
        <cylinderGeometry args={[0.02, 0.03, 1.15, 8]} />
      </mesh>

      {/* Livery: champagne + emerald bands */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 1.512, 2.0, 4.35]} material={mats.champagne}>
            <boxGeometry args={[0.02, 0.11, 2.95]} />
          </mesh>
          <mesh position={[side * 1.512, 2.16, 4.35]} material={mats.emerald}>
            <boxGeometry args={[0.02, 0.035, 2.95]} />
          </mesh>
          <mesh position={[side * 1.412, 2.0, -2.7]} material={mats.champagne}>
            <boxGeometry args={[0.02, 0.11, 11.85]} />
          </mesh>
          <mesh position={[side * 1.412, 2.16, -2.7]} material={mats.emerald}>
            <boxGeometry args={[0.02, 0.035, 11.85]} />
          </mesh>
          <mesh position={[side * 1.372, 2.0, 7.5]} material={mats.champagne}>
            <boxGeometry args={[0.02, 0.11, 2.9]} />
          </mesh>
          {/* Livery text */}
          <mesh position={[side * 1.425, 3.04, -1.35]} rotation={[0, side * (Math.PI / 2), 0]}>
            <planeGeometry args={[4.3, 0.72]} />
            <meshBasicMaterial map={liveryTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.74, 9.05]} material={mats.champagne}>
        <boxGeometry args={[2.5, 0.11, 0.02]} />
      </mesh>
      <mesh position={[0, 1.88, 9.05]} material={mats.emerald}>
        <boxGeometry args={[2.3, 0.035, 0.02]} />
      </mesh>

      {/* Bogies */}
      <Bogie position={[0, 0, 5.55]} axles={3} wheelGeo={wheelGeo} axleGeo={axleGeo} wheelRadius={LOCO_WHEEL_R} mats={mats} registerWheel={registerWheel} />
      <Bogie position={[0, 0, -5.55]} axles={3} wheelGeo={wheelGeo} axleGeo={axleGeo} wheelRadius={LOCO_WHEEL_R} mats={mats} registerWheel={registerWheel} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Carriage                                                            */
/* ------------------------------------------------------------------ */

function WindowRow({ mats }: { mats: Mats }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const geo = useMemo(() => new THREE.BoxGeometry(0.06, 0.74, 1.36), []);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let i = 0;
    for (const side of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        dummy.position.set(side * 1.462, 3.08, -6 + k * 2);
        dummy.updateMatrix();
        mesh.setMatrixAt(i++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <instancedMesh ref={ref} args={[geo, mats.glass, 14]} frustumCulled={false} />;
}

interface CarriageProps extends VehicleProps {
  variant: 'inspection' | 'telemetry';
}

function Carriage({ mats, wheelGeo, axleGeo, registerWheel, variant }: CarriageProps) {
  const bodyMat = variant === 'inspection' ? mats.body : mats.bodyAlt;
  const labelTex = useMemo(
    () =>
      makeTextTexture(variant === 'inspection' ? 'UT / MFL INSPECTION' : 'TELEMETRY LINK', {
        width: 768,
        height: 112,
        color: variant === 'inspection' ? '#F3F3EA' : '#C6AD78',
        font: '600 50px Sora, Inter, Arial, sans-serif',
      }),
    [variant],
  );
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  return (
    <group>
      {/* Underframe and drawbars */}
      <RoundedBox args={[2.82, 0.32, 16.9]} radius={0.05} smoothness={2} position={[0, 1.06, 0]} material={mats.dark} castShadow receiveShadow />
      <mesh position={[0, 0.95, 8.9]} material={mats.dark}>
        <boxGeometry args={[0.26, 0.22, 1.25]} />
      </mesh>
      <mesh position={[0, 0.95, -8.9]} material={mats.dark}>
        <boxGeometry args={[0.26, 0.22, 1.25]} />
      </mesh>
      {/* Gangways */}
      <mesh position={[0, 2.45, 8.34]} material={mats.darker}>
        <boxGeometry args={[1.35, 1.95, 0.16]} />
      </mesh>
      {variant === 'inspection' && (
        <mesh position={[0, 2.45, -8.34]} material={mats.darker}>
          <boxGeometry args={[1.35, 1.95, 0.16]} />
        </mesh>
      )}

      {/* Body and roof */}
      <RoundedBox args={[2.9, 2.55, 16.6]} radius={0.14} smoothness={2} position={[0, 2.55, 0]} material={bodyMat} castShadow receiveShadow />
      <RoundedBox args={[2.72, 0.26, 16.5]} radius={0.12} smoothness={2} position={[0, 3.9, 0]} material={mats.roof} castShadow />
      <RoundedBox args={[1.5, 0.2, 2.0]} radius={0.05} smoothness={2} position={[0, 4.08, 3.4]} material={mats.dark} />
      <RoundedBox args={[1.5, 0.2, 2.0]} radius={0.05} smoothness={2} position={[0, 4.08, -3.4]} material={mats.dark} />

      <WindowRow mats={mats} />

      {/* Doors + livery bands + labels */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-7.3, 7.3].map((z) => (
            <RoundedBox
              key={z}
              args={[0.05, 2.05, 0.95]}
              radius={0.02}
              smoothness={2}
              position={[side * 1.452, 2.6, z]}
              material={mats.bodyAlt}
            />
          ))}
          <mesh position={[side * 1.464, 2.08, 0]} material={mats.champagne}>
            <boxGeometry args={[0.02, 0.09, 16.55]} />
          </mesh>
          <mesh position={[side * 1.464, 1.93, 0]} material={mats.emerald}>
            <boxGeometry args={[0.02, 0.035, 16.55]} />
          </mesh>
          <mesh position={[side * 1.47, 2.55, variant === 'inspection' ? 0.4 : -0.2]} rotation={[0, side * (Math.PI / 2), 0]}>
            <planeGeometry args={[4.5, 0.62]} />
            <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          {/* end door seams */}
          <mesh position={[side * 1.464, 3.0, 8.2]} material={mats.champagne}>
            <boxGeometry args={[0.02, 1.7, 0.035]} />
          </mesh>
        </group>
      ))}

      {variant === 'inspection' ? (
        <group>
          {/* Underbody inspection sensor sleds */}
          {[-3.9, 3.9].map((z) => (
            <group key={z} position={[0, 0, z]}>
              <RoundedBox args={[2.15, 0.22, 0.56]} radius={0.05} smoothness={2} position={[0, 0.4, 0]} material={mats.dark} castShadow />
              <mesh position={[0, 0.26, 0]} material={mats.emerald}>
                <boxGeometry args={[1.7, 0.05, 0.1]} />
              </mesh>
              {[-0.82, 0.82].map((x) => (
                <mesh key={x} position={[x, 0.62, 0]} material={mats.darker}>
                  <boxGeometry args={[0.09, 0.44, 0.9]} />
                </mesh>
              ))}
            </group>
          ))}
          {/* Status indicator lamps */}
          {[-1, 1].map((side) =>
            [-4.6, -2.4, 2.4, 4.6].map((z, idx) => (
              <mesh key={`${side}-${z}`} position={[side * 1.47, 1.74, z]} material={idx % 2 === 0 ? mats.emerald : mats.amber}>
                <boxGeometry args={[0.025, 0.08, 0.14]} />
              </mesh>
            )),
          )}
          {/* Roof inspection sensor module */}
          <RoundedBox args={[1.2, 0.28, 2.6]} radius={0.06} smoothness={2} position={[0, 4.14, 6.2]} material={mats.bodyAlt} />
          <mesh position={[0, 4.32, 6.2]} material={mats.emerald}>
            <boxGeometry args={[0.9, 0.035, 0.12]} />
          </mesh>
        </group>
      ) : (
        <group>
          {/* Telemetry mast and dome */}
          <mesh position={[0, 4.9, -1.4]} material={mats.steel}>
            <cylinderGeometry args={[0.035, 0.055, 1.5, 10]} />
          </mesh>
          <mesh position={[0, 5.72, -1.4]} material={mats.amber}>
            <sphereGeometry args={[0.075, 10, 8]} />
          </mesh>
          <mesh position={[0, 4.32, 2.2]} material={mats.champagne}>
            <sphereGeometry args={[0.27, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          {/* Tail lamps */}
          {[-1.0, 1.0].map((x) => (
            <mesh key={x} position={[x, 1.58, -8.43]} material={mats.red}>
              <boxGeometry args={[0.16, 0.14, 0.05]} />
            </mesh>
          ))}
          {/* Side antenna panels */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 1.468, 1.72, 1.5]} material={mats.champagne}>
              <boxGeometry args={[0.025, 0.16, 1.3]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Bogies */}
      <Bogie position={[0, 0, 5.6]} axles={2} wheelGeo={wheelGeo} axleGeo={axleGeo} wheelRadius={CAR_WHEEL_R} mats={mats} registerWheel={registerWheel} />
      <Bogie position={[0, 0, -5.6]} axles={2} wheelGeo={wheelGeo} axleGeo={axleGeo} wheelRadius={CAR_WHEEL_R} mats={mats} registerWheel={registerWheel} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Train: moves along the shared spline every frame                    */
/* ------------------------------------------------------------------ */

interface TrainProps {
  focusRef?: React.MutableRefObject<THREE.Vector3>;
}

function placeVehicle(group: THREE.Group | null, u: number, frame: TrackFrame) {
  if (!group) return;
  getTrackFrame(u, frame);
  group.position.copy(frame.position);
  _look.copy(frame.position).add(frame.tangent);
  group.lookAt(_look);
}

/**
 * Moves a locomotive and two connected carriages along the track spline using
 * arc-length parameterisation. Position is updated directly in useFrame; no
 * React state updates happen at frame rate.
 */
export function Train({ focusRef }: TrainProps) {
  const locoRef = useRef<THREE.Group>(null);
  const car1Ref = useRef<THREE.Group>(null);
  const car2Ref = useRef<THREE.Group>(null);
  const locoWheels = useRef<Set<THREE.Mesh>>(new Set());
  const carWheels = useRef<Set<THREE.Mesh>>(new Set());
  const frameRef = useRef<TrackFrame>({
    position: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
    yaw: 0,
  });

  const mats = useTrainMaterials();
  const wheelGeoLoco = useMemo(() => new THREE.CylinderGeometry(LOCO_WHEEL_R, LOCO_WHEEL_R, 0.14, 20).rotateZ(Math.PI / 2), []);
  const wheelGeoCar = useMemo(() => new THREE.CylinderGeometry(CAR_WHEEL_R, CAR_WHEEL_R, 0.13, 20).rotateZ(Math.PI / 2), []);
  const axleGeoLoco = useMemo(() => new THREE.CylinderGeometry(0.075, 0.075, 1.56, 10).rotateZ(Math.PI / 2), []);
  const axleGeoCar = useMemo(() => new THREE.CylinderGeometry(0.07, 0.07, 1.56, 10).rotateZ(Math.PI / 2), []);

  useEffect(
    () => () => {
      wheelGeoLoco.dispose();
      wheelGeoCar.dispose();
      axleGeoLoco.dispose();
      axleGeoCar.dispose();
    },
    [wheelGeoLoco, wheelGeoCar, axleGeoLoco, axleGeoCar],
  );

  const registerLoco = useCallback((m: THREE.Mesh | null) => {
    if (m) locoWheels.current.add(m);
  }, []);
  const registerCar = useCallback((m: THREE.Mesh | null) => {
    if (m) carWheels.current.add(m);
  }, []);

  useFrame((_, dt) => {
    advanceSimulation(dt);
    syncTelemetry(performance.now());

    placeVehicle(locoRef.current, simRuntime.u, frameRef.current);
    placeVehicle(car1Ref.current, simRuntime.u - U_C1, frameRef.current);
    placeVehicle(car2Ref.current, simRuntime.u - U_C2, frameRef.current);

    const state = useSimulationStore.getState();
    if (state.playing) {
      const dist = Math.min(dt, 0.1) * (state.speedKmh / 3.6);
      locoWheels.current.forEach((w) => {
        w.rotation.x -= dist / LOCO_WHEEL_R;
      });
      carWheels.current.forEach((w) => {
        w.rotation.x -= dist / CAR_WHEEL_R;
      });
    }

    if (focusRef && locoRef.current) focusRef.current.copy(locoRef.current.position);
  });

  return (
    <>
      <group ref={locoRef}>
        <Locomotive mats={mats} wheelGeo={wheelGeoLoco} axleGeo={axleGeoLoco} registerWheel={registerLoco} />
      </group>
      <group ref={car1Ref}>
        <Carriage variant="inspection" mats={mats} wheelGeo={wheelGeoCar} axleGeo={axleGeoCar} registerWheel={registerCar} />
      </group>
      <group ref={car2Ref}>
        <Carriage variant="telemetry" mats={mats} wheelGeo={wheelGeoCar} axleGeo={axleGeoCar} registerWheel={registerCar} />
      </group>
    </>
  );
}

export const TRAIN_DIMENSIONS = { LOCO_LEN, CAR_LEN, GAP };
