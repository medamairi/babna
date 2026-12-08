"use client";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CARD, CINEMATIC_REVEAL, cinematicPose, envelopePose } from "./cinematic";
import type { EntranceKind } from "@/lib/entrances";

/**
 * HQ 3D opening (Dec 2026): a door modelled and lit in Blender Cycles, with all its light (soft sun,
 * sky bounce, contact shadows) baked into small WebP textures. Here it is drawn unlit, so it looks
 * like a photoreal render yet costs almost nothing on a phone (no realtime lights or shadows).
 *
 * The shot itself (establishing glide, doors opening, flight through the arch into the light) is
 * scripted in cinematic.ts. The canvas is transparent: what is seen through the doorway is the page's
 * own illustration. The invitation starts under the warm light, right after the camera has passed.
 */
export default function DoorSceneBaked({
  modelUrl,
  kind = "door",
  particles = "dust",
  onReady,
  onDone,
}: {
  modelUrl: string;
  /** How the entrance opens: swinging doors, sliding glass, a curtain or an envelope. */
  kind?: EntranceKind;
  /** Gold dust in the light, or pastel confetti falling (parties). */
  particles?: "dust" | "confetti";
  /** Called on the first rendered frame (the static cover can then fade away). */
  onReady?: () => void;
  onDone: () => void;
}) {
  const flash = useRef<HTMLDivElement>(null);
  const setVeil = useCallback((v: number) => {
    if (flash.current) flash.current.style.opacity = String(v);
  }, []);
  return (
    <div aria-hidden className="absolute inset-0">
      <Canvas
        flat
        dpr={[1, 2]}
        camera={{ position: [0, 1.65, kind === "envelope" ? 3.6 : 6.2], fov: 50, near: 0.05, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <Door url={modelUrl} kind={kind} particles={particles} onVeil={setVeil} onReady={onReady} onDone={onDone} />
        </Suspense>
      </Canvas>
      {/* Warm light at the threshold, in the page's own light colour so the hand-over is seamless. */}
      <div
        ref={flash}
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{ background: "radial-gradient(circle at 50% 45%, #FFFDF7, var(--inv-light) 70%)" }}
      />
    </div>
  );
}

const GAIN = 1.05; // bakes are lit at 0.42x and shown at this gain (matches the Blender preview exposure)
const DUST = 220;

function Door({
  url,
  kind,
  particles,
  onVeil,
  onReady,
  onDone,
}: {
  url: string;
  kind: EntranceKind;
  particles: "dust" | "confetti";
  onVeil: (opacity: number) => void;
  onReady?: () => void;
  onDone: () => void;
}) {
  const gltf = useLoader(GLTFLoader, url);
  const rig = useMemo(() => createRig(gltf.scene, kind, particles), [gltf, kind, particles]);
  const start = useRef<number | null>(null);
  const finished = useRef(false);

  useEffect(() => () => rig.dispose(), [rig]);

  useFrame(({ clock, camera, gl }) => {
    if (start.current === null) {
      start.current = clock.elapsedTime;
      onReady?.();
    }
    const t = clock.elapsedTime - start.current;
    onVeil(rig.update(t, camera as THREE.PerspectiveCamera, gl.domElement));
    if (t > CINEMATIC_REVEAL && !finished.current) {
      finished.current = true;
      onDone();
    }
  });

  return <primitive object={rig.root} />;
}

/** Builds the scene once (unlit baked materials, glow, dust) and returns its per-frame update. */
function createRig(scene: THREE.Object3D, kind: EntranceKind, particles: "dust" | "confetti") {
  const envelope = kind === "envelope";
  const confetti = particles === "confetti";
  const leafMats: THREE.MeshBasicMaterial[] = [];
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const map = (mesh.material as THREE.MeshStandardMaterial).map;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
    }
    if (mesh.name.startsWith("glass")) {
      // Glass doors (conference entrances): a light tint, the page shows through.
      const c = (mesh.material as THREE.MeshStandardMaterial).color;
      mesh.material = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, depthWrite: false });
      return;
    }
    // Leaves and flowers are single cards in the model: draw both sides.
    const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(GAIN, GAIN, GAIN), side: THREE.DoubleSide });
    mesh.material = m;
    if (mesh.name.startsWith("leaf")) leafMats.push(m);
  });
  const left = scene.getObjectByName("leaf_L");
  const right = scene.getObjectByName("leaf_R");
  const slideL = scene.getObjectByName("slide_L");
  const slideR = scene.getObjectByName("slide_R");
  const curtainL = scene.getObjectByName("curtain_L");
  const curtainR = scene.getObjectByName("curtain_R");
  const flap = scene.getObjectByName("flap");
  const card = scene.getObjectByName("card");
  const slideX = [slideL?.position.x ?? 0, slideR?.position.x ?? 0];

  const glow = new THREE.SpriteMaterial({
    map: radialTexture(["rgba(255,236,205,1)", "rgba(255,224,180,0.55)", "rgba(255,220,170,0)"]),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const sprite = new THREE.Sprite(glow);
  sprite.scale.set(5, 6, 1);
  sprite.position.set(0, envelope ? CARD.y + 0.3 : 1.6, envelope ? 0.1 : -0.6);

  const base = new Float32Array(DUST * 3);
  const seed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    base[i * 3] = (Math.random() - 0.5) * 1.6;
    base[i * 3 + 1] = Math.random() * 2.8;
    // In the light behind the doorway, or floating around the envelope.
    base[i * 3 + 2] = envelope ? 0.2 + Math.random() * 1.4 : -0.2 - Math.random() * 1.2;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
  if (confetti) {
    const palette = ["#FF8F7A", "#7FD1C7", "#FFD6A5", "#9AB8F0", "#F6D3E3", "#FFFFFF"].map((h) => new THREE.Color(h));
    const colors = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) palette[i % palette.length].toArray(colors, i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  const dustMat = new THREE.PointsMaterial({
    size: confetti ? 0.05 : 0.035,
    map: confetti
      ? radialTexture(["rgba(255,255,255,1)", "rgba(255,255,255,1)", "rgba(255,255,255,0)"])
      : radialTexture(["rgba(255,230,170,1)", "rgba(255,220,160,0.6)", "rgba(255,210,140,0)"]),
    vertexColors: confetti,
    transparent: true,
    depthWrite: false,
    blending: confetti ? THREE.NormalBlending : THREE.AdditiveBlending,
    opacity: 0,
  });

  const root = new THREE.Group();
  root.add(scene, sprite, new THREE.Points(geo, dustMat));

  /** Poses the scene for time t (seconds) and returns the opacity of the warm light veil. */
  function update(t: number, cam: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
    const P = envelope ? envelopePose(t) : cinematicPose(t);
    if (left) left.rotation.y = P.open * 1.95;
    if (right) right.rotation.y = -P.open * 1.95;
    // Sliding glass leaves run into the wall; curtains gather towards their outer edge.
    if (slideL) slideL.position.x = slideX[0] - P.open * 0.86;
    if (slideR) slideR.position.x = slideX[1] + P.open * 0.86;
    if (curtainL) curtainL.scale.x = 1 - 0.84 * P.open;
    if (curtainR) curtainR.scale.x = 1 - 0.84 * P.open;
    if (flap) flap.rotation.x = -Math.PI * P.open;
    if (card) {
      card.position.set(0, CARD.y + CARD.lift * (P.lift ?? 0) + CARD.fwdY * (P.fwd ?? 0), CARD.z + CARD.fwdZ * (P.fwd ?? 0));
      card.rotation.z = (Math.PI / 2) * (P.spin ?? 0);
    }
    // Leaves turning away from the light get a little darker.
    for (const m of leafMats) m.color.setScalar(GAIN * (1 - 0.28 * P.open));

    cam.position.set(...P.cam);
    cam.lookAt(...P.look);
    cam.rotateZ(P.roll);
    cam.fov = P.fov;
    cam.updateProjectionMatrix();

    glow.opacity = P.glow;
    dustMat.opacity = (envelope ? 0.5 : 0.9) * P.dust;
    const p = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < DUST; i++) {
      // Dust drifts up in the light; confetti flutters down.
      p[i * 3 + 1] = confetti
        ? 2.9 - ((base[i * 3 + 1] + t * 0.35 * (0.6 + seed[i])) % 2.9)
        : base[i * 3 + 1] + ((t * 0.12 * (0.5 + seed[i])) % 1) * 0.6;
      p[i * 3] = base[i * 3] + Math.sin(t * 0.8 + seed[i] * 9) * 0.05;
    }
    geo.attributes.position.needsUpdate = true;
    canvas.style.opacity = String(P.canvas);
    return 0.92 * P.flash;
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
