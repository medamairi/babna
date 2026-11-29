"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Signature 3D opening "Bab" (Prestige): a modern arched door in the template palette swings
 * open and the camera moves through it. Procedural geometry only (no model download), so the
 * scene stays well under the 400 KB budget. Colours come from the --inv-* CSS variables.
 */
export default function DoorScene3D({ onDone }: { onDone: () => void }) {
  const colors = useMemo(() => readPalette(), []);
  return (
    <div aria-hidden className="absolute inset-0" style={{ background: colors.sky }}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.4, 6], fov: 45 }}
        gl={{ antialias: true, powerPreference: "low-power" }}
      >
        <color attach="background" args={[colors.sky]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 4]} intensity={1.1} />
        <pointLight position={[0, 1.6, -1.5]} intensity={6} color={colors.accent} distance={8} />
        <Door colors={colors} onDone={onDone} />
      </Canvas>
    </div>
  );
}

function Door({ colors, onDone }: { colors: Palette3D; onDone: () => void }) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);
  const finished = useRef(false);

  const frame = useMemo(() => archShape(1.25, 2.1, 0.12), []);
  const leaf = useMemo(() => leafShape(), []);

  useFrame(({ clock, camera }) => {
    if (start.current === null) start.current = clock.elapsedTime;
    const t = clock.elapsedTime - start.current;
    const open = easeInOut(clamp((t - 0.3) / 1.6));
    if (left.current) left.current.rotation.y = -open * 1.9;
    if (right.current) right.current.rotation.y = open * 1.9;
    const travel = easeInOut(clamp((t - 1.2) / 1.6));
    camera.position.z = 6 - travel * 6.5;
    camera.position.y = 1.4 - travel * 0.2;
    camera.lookAt(0, 1.3, -2);
    if (t > 3 && !finished.current) {
      finished.current = true;
      onDone();
    }
  });

  return (
    <group>
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color={colors.light} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <extrudeGeometry args={[frame, { depth: 0.35, bevelEnabled: false }]} />
        <meshStandardMaterial color={colors.light} />
      </mesh>
      <mesh position={[0, 1.6, -0.6]}>
        <planeGeometry args={[3, 3.4]} />
        <meshBasicMaterial color={colors.accent} />
      </mesh>
      <group ref={left} position={[-1.13, 0, 0.17]}>
        <mesh position={[0, 0, 0]}>
          <extrudeGeometry args={[leaf.left, { depth: 0.08, bevelEnabled: false }]} />
          <meshStandardMaterial color={colors.deep} />
        </mesh>
      </group>
      <group ref={right} position={[1.13, 0, 0.17]}>
        <mesh position={[0, 0, 0]}>
          <extrudeGeometry args={[leaf.right, { depth: 0.08, bevelEnabled: false }]} />
          <meshStandardMaterial color={colors.deep} />
        </mesh>
      </group>
    </group>
  );
}

interface Palette3D {
  light: string;
  sky: string;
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
    deep: v("--inv-deep", "#1F5FD6"),
    accent: v("--inv-accent", "#2EC4B6"),
  };
}

/** Wall with an arched opening (half-width w, spring height h). */
function archShape(w: number, h: number, t: number): THREE.Shape {
  const outer = new THREE.Shape();
  outer.moveTo(-4, 0);
  outer.lineTo(4, 0);
  outer.lineTo(4, 4.5);
  outer.lineTo(-4, 4.5);
  outer.lineTo(-4, 0);
  const hole = new THREE.Path();
  hole.moveTo(-w + t, 0);
  hole.lineTo(-w + t, h);
  hole.absarc(0, h, w - t, Math.PI, 0, true);
  hole.lineTo(w - t, 0);
  hole.lineTo(-w + t, 0);
  outer.holes.push(hole);
  return outer;
}

/** Two door leaves hinged at the sides; each fills half the arch. */
function leafShape() {
  const w = 1.13;
  const h = 2.1;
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

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
