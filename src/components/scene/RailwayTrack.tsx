import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  CORRIDOR_LENGTH_M,
  GAUGE_M,
  formatChainage,
  getTrackFrame,
  type TrackFrame,
} from '../../data/demoRailway';
import { useSimulationStore } from '../../store/simulationStore';
import { getTrackSections } from '../../services/maintenanceService';
import type { Condition, TrackSection } from '../../types';
import {
  BALLAST_PROFILE,
  RAIL_BASE_Y,
  buildRailGeometry,
  makeBallastTexture,
  makeTextTexture,
  sweepAlongTrack,
} from '../../utils/three';

const SLEEPER_SPACING = 0.75;
const SLEEPER_COUNT = Math.floor(CORRIDOR_LENGTH_M / SLEEPER_SPACING);
const MAST_SPACING = 60;
const MAST_COUNT = Math.floor(CORRIDOR_LENGTH_M / MAST_SPACING);
const POST_SPACING = 200;
const POST_COUNT = Math.floor(CORRIDOR_LENGTH_M / POST_SPACING);

function buildInstances(count: number, spacingM: number, place: (f: TrackFrame, i: number, dummy: THREE.Object3D) => void): THREE.Matrix4[] {
  const dummy = new THREE.Object3D();
  const frame = getTrackFrame(0);
  const out: THREE.Matrix4[] = [];
  for (let i = 0; i < count; i++) {
    getTrackFrame((i * spacingM) / CORRIDOR_LENGTH_M, frame);
    dummy.position.copy(frame.position);
    dummy.rotation.set(0, frame.yaw, 0);
    dummy.scale.set(1, 1, 1);
    place(frame, i, dummy);
    dummy.updateMatrix();
    out.push(dummy.matrix.clone());
  }
  return out;
}

function useInstances(ref: React.RefObject<THREE.InstancedMesh>, matrices: THREE.Matrix4[], deps: unknown[]) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const RISK_COLORS: Record<Condition, string> = {
  healthy: '#20C982',
  warning: '#EBA43B',
  critical: '#EA514A',
};

/** Two continuous swept steel rails with adjustable transparency. */
function Rails() {
  const leftGeo = useMemo(() => buildRailGeometry('left'), []);
  const rightGeo = useMemo(() => buildRailGeometry('right'), []);
  const railOpacity = useSimulationStore((s) => s.railOpacity);

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#7f9187',
        metalness: 0.9,
        roughness: 0.3,
        envMapIntensity: 1.5,
        transparent: true,
        opacity: 1,
      }),
    [],
  );

  useEffect(() => {
    material.opacity = railOpacity;
    material.depthWrite = railOpacity > 0.85;
    material.needsUpdate = true;
  }, [railOpacity, material]);

  useEffect(
    () => () => {
      leftGeo.dispose();
      rightGeo.dispose();
      material.dispose();
    },
    [leftGeo, rightGeo, material],
  );

  return (
    <group>
      <mesh geometry={leftGeo} material={material} castShadow receiveShadow />
      <mesh geometry={rightGeo} material={material} castShadow receiveShadow />
    </group>
  );
}

function Ballast() {
  const geo = useMemo(() => {
    const g = sweepAlongTrack(BALLAST_PROFILE, 300, { closedProfile: false, uvAlong: 90, uvAcross: 4 });
    return g;
  }, []);
  const tex = useMemo(() => {
    const t = makeBallastTexture();
    t.repeat.set(1, 1);
    return t;
  }, []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tex, color: '#9aa69c', roughness: 1, metalness: 0, envMapIntensity: 0.25 }),
    [tex],
  );
  useEffect(
    () => () => {
      geo.dispose();
      material.dispose();
      tex.dispose();
    },
    [geo, material, tex],
  );
  return <mesh geometry={geo} material={material} receiveShadow />;
}

function CableTrough() {
  const geo = useMemo(
    () =>
      sweepAlongTrack(
        [
          [2.36, -0.06],
          [2.36, 0.2],
          [2.78, 0.2],
          [2.78, -0.12],
        ],
        220,
        { closedProfile: false, uvAlong: 40 },
      ),
    [],
  );
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow={false} receiveShadow>
      <meshStandardMaterial color="#4a564e" roughness={0.9} metalness={0.05} />
    </mesh>
  );
}

