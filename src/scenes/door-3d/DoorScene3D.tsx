"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type DoorParticles = "dust" | "confetti";

/**
 * Signature 3D opening "Bab" (Prestige): a light arched door stands in front of the template's own
 * animated scene. The leaves swing open, light pours through, a little gold dust (or confetti for
 * parties) drifts out, and the camera walks through the doorway into the invitation.
 *
 * The canvas is transparent: what is seen through the doorway is the real page background (the
 * template scene), so stepping through hands over to the open invitation with no cut.
 * Procedural geometry only, no model or texture download, no tone mapping (colours match 2D).
 */
export default function DoorScene3D({
  onDone,
  particles = "dust",
}: {
  onDone: () => void;
  particles?: DoorParticles;
}) {
  const colors = useMemo(() => readPalette(), []);
  return (
    <div aria-hidden className="absolute inset-0">
      <Canvas
        flat
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.65, 8], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={1.5} />
        <directionalLight position={[2.5, 5, 4]} intensity={0.9} />
        <Door colors={colors} particles={particles} onDone={onDone} />
      </Canvas>
    </div>
  );
}

const T_OPEN = [0.35, 1.9] as const; // leaves swing
const T_WALK = [1.25, 3.0] as const; // camera walks through
const T_END = 3.1;

function Door({
  colors,
  particles,
  onDone,
}: {
  colors: Palette3D;
  particles: DoorParticles;
  onDone: () => void;
}) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const veil = useRef<THREE.MeshBasicMaterial>(null);
  const dust = useRef<THREE.Points>(null);
  const start = useRef<number | null>(null);
  const finished = useRef(false);

  const wall = useMemo(() => archWall(1.25, 2.1, 0.12), []);
  const ring = useMemo(() => archRing(1.25 - 0.12, 2.1, 0.05), []);
  const leaf = useMemo(() => leafShapes(1.13, 2.1), []);
  const panel = useMemo(() => leafPanel(0.86, 1.95), []);
  const glowTex = useMemo(() => radialTexture(), []);
  const leafColor = useMemo(() => new THREE.Color(colors.light).lerp(new THREE.Color(colors.mid), 0.22), [colors]);
  const dustData = useMemo(() => makeDust(particles, colors), [particles, colors]);

  useFrame(({ clock, camera }, delta) => {
    if (start.current === null) start.current = clock.elapsedTime;
    const t = clock.elapsedTime - start.current;

    const open = easeOutBack(clamp((t - T_OPEN[0]) / (T_OPEN[1] - T_OPEN[0])));
    if (left.current) left.current.rotation.y = -open * 1.75;
    if (right.current) right.current.rotation.y = open * 1.75;

    // Light pours through while the leaves open, then softens as we step in.
    if (veil.current) veil.current.opacity = 0.85 * Math.sin(Math.PI * clamp((t - 0.45) / 2.2));

    const walk = easeInOut(clamp((t - T_WALK[0]) / (T_WALK[1] - T_WALK[0])));
    // Starts framed like the 2D door of the closed screen (same size and centre), then steps through.
    camera.position.set(0, 1.65 - walk * 0.3, 8 - walk * 8.7);
    camera.lookAt(0, 1.65 - walk * 0.3, -3);

    if (dust.current) {
      const pos = dust.current.geometry.attributes.position as THREE.BufferAttribute;
      const out = clamp((t - 0.8) / 1.5); // dust flows out of the doorway once it opens
      for (let i = 0; i < pos.count; i++) {
        const s = dustData.speed[i];
        let y = pos.getY(i) + s * delta * (particles === "confetti" ? -0.6 : 0.35);
        let z = pos.getZ(i) + out * s * delta * 1.8;
        if (y > 3.6) y = 0.1;
        if (y < 0) y = 3.4;
        if (z > 4) z = -0.6;
        pos.setY(i, y);
        pos.setZ(i, z);
        pos.setX(i, dustData.x[i] + Math.sin(t * 0.9 + i) * 0.06);
      }
      pos.needsUpdate = true;
    }

    if (t > T_END && !finished.current) {
      finished.current = true;
      onDone();
    }
  });

  return (
    <group>
      {/* Floor in front of the wall only: behind the doorway the page's own scene shows through. */}
      <mesh position={[0, -0.01, 5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 10]} />
        <meshBasicMaterial color={colors.light} />
      </mesh>
      <mesh>
        <extrudeGeometry args={[wall, { depth: 0.35, bevelEnabled: false }]} />
        <meshLambertMaterial color={colors.light} emissive={colors.light} emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.36]}>
        <extrudeGeometry args={[ring, { depth: 0.02, bevelEnabled: false }]} />
        <meshBasicMaterial color={colors.deep} />
      </mesh>
      <mesh position={[0, 1.6, 0.05]}>
        <planeGeometry args={[2.6, 3.6]} />
        <meshBasicMaterial ref={veil} map={glowTex} color="#ffffff" transparent opacity={0} depthWrite={false} />
      </mesh>
      {(["left", "right"] as const).map((side) => {
        const sign = side === "left" ? 1 : -1;
        return (
          <group key={side} ref={side === "left" ? left : right} position={[-sign * 1.13, 0, 0.17]}>
            <mesh>
              <extrudeGeometry
                args={[leaf[side], { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 }]}
              />
              <meshLambertMaterial color={leafColor} emissive={leafColor} emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[sign * 0.565, 0, 0.09]}>
              <extrudeGeometry args={[panel, { depth: 0.005, bevelEnabled: false }]} />
              <meshBasicMaterial color={colors.deep} transparent opacity={0.45} />
            </mesh>
            <mesh position={[sign * 1.0, 1.15, 0.12]}>
              <sphereGeometry args={[0.035, 16, 16]} />
              <meshBasicMaterial color={colors.deep} />
            </mesh>
          </group>
        );
      })}
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustData.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[dustData.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={particles === "confetti" ? 0.07 : 0.045}
          map={glowTex}
          vertexColors
          transparent
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

interface Palette3D {
  light: string;
  sky: string;
  mid: string;
  deep: string;
  accent: string;
}

function readPalette(): Palette3D {
  const s = getComputedStyle(
    document.documentElement.querySelector("[style*='--inv-deep']") ?? document.documentElement,
  );
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    light: v("--inv-light", "#F7F9FB"),
    sky: v("--inv-sky", "#CFE6F5"),
    mid: v("--inv-mid", "#BFD8E6"),
    deep: v("--inv-deep", "#1F5FD6"),
    accent: v("--inv-accent", "#2EC4B6"),
  };
}

