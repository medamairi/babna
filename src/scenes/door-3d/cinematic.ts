/**
 * Camera script of the HQ door opening ("cinematic entrance", Dec 2026). Pure function of time so the
 * app and the preview renders play exactly the same shot.
 *
 * 0.0-2.4  establishing shot: the camera glides down and in towards the closed door, slight arc
 * 1.5-3.9  the two leaves swing inward, warm light spills out of the doorway
 * 2.9-6.4  the camera flies through the arch (lens widens as it crosses, so the frame sweeps past)
 * 5.6-7.0  warm light fills the screen at the threshold, the 3D fades and the invitation starts
 */
export const CINEMATIC_DURATION = 6.6;
/** When the invitation behind can start its own entrance (under the light). */
export const CINEMATIC_REVEAL = 6.0;

export interface Pose {
  open: number;
  cam: [number, number, number];
  look: [number, number, number];
  fov: number;
  roll: number;
  glow: number;
  dust: number;
  /** Opacity of the 3D canvas. */
  canvas: number;
  /** Warm light veil over everything (0-1). */
  flash: number;
  /** Scale of the page illustration seen through the door. */
  beyond: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function cinematicPose(t: number): Pose {
  const est = out(span(t, 0, 2.6)); // establishing glide
  const open = inOut(span(t, 1.5, 3.9));
  // The fly-through starts slowly while the doors finish opening, then accelerates through the arch.
  const fly = inOut(span(t, 2.9, 6.4));

  const x = lerp(lerp(0.7, 0.18, est), 0, fly);
  const y = lerp(lerp(2.7, 1.75, est), 1.5, fly) + Math.sin(t * 1.1) * 0.012;
  const z = lerp(lerp(6.2, 4.7, est), -1.6, fly);
  const lookY = lerp(lerp(1.55, 1.6, est), 1.7, fly);
  const lookZ = lerp(0, -8, fly);
  // The lens widens as the camera crosses the threshold, so the arch sweeps past the screen edges.
  const cross = Math.exp(-Math.pow((z - 0.3) / 1.6, 2));
  const fov = lerp(50, 46, est) + 22 * cross;
  const roll = (1 - est) * 0.035 - Math.sin(Math.PI * fly) * 0.02;

  // The doorway glow and the dust thin out as the camera reaches them, so the scene beyond stays clear.
  const near = clamp((z - 0.4) / 2.2);
  const glow = 0.95 * sine(span(t, 1.7, 3.4)) * near;
  const dust = span(t, 1.8, 2.6) * (0.25 + 0.75 * near) * (1 - span(t, 5.4, 6.1));
  const flash = sine(span(t, 5.2, 5.95)) * (1 - span(t, 6.05, 6.6));
  const canvas = 1 - span(t, 5.85, 6.25);
  const beyond = lerp(1.22, 1, out(span(t, 3.2, 6.6)));
  return { open, cam: [x, y, z], look: [0, lookY, lookZ], fov, roll, glow, dust, canvas, flash, beyond };
}
