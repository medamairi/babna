"use client";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * HQ 3D opening (Dec 2026): a door modelled and lit in Blender Cycles, with all its light (soft sun,
 * sky bounce, contact shadows) baked into small WebP textures. Here it is drawn unlit, so it looks
 * like a photoreal render yet costs almost nothing on a phone (no realtime lights or shadows).
 *
 * Timeline (seconds): 0-1.2 slow push in, 0.5-2.2 the leaves swing inward, 1.5-3.7 the camera
 * walks through the doorway, 3.3-3.8 the canvas fades out onto the page. The canvas is transparent:
 * what is seen through the doorway is the page's own illustration.
 */
export default function DoorSceneBaked({
  modelUrl,
  onReady,
  onDone,
}: {
  modelUrl: string;
  /** Called on the first rendered frame (the static cover can then fade away). */
  onReady?: () => void;
  onDone: () => void;
}) {
  return (
    <div aria-hidden className="absolute inset-0">
      <Canvas
        flat
        dpr={[1, 2]}
        camera={{ position: [0, 1.5, 4.9], fov: 62, near: 0.05, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <Door url={modelUrl} onReady={onReady} onDone={onDone} />
        </Suspense>
      </Canvas>
    </div>
  );
}

const GAIN = 1.05; // bakes are lit at 0.42x and shown at this gain (matches the Blender preview exposure)
const DUST = 220;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t: number) => 1 - Math.pow(1 - t, 3);

function Door({ url, onReady, onDone }: { url: string; onReady?: () => void; onDone: () => void }) {
  const gltf = useLoader(GLTFLoader, url);
  const rig = useMemo(() => createRig(gltf.scene), [gltf]);
  const start = useRef<number | null>(null);
  const finished = useRef(false);

  useEffect(() => () => rig.dispose(), [rig]);

  useFrame(({ clock, camera, gl }) => {
    if (start.current === null) {
      start.current = clock.elapsedTime;
      onReady?.();
    }
    const t = clock.elapsedTime - start.current;
    rig.update(t, camera as THREE.PerspectiveCamera, gl.domElement);
    if (t > 3.8 && !finished.current) {
      finished.current = true;
      onDone();
    }
  });

  return <primitive object={rig.root} />;
}

/** Builds the scene once (unlit baked materials, glow, dust) and returns its per-frame update. */
function createRig(scene: THREE.Object3D) {
  const leafMats: THREE.MeshBasicMaterial[] = [];
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const map = (mesh.material as THREE.MeshStandardMaterial).map;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
    }
    const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(GAIN, GAIN, GAIN) });
    mesh.material = m;
    if (mesh.name.startsWith("leaf")) leafMats.push(m);
  });
  const left = scene.getObjectByName("leaf_L");
  const right = scene.getObjectByName("leaf_R");

  const glow = new THREE.SpriteMaterial({
    map: radialTexture(["rgba(255,236,205,1)", "rgba(255,224,180,0.55)", "rgba(255,220,170,0)"]),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const sprite = new THREE.Sprite(glow);
  sprite.scale.set(5, 6, 1);
  sprite.position.set(0, 1.6, -0.6);

  const base = new Float32Array(DUST * 3);
  const seed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    base[i * 3] = (Math.random() - 0.5) * 1.6;
    base[i * 3 + 1] = Math.random() * 2.8;
    base[i * 3 + 2] = -0.2 - Math.random() * 1.2;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.035,
    map: radialTexture(["rgba(255,230,170,1)", "rgba(255,220,160,0.6)", "rgba(255,210,140,0)"]),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
  });

  const root = new THREE.Group();
  root.add(scene, sprite, new THREE.Points(geo, dustMat));

  function update(t: number, cam: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
    const open = inOut(clamp((t - 0.5) / 1.7));
    if (left) left.rotation.y = open * 1.95;
    if (right) right.rotation.y = -open * 1.95;
    // Leaves turning away from the light get a little darker.
    for (const m of leafMats) m.color.setScalar(GAIN * (1 - 0.28 * open));

    const walk = inOut(clamp((t - 1.5) / 2.2));
    const pre = out(clamp(t / 1.2)) * 0.35;
    cam.position.set(0, 1.5 + Math.sin(t * 1.3) * 0.01 - walk * 0.1, 4.9 - pre - walk * 5.6);
    cam.lookAt(0, 1.5 + walk * 0.25, -6);
    cam.fov = 62 - walk * 6;
    cam.updateProjectionMatrix();

    glow.opacity = 0.9 * Math.sin(Math.PI * clamp((t - 0.6) / 2.6));
    dustMat.opacity = 0.9 * clamp((t - 0.7) / 0.6) * (1 - clamp((t - 3.2) / 0.6));
    const p = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < DUST; i++) {
      p[i * 3 + 1] = base[i * 3 + 1] + ((t * 0.12 * (0.5 + seed[i])) % 1) * 0.6;
      p[i * 3] = base[i * 3] + Math.sin(t * 0.8 + seed[i] * 9) * 0.05;
    }
    geo.attributes.position.needsUpdate = true;
    canvas.style.opacity = String(1 - clamp((t - 3.3) / 0.5));
  }

  function dispose() {
    geo.dispose();
    dustMat.map?.dispose();
    dustMat.dispose();
    glow.map?.dispose();
    glow.dispose();
  }

  return { root, update, dispose };
}

function radialTexture(stops: [string, string, string]): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, stops[0]);
  g.addColorStop(0.35, stops[1]);
  g.addColorStop(1, stops[2]);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