/** Gold dust (accent, warm white) or confetti (palette colours), spread around the doorway. */
function makeDust(kind: DoorParticles, c: Palette3D) {
  const n = kind === "confetti" ? 90 : 120;
  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const speed = new Float32Array(n);
  const x = new Float32Array(n);
  const tones = (kind === "confetti" ? [c.accent, c.mid, c.deep, c.sky] : [c.accent, c.accent, "#ffffff"]).map(
    (h) => new THREE.Color(h),
  );
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    x[i] = (rnd() - 0.5) * 2.4;
    positions.set([x[i], rnd() * 3.4, -0.4 + rnd() * 0.5], i * 3);
    tones[i % tones.length].toArray(colors, i * 3);
    speed[i] = 0.4 + rnd() * 0.8;
  }
  return { positions, colors, speed, x };
}

/** Soft round sprite drawn once on a small canvas (no texture download). */
function radialTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Arch path (half-width r, spring height h above y0) from the bottom left. */
function archPath(p: THREE.Path, r: number, h: number, y0 = 0) {
  p.moveTo(-r, y0);
  p.lineTo(-r, y0 + h);
  p.absarc(0, y0 + h, r, Math.PI, 0, true);
  p.lineTo(r, y0);
  p.lineTo(-r, y0);
}

/** Wall with an arched opening. */
function archWall(w: number, h: number, t: number): THREE.Shape {
  const outer = new THREE.Shape();
  outer.moveTo(-8, -1);
  outer.lineTo(8, -1);
  outer.lineTo(8, 8);
  outer.lineTo(-8, 8);
  outer.lineTo(-8, -1);
  const hole = new THREE.Path();
  archPath(hole, w - t, h);
  outer.holes.push(hole);
  return outer;
}

/** Thin outline just around the opening (the door frame line). */
function archRing(r: number, h: number, line: number): THREE.Shape {
  const outer = new THREE.Shape();
  archPath(outer, r + line, h);
  const hole = new THREE.Path();
  archPath(hole, r, h);
  outer.holes.push(hole);
  return outer;
}

/** Two leaves hinged at the sides; each fills half the arch. */
function leafShapes(w: number, h: number) {
  const left = new THREE.Shape();
  left.moveTo(0, 0);
  left.lineTo(w, 0);
  left.lineTo(w, h + w);
  left.absarc(w, h, w, Math.PI / 2, Math.PI, false);
  left.lineTo(0, 0);
  const right = new THREE.Shape();
  right.moveTo(0, 0);
  right.lineTo(-w, 0);
  right.lineTo(-w, h + w);
  right.absarc(-w, h, w, Math.PI / 2, 0, true);
  right.lineTo(0, 0);
  return { left, right };
}

/** Inset panel outline drawn on each leaf (a thin arched frame). */
function leafPanel(w: number, h: number): THREE.Shape {
  const half = w / 2;
  const outer = new THREE.Shape();
  archPath(outer, half, h * 0.62, 0.2);
  const hole = new THREE.Path();
  archPath(hole, half - 0.02, h * 0.62 - 0.02, 0.22);
  outer.holes.push(hole);
  return outer;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOutBack = (x: number) => {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return x <= 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