function Catenary() {
  const poleRef = useRef<THREE.InstancedMesh>(null!);
  const armRef = useRef<THREE.InstancedMesh>(null!);
  const poleGeo = useMemo(() => new THREE.BoxGeometry(0.2, 7.6, 0.2).translate(0, 3.8, 0), []);
  const armGeo = useMemo(() => new THREE.BoxGeometry(3.7, 0.08, 0.08).translate(0, 0, 0), []);
  const wireGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const pts2: THREE.Vector3[] = [];
    for (let i = 0; i < 260; i++) {
      const f = getTrackFrame(i / 260);
      pts.push(new THREE.Vector3(f.position.x, 5.5, f.position.z));
      pts2.push(new THREE.Vector3(f.position.x, 6.45, f.position.z));
    }
    const g1 = new THREE.BufferGeometry().setFromPoints(pts);
    const g2 = new THREE.BufferGeometry().setFromPoints(pts2);
    return { g1, g2 };
  }, []);

  const poleMatrices = useMemo(
    () =>
      buildInstances(MAST_COUNT, MAST_SPACING, (f, _i, d) => {
        d.position.addScaledVector(f.right, 3.55);
        d.position.y = 0;
      }),
    [],
  );
  const armMatrices = useMemo(
    () =>
      buildInstances(MAST_COUNT, MAST_SPACING, (f, _i, d) => {
        d.position.addScaledVector(f.right, 1.75);
        d.position.y = 6.45;
      }),
    [],
  );
  useInstances(poleRef, poleMatrices, [poleMatrices]);
  useInstances(armRef, armMatrices, [armMatrices]);

  useEffect(
    () => () => {
      poleGeo.dispose();
      armGeo.dispose();
      wireGeo.g1.dispose();
      wireGeo.g2.dispose();
    },
    [poleGeo, armGeo, wireGeo],
  );

  return (
    <group>
      <instancedMesh ref={poleRef} args={[poleGeo, undefined, MAST_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#25332b" roughness={0.7} metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[armGeo, undefined, MAST_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#2b3a31" roughness={0.7} metalness={0.45} />
      </instancedMesh>
      <lineLoop geometry={wireGeo.g1}>
        <lineBasicMaterial color="#5c6e63" transparent opacity={0.55} />
      </lineLoop>
      <lineLoop geometry={wireGeo.g2}>
        <lineBasicMaterial color="#4c5d53" transparent opacity={0.45} />
      </lineLoop>
    </group>
  );
}

function ChainagePosts() {
  const visible = useSimulationStore((s) => s.chainagePosts);
  const focusChainage = useSimulationStore((s) => s.focusChainage);
  const [hovered, setHovered] = useState<number | null>(null);

  const postGeo = useMemo(() => new THREE.BoxGeometry(0.08, 1.3, 0.08), []);
  const signGeo = useMemo(() => new THREE.PlaneGeometry(0.86, 0.36), []);
  const hitGeo = useMemo(() => new THREE.PlaneGeometry(1.2, 1.6), []);

  const posts = useMemo(() => {
    const f = getTrackFrame(0);
    return Array.from({ length: POST_COUNT }, (_, i) => {
      const u = (i * POST_SPACING) / CORRIDOR_LENGTH_M;
      getTrackFrame(u, f);
      const pos = f.position.clone().addScaledVector(f.right, -3.1);
      const tex = makeTextTexture(formatChainage(i * POST_SPACING), {
        width: 384,
        height: 160,
        color: '#F3F3EA',
        bg: '#0c1912',
        border: '#20C982',
        font: '600 50px Sora, Inter, Arial, sans-serif',
      });
      return { u, pos, yaw: f.yaw, tex, label: formatChainage(i * POST_SPACING) };
    });
  }, []);

  useEffect(
    () => () => {
      postGeo.dispose();
      signGeo.dispose();
      hitGeo.dispose();
      posts.forEach((p) => p.tex.dispose());
    },
    [postGeo, signGeo, hitGeo, posts],
  );

  useEffect(() => {
    document.body.style.cursor = hovered !== null ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  if (!visible) return null;

  return (
    <group>
      {posts.map((p, i) => (
        <group key={p.label} position={[p.pos.x, 0, p.pos.z]} rotation={[0, p.yaw - Math.PI / 2, 0]}>
          <mesh geometry={postGeo} position={[0, 0.22, 0]} castShadow={false}>
            <meshStandardMaterial color="#27362d" roughness={0.7} metalness={0.4} />
          </mesh>
          <mesh
            geometry={signGeo}
            position={[0, 1.14, 0.05]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (e.delta < 6) focusChainage(p.u);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(i);
            }}
            onPointerOut={() => setHovered((h) => (h === i ? null : h))}
          >
            <meshBasicMaterial
              map={p.tex}
              transparent
              side={THREE.DoubleSide}
              toneMapped={false}
              color={hovered === i ? '#ffffff' : '#c9d6cd'}
            />
          </mesh>
          <mesh
            geometry={hitGeo}
            position={[0, 0.9, 0.06]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (e.delta < 6) focusChainage(p.u);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(i);
            }}
            onPointerOut={() => setHovered((h) => (h === i ? null : h))}
          >
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function RiskOverlay() {
  const visible = useSimulationStore((s) => s.riskOverlay);
  const [sections, setSections] = useState<TrackSection[]>([]);

  useEffect(() => {
    let alive = true;
    getTrackSections().then((s) => {
      if (alive) setSections(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  const ribbons = useMemo(() => {
    const area: Record<Condition, THREE.BufferGeometry[]> = { healthy: [], warning: [], critical: [] };
    const edges: Record<Condition, THREE.BufferGeometry[]> = { healthy: [], warning: [], critical: [] };
    sections.forEach((s) => {
      const end = s.endM / CORRIDOR_LENGTH_M;
      area[s.condition].push(
        sweepAlongTrack(
          [
            [-2.25, 0.46],
            [2.25, 0.46],
          ],
          28,
          { closedProfile: false, uStart: s.startU, uEnd: end },
        ),
      );
      edges[s.condition].push(
        sweepAlongTrack(
          [
            [-2.38, 0.5],
            [-2.26, 0.5],
          ],
          28,
          { closedProfile: false, uStart: s.startU, uEnd: end },
        ),
      );
      edges[s.condition].push(
        sweepAlongTrack(
          [
            [2.26, 0.5],
            [2.38, 0.5],
          ],
          28,
          { closedProfile: false, uStart: s.startU, uEnd: end },
        ),
      );
    });
    return { area, edges };
  }, [sections]);

  useEffect(
    () => () => {
      (Object.keys(ribbons.area) as Condition[]).forEach((k) => {
        ribbons.area[k].forEach((g) => g.dispose());
        ribbons.edges[k].forEach((g) => g.dispose());
      });
    },
    [ribbons],
  );

  if (!visible) return null;

  return (
    <group>
      {(['healthy', 'warning', 'critical'] as Condition[]).map((cond) => (
        <group key={cond}>
          {ribbons.area[cond].map((g, i) => (
            <mesh key={`a${i}`} geometry={g} renderOrder={2}>
              <meshBasicMaterial
                color={RISK_COLORS[cond]}
                transparent
                opacity={cond === 'healthy' ? 0.028 : cond === 'warning' ? 0.07 : 0.085}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}
          {ribbons.edges[cond].map((g, i) => (
            <mesh key={`e${i}`} geometry={g} renderOrder={2}>
              <meshBasicMaterial
                color={RISK_COLORS[cond]}
                transparent
                opacity={cond === 'healthy' ? 0.5 : 0.75}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

interface RailwayTrackProps {
  showRisk?: boolean;
  showPosts?: boolean;
  onRiskVisible?: () => void;
}

/**
 * Procedural railway corridor: rails, instanced sleepers, clipped fasteners,
 * crushed-stone ballast, cable trough, catenary, chainage posts and risk ribbons.
 */
export function RailwayTrack({ showRisk = true, showPosts = true }: RailwayTrackProps) {
  const sleeperRef = useRef<THREE.InstancedMesh>(null!);
  const clipRef = useRef<THREE.InstancedMesh>(null!);

  const sleeperGeo = useMemo(() => new THREE.BoxGeometry(2.6, 0.16, 0.24), []);
  const clipGeo = useMemo(() => new THREE.BoxGeometry(0.28, 0.05, 0.22), []);

  const sleeperMatrices = useMemo(
    () =>
      buildInstances(SLEEPER_COUNT, SLEEPER_SPACING, (_f, _i, d) => {
        d.position.y = 0.14;
      }),
    [],
  );
  const clipMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const f = getTrackFrame(0);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      getTrackFrame((i * SLEEPER_SPACING) / CORRIDOR_LENGTH_M, f);
      for (const side of [1, -1]) {
        dummy.position.copy(f.position).addScaledVector(f.right, side * (GAUGE_M / 2 + 0.05));
        dummy.position.y = RAIL_BASE_Y - 0.02;
        dummy.rotation.set(0, f.yaw, 0);
        dummy.updateMatrix();
        arr.push(dummy.matrix.clone());
      }
    }
    return arr;
  }, []);

  useInstances(sleeperRef, sleeperMatrices, [sleeperMatrices]);
  useInstances(clipRef, clipMatrices, [clipMatrices]);

  useEffect(
    () => () => {
      sleeperGeo.dispose();
      clipGeo.dispose();
    },
    [sleeperGeo, clipGeo],
  );

  return (
    <group>
      <Ballast />
      <mesh geometry={sleeperGeo} visible={false} />
      <instancedMesh ref={sleeperRef} args={[sleeperGeo, undefined, SLEEPER_COUNT]} frustumCulled={false} receiveShadow castShadow>
        <meshStandardMaterial color="#59645d" roughness={0.92} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={clipRef} args={[clipGeo, undefined, SLEEPER_COUNT * 2]} frustumCulled={false}>
        <meshStandardMaterial color="#3a463f" roughness={0.55} metalness={0.65} />
      </instancedMesh>
      <CableTrough />
      <Rails />
      <Catenary />
      {showPosts && <ChainagePosts />}
      {showRisk && <RiskOverlay />}
    </group>
  );
}

/** Small pulsing marker used in the landing cutaway (not required to render). */
export function usePulseOpacity(base: number, amp: number, speed = 1) {
  const ref = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (ref.current) ref.current.opacity = base + Math.sin(state.clock.elapsedTime * speed) * amp;
  });
  return ref;
}
