import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { sceneState, COLORS } from "@/lib/scene-state";

const THREAD_CURVE = new THREE.CatmullRomCurve3(
  [
    [0, 0, 0], [1.6, 0.8, -6], [-1.4, -0.6, -13], [1.8, 1.2, -21], [-1.2, 0.4, -29],
    [1.2, -1, -37], [-1.6, 0.8, -45], [0.8, 0.2, -53], [0, 0, -60],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
);
const HOW_CAM = new THREE.Vector3(0, 0, -72);
const HOW_CENTER = new THREE.Vector3(0, 0, -80);
const TEAM_CAM = new THREE.Vector3(0, 0, -103);
const TEAM_CENTER = new THREE.Vector3(0, 0, -110);
const smooth = (t: number) => t * t * (3 - 2 * t);

function Thread() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.TubeGeometry(THREAD_CURVE, 600, 0.045, 10, false), []);
  const total = geo.index?.count ?? 0;
  useFrame(() => {
    const p = Math.max(0.3, Math.min(1, sceneState.legend * 1.05 + 0.08));
    geo.setDrawRange(0, Math.floor((total * p) / 6) * 6);
  });
  return (
    <mesh ref={ref} geometry={geo}>
      <meshBasicMaterial color={new THREE.Color(COLORS.crimson).multiplyScalar(2.4)} toneMapped={false} />
    </mesh>
  );
}

function Particles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() - 0.5) * 24;
      a[i * 3 + 1] = (Math.random() - 0.5) * 16;
      a[i * 3 + 2] = 8 - Math.random() * 130;
    }
    return a;
  }, [count]);
  useFrame((_, d) => {
    const pts = ref.current;
    if (!pts) return;
    pts.rotation.z += Math.min(d, 0.05) * 0.01;
    pts.position.y = Math.sin(performance.now() * 0.0002) * 0.4;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={new THREE.Color(COLORS.gold).multiplyScalar(1.6)} size={0.06} sizeAttenuation transparent opacity={0.85} toneMapped={false} depthWrite={false} />
    </points>
  );
}

function mapTexture(side: "left" | "right") {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 640;
  const g = c.getContext("2d")!;
  g.fillStyle = "#efe4d4"; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = "rgba(90,10,26,0.25)"; g.lineWidth = 1;
  for (let i = 0; i < 640; i += 32) { g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  for (let i = 0; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 640); g.stroke(); }
  g.strokeStyle = "rgba(90,10,26,0.6)"; g.lineWidth = 3;
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    let x = 0, y = 80 + k * 120;
    g.moveTo(x, y);
    while (x < 512) { x += 40; y += Math.sin(x * 0.03 + k) * 18; g.lineTo(x, y); }
    g.stroke();
  }
  g.strokeStyle = COLORS.crimson; g.lineWidth = 5; g.setLineDash([14, 10]);
  g.beginPath();
  if (side === "left") { g.moveTo(60, 560); g.bezierCurveTo(200, 420, 300, 380, 512, 320); }
  else { g.moveTo(0, 320); g.bezierCurveTo(180, 260, 300, 180, 440, 90); }
  g.stroke(); g.setLineDash([]);
  g.fillStyle = COLORS.crimson;
  g.beginPath(); g.arc(side === "left" ? 60 : 440, side === "left" ? 560 : 90, 12, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function MapHalves() {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const gap = useRef(3);
  const tex = useMemo(() => [mapTexture("left"), mapTexture("right")] as const, []);
  useFrame((state, d) => {
    const dt = Math.min(d, 0.05);
    const step = Math.min(3, Math.floor(sceneState.how * 4));
    const target = [3, 2, 1, 0][step] ?? 0;
    gap.current += (target - gap.current) * (1 - Math.exp(-(step === 3 ? 14 : 5) * dt));
    const t = state.clock.elapsedTime;
    const snapped = gap.current < 0.05;
    const float = snapped ? 0 : 1;
    if (left.current && right.current) {
      left.current.position.set(-1 - gap.current, Math.sin(t) * 0.15 * float, 0);
      right.current.position.set(1 + gap.current, Math.cos(t) * 0.15 * float, 0);
      left.current.rotation.set(0.1 * float, 0.25 * (gap.current / 3), -0.06 * float);
      right.current.rotation.set(-0.08 * float, -0.25 * (gap.current / 3), 0.06 * float);
    }
    if (glow.current) glow.current.opacity += ((snapped ? 0.55 : 0) - glow.current.opacity) * (1 - Math.exp(-6 * dt));
  });
  return (
    <group position={HOW_CENTER}>
      <group ref={left}>
        <mesh position={[0, 0, 0]}><planeGeometry args={[2, 2.5]} /><meshStandardMaterial map={tex[0]} roughness={0.8} side={THREE.DoubleSide} /></mesh>
      </group>
      <group ref={right}>
        <mesh><planeGeometry args={[2, 2.5]} /><meshStandardMaterial map={tex[1]} roughness={0.8} side={THREE.DoubleSide} /></mesh>
      </group>
      <mesh position={[0, 0, -0.1]}>
        <planeGeometry args={[4.6, 3.1]} />
        <meshBasicMaterial ref={glow} color={new THREE.Color(COLORS.gold).multiplyScalar(2)} transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  );
}

function cardTexture(name: string, initials: string) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 720;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, COLORS.wine); grad.addColorStop(1, COLORS.nearBlack);
  g.fillStyle = grad; g.fillRect(0, 0, 512, 720);
  g.strokeStyle = COLORS.gold; g.lineWidth = 4; g.strokeRect(20, 20, 472, 680);
  g.fillStyle = COLORS.crimson; g.beginPath(); g.arc(256, 260, 110, 0, Math.PI * 2); g.fill();
  g.fillStyle = COLORS.offWhite; g.textAlign = "center";
  g.font = "bold 90px 'Playfair Display', serif"; g.fillText(initials, 256, 290);
  const words = name.split(" ");
  g.font = "600 40px 'Playfair Display', serif";
  g.fillText(words.slice(0, 2).join(" "), 256, 470);
  g.fillText(words.slice(2).join(" "), 256, 520);
  g.fillStyle = COLORS.gold; g.font = "500 26px Inter, sans-serif"; g.fillText("CYBERDUO", 256, 620);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function TeamCards() {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => [cardTexture("Sagarjit Singh Batish", "SB"), cardTexture("Himesh Kumar Sehgal", "HS")] as const, []);
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.6, -1.2, 0.05), new THREE.Vector3(-0.6, -2, 0.4),
      new THREE.Vector3(0.6, -2, 0.4), new THREE.Vector3(1.6, -1.2, 0.05),
    ]);
    return new THREE.TubeGeometry(curve, 120, 0.035, 8, false);
  }, []);
  const total = geo.index?.count ?? 0;
  useFrame((state) => {
    const p = sceneState.team;
    const rot = 0.35 * smooth(Math.min(1, p * 1.5));
    const t = state.clock.elapsedTime;
    if (a.current) { a.current.rotation.y = rot; a.current.position.y = Math.sin(t * 0.8) * 0.08; }
    if (b.current) { b.current.rotation.y = -rot; b.current.position.y = Math.cos(t * 0.8) * 0.08; }
    geo.setDrawRange(0, Math.floor((total * Math.min(1, Math.max(0, p * 1.6 - 0.2))) / 6) * 6);
  });
  return (
    <group position={TEAM_CENTER}>
      <mesh ref={a} position={[-1.6, 0, 0]}><planeGeometry args={[2, 2.8]} /><meshStandardMaterial map={tex[0]} side={THREE.DoubleSide} roughness={0.5} /></mesh>
      <mesh ref={b} position={[1.6, 0, 0]}><planeGeometry args={[2, 2.8]} /><meshStandardMaterial map={tex[1]} side={THREE.DoubleSide} roughness={0.5} /></mesh>
      <mesh geometry={geo}><meshBasicMaterial color={new THREE.Color(COLORS.crimson).multiplyScalar(2.4)} toneMapped={false} /></mesh>
    </group>
  );
}

