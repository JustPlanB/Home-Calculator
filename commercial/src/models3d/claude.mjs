// کلود — بلوک نارنجی، چشم‌های عمودی، چهار پای هم‌اندازه و دست‌های بلوکی با سرآستین (مثل claude() در concept). مبدأ = کف پا، رو به +z.
import * as THREE from 'three';
import { box, place } from './lowpoly.mjs';
const FRONT = '#e07838', DARK = '#b84a24', TOP = '#f0a074';
export function buildClaude() {
  const g = new THREE.Group();
  for (const x of [-0.33, -0.11, 0.11, 0.33]) g.add(place(box(0.19, 0.22, 0.4, x < 0 ? DARK : FRONT, { seed: 61 + x, jitter: 0.02, light: 0.14 }), x, 0.11, 0));
  g.add(place(box(1.0, 0.66, 0.46, FRONT, { seed: 62, jitter: 0.015, light: 0.1 }), 0, 0.55, 0));
  g.add(place(box(1.0, 0.04, 0.46, TOP, { jitter: 0 }), 0, 0.89, 0));
  for (const s of [-1, 1]) g.add(place(box(0.1, 0.22, 0.02, '#3a1a22', { jitter: 0 }), s * 0.2, 0.6, 0.236));
  const arm = (side, up) => { const a = new THREE.Group(); a.position.set(side * 0.5, 0.5, 0.06); a.rotation.z = side * (up ? -0.55 : -1.35); g.add(a);
    a.add(place(box(0.34, 0.15, 0.17, DARK, { seed: 63, jitter: 0.02 }), side * 0.17, 0, 0));
    a.add(place(box(0.17, 0.21, 0.2, FRONT, { seed: 64, jitter: 0.02 }), side * 0.4, 0, 0));
    a.add(place(box(0.04, 0.23, 0.205, DARK, { jitter: 0 }), side * 0.4, 0, 0, 0, 0, 0.35)); };
  arm(1, true); arm(-1, false);
  return g;
}
