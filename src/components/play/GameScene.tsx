import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { COLORS } from "@/lib/scene-state";
import { mapTexture } from "@/components/scene/textures";
import { PUZZLES, THEMES, type Role, type MapTheme, type ThemeId } from "@/lib/game/rules";

const HALF_W = 2;
const HALF_H = 2.5;
const MEET = new THREE.Vector3(0, 0.05, 0.03);
const glow = (hex: string, k = 2.2) => new THREE.Color(hex).multiplyScalar(k);
const goldGlow = glow(COLORS.gold, 2);

function Marker({ pos, solved, theme }: { pos: [number, number]; solved: boolean; theme: MapTheme }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.12);
  });
  return (
    <mesh ref={ref} position={[pos[0], pos[1], 0.05]}>
      <sphereGeometry args={[0.09, 16, 16]} />
      <meshBasicMaterial color={glow(solved ? theme.solved : theme.marker, solved ? 2 : 1.6)} toneMapped={false} />
    </mesh>
  );
}

function Half({ role, solved, groupRef, theme }: { role: Role; solved: number[]; groupRef: React.RefObject<THREE.Group | null>; theme: MapTheme }) {
  const tex = useMemo(() => mapTexture(role === "A" ? "left" : "right", false, theme), [role, theme]);
  return (
    <group ref={groupRef}>
      <mesh>
        <planeGeometry args={[HALF_W, HALF_H]} />
        <meshStandardMaterial map={tex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {PUZZLES.map((p) => <Marker key={p.id} pos={p.markers[role]} solved={solved.includes(p.id)} theme={theme} />)}
    </group>
  );
}

function Burst({ active }: { active: React.RefObject<number> }) {
  const COUNT = 260;
  const ref = useRef<THREE.Points>(null);
  const { pos, vel } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI, sp = 0.6 + Math.random() * 1.6;
      vel[i * 3] = Math.cos(a) * Math.sin(b) * sp;
      vel[i * 3 + 1] = Math.sin(a) * Math.sin(b) * sp;
      vel[i * 3 + 2] = Math.abs(Math.cos(b)) * sp;
    }
    return { pos, vel };
  }, []);
  useFrame(() => {
    const pts = ref.current;
    if (!pts) return;
    const t = active.current;
    pts.visible = t > 0;
    if (t <= 0) return;
    for (let i = 0; i < COUNT; i++) {
      const e = 1 - Math.exp(-t * 1.4);
      pos[i * 3] = MEET.x + vel[i * 3]! * e;
      pos[i * 3 + 1] = MEET.y + vel[i * 3 + 1]! * e - t * t * 0.03;
      pos[i * 3 + 2] = MEET.z + vel[i * 3 + 2]! * e;
    }
    pts.geometry.attributes["position"]!.needsUpdate = true;
    (pts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - t / 6);
  });
  return (
    <points ref={ref} visible={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry>
      <pointsMaterial color={goldGlow} size={0.06} transparent toneMapped={false} depthWrite={false} />
    </points>
  );
}

function Board({ role, solved, complete, theme }: { role: Role; solved: number[]; complete: boolean; theme: MapTheme }) {
  const mine = useRef<THREE.Group>(null);
  const theirs = useRef<THREE.Group>(null);
  const meet = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const burst = useRef(0);
  const other: Role = role === "A" ? "B" : "A";
  const thread = useMemo(() => {
    const pts = [
      new THREE.Vector3(-1.8, -1.1, 0.04),
      ...PUZZLES.map((p) => new THREE.Vector3(p.markers.A[0] - 1, p.markers.A[1], 0.04)),
      MEET.clone(),
      ...[...PUZZLES].reverse().map((p) => new THREE.Vector3(p.markers.B[0] + 1, p.markers.B[1], 0.04)),
      new THREE.Vector3(1.8, 1.1, 0.04),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.025, 8, false);
  }, []);
  const total = thread.index?.count ?? 0;

  useFrame(({ clock }, d) => {
    const dt = Math.min(d, 0.05);
    const time = clock.elapsedTime;
    if (complete) t.current += dt; else t.current = 0;
    const fly = Math.min(1, t.current / 1.6);
    const e = 1 - Math.pow(1 - fly, 3);
    const myX = role === "A" ? -1 : 1;
    const g = mine.current, o = theirs.current;
    if (g) {
      const float = 1 - e;
      g.position.set(myX * e, Math.sin(time) * 0.08 * float, 0);
      g.rotation.set(-0.35 * float + -0.15 * e, (role === "A" ? 0.2 : -0.2) * float, 0.04 * float);
    }
    if (o) {
      o.visible = complete;
      o.position.set(-myX * (1 + (1 - e) * 4), 0, -(1 - e) * 2);
      o.rotation.set(-0.15 * e, -myX * 0.8 * (1 - e), 0);
    }
    const draw = complete ? Math.min(1, Math.max(0, (t.current - 1.7) / 2.2)) : 0;
    thread.setDrawRange(0, Math.floor((total * draw) / 6) * 6);
    if (meet.current) {
      const on = draw >= 1 ? Math.min(1, (t.current - 3.9) * 2) : 0;
      meet.current.visible = on > 0;
      meet.current.scale.setScalar(on * (1 + Math.sin(time * 4) * 0.1));
    }
    burst.current = draw >= 1 ? t.current - 3.9 : 0;
  });

  return (
    <group rotation={[0, 0, 0]}>
      <Half role={role} solved={solved} groupRef={mine} theme={theme} />
      <Half role={other} solved={solved} groupRef={theirs} theme={theme} />
      <group rotation={[-0.15, 0, 0]}>
        <mesh geometry={thread}><meshBasicMaterial color={glow(theme.thread)} toneMapped={false} /></mesh>
        <mesh ref={meet} position={MEET} visible={false}>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshBasicMaterial color={goldGlow} toneMapped={false} />
        </mesh>
        <Burst active={burst} />
      </group>
    </group>
  );
}

export default function GameScene({ role, solved, complete, themeId }: { role: Role; solved: number[]; complete: boolean; themeId: ThemeId }) {
  const theme = THEMES[themeId];
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5], fov: 45 }} data-testid="game-canvas">
      <color attach="background" args={[theme.bg]} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[2, 3, 4]} intensity={1.2} />
      <Board role={role} solved={solved} complete={complete} theme={theme} />
    </Canvas>
  );
}