const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const p2 = new THREE.Vector3();
const l2 = new THREE.Vector3();

function CameraRig({ narrow }: { narrow: boolean }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame((_, d) => {
    const dt = Math.min(d, 0.05);
    const lp = Math.min(0.96, sceneState.legend * 0.96);
    THREAD_CURVE.getPointAt(lp, tmpPos);
    THREAD_CURVE.getPointAt(Math.min(1, lp + 0.04), tmpLook);
    tmpPos.add(p2.set(0, 0.4, sceneState.legend < 0.02 ? 6 : 6 - 3 * Math.min(1, sceneState.legend * 6)));
    const back = narrow ? 3 : 0;
    const he = smooth(sceneState.howEnter);
    tmpPos.lerp(p2.copy(HOW_CAM).setZ(HOW_CAM.z + back), he);
    tmpLook.lerp(HOW_CENTER, he);
    const te = smooth(sceneState.teamEnter);
    tmpPos.lerp(l2.copy(TEAM_CAM).setZ(TEAM_CAM.z + back), te);
    tmpLook.lerp(TEAM_CENTER, te);
    tmpPos.x += sceneState.mouseX * 0.5;
    tmpPos.y += sceneState.mouseY * 0.35;
    const k = 1 - Math.exp(-4 * dt);
    camera.position.lerp(tmpPos, k);
    look.current.lerp(tmpLook, k);
    camera.lookAt(look.current);
  });
  return null;
}

export default function Scene({ low }: { low: boolean }) {
  const [ready, setReady] = useState(false);
  const narrow = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <div className="fixed inset-0 -z-0 pointer-events-none" data-scene-ready={ready ? "" : undefined}>
      <Canvas
        dpr={[1, low ? 1.5 : 2]}
        camera={{ position: [0, 0.4, 6], fov: 55, near: 0.1, far: 200 }}
        gl={{ antialias: !low, powerPreference: "high-performance" }}
        onCreated={() => requestAnimationFrame(() => setReady(true))}
      >
        <color attach="background" args={[COLORS.nearBlack]} />
        <fog attach="fog" args={[COLORS.nearBlack, 8, 38]} />
        <ambientLight intensity={0.5} />
        <pointLight position={[0, 3, -76]} intensity={40} color={COLORS.gold} />
        <pointLight position={[0, 3, -106]} intensity={40} color="#ffd9c8" />
        <Environment resolution={64}>
          <Lightformer intensity={1.5} position={[0, 5, 0]} scale={[10, 10, 1]} />
          <Lightformer intensity={0.8} color={COLORS.crimson} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
        </Environment>
        <CameraRig narrow={narrow} />
        <Thread />
        <Particles count={low ? 400 : 1600} />
        <MapHalves />
        <TeamCards />
        {!low && (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.6} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
