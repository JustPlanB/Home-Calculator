// آدم (کوهنورد) — مدل ۳بعدی low-poly وفادار به src/concept/person.mjs. مبدأ = کف پا، رو به +z.
import * as THREE from 'three';
import { box, mesh, place, scaled, plain, warp, jit, clipTris } from './lowpoly.mjs';
const SK = '#e3b08c', ORG = '#e8441f', NAVY = '#1f3558', LIME = '#c3dc2a', BUFF = '#4a93dc', HAIR = '#3a2620';
const cyl = (rt, rb, hh, seg = 8) => new THREE.CylinderGeometry(rt, rb, hh, seg, 1);
export function buildHuman() {
  const g = new THREE.Group();
  // پاها: استوانهٔ کم‌وجه لیمویی (کمی باریک‌شونده) + کفش گوه‌ای مشکی
  for (const s of [-1, 1]) {
    g.add(place(scaled(mesh(cyl(0.105, 0.088, 0.58, 6), LIME, { seed: 3 + s, jitter: 0.03, light: 0.3 }), 1, 1, 0.95), s * 0.115, 0.33, 0));
    const shoe = warp(new THREE.BoxGeometry(0.19, 0.1, 0.34), (v) => { if (v.z > 0) { v.y -= 0.03; v.x *= 0.82; } });
    g.add(place(mesh(shoe, '#2a2a33', { seed: 5, jitter: 0.04, light: 0.3 }), s * 0.115, 0.05, 0.05));
  }
  // تن
  const body = new THREE.Group(); body.position.y = 0.6; g.add(body);
  body.add(place(scaled(mesh(cyl(0.285, 0.265, 0.5, 8), ORG, { seed: 7, jitter: 0.03, light: 0.3 }), 1, 1, 0.62), 0, 0.25, 0));
  body.add(place(scaled(mesh(cyl(0.3, 0.29, 0.17, 8), NAVY, { seed: 8, jitter: 0.03, light: 0.3 }), 1, 1, 0.64), 0, 0.46, 0));
  for (const y of [0.1, 0.22, 0.34]) body.add(place(scaled(mesh(cyl(0.272, 0.27, 0.012, 8), '#a82a12', { jitter: 0 }), 1, 1, 0.64), 0, y, 0));
  for (const s of [-1, 1]) body.add(place(box(0.065, 0.2, 0.012, '#1a2c4c', { jitter: 0 }), s * 0.12, 0.27, 0.177));
  body.add(place(box(0.012, 0.5, 0.02, '#a82a12', { jitter: 0 }), 0, 0.25, 0.178));
  // دستمال گردن آبی (کوتاه و پهن) + گردن
  body.add(place(scaled(mesh(cyl(0.13, 0.17, 0.075, 8), BUFF, { seed: 9, jitter: 0.04, light: 0.3 }), 1, 1, 0.9), 0, 0.57, 0.01));
  body.add(place(mesh(cyl(0.065, 0.075, 0.06, 6), SK, { seed: 2 }), 0, 0.62, 0));
  // بازوها: شانهٔ گرد سرمه‌ای → بازو نارنجی → سرآستین مشکی → مشت وجه‌دار
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.31, 0.5, 0); arm.rotation.z = s * 0.12; arm.rotation.x = -0.08; body.add(arm);
    arm.add(place(mesh(new THREE.IcosahedronGeometry(0.09, 1), NAVY, { seed: 10 + s, jitter: 0.03, light: 0.3 }), 0, 0, 0));
    arm.add(place(mesh(cyl(0.085, 0.075, 0.26, 6), NAVY, { seed: 11 }), 0, -0.14, 0));
    arm.add(place(mesh(cyl(0.077, 0.07, 0.24, 6), ORG, { seed: 12 }), 0, -0.38, 0));
    arm.add(place(mesh(cyl(0.065, 0.065, 0.07, 6), '#17171c', { jitter: 0.02 }), 0, -0.53, 0));
    arm.add(place(scaled(mesh(jit(new THREE.IcosahedronGeometry(0.09, 1), 0.035, 7 + s), SK, { seed: 4 + s, jitter: 0.08, light: 0.35 }), 1.05, 1, 1.05), 0, -0.62, 0.015));
  }
  // سر: کرهٔ مثلثی با فک V (مثل چهرهٔ ۲بعدی)
  const head = new THREE.Group(); head.position.y = 1.43; g.add(head);
  const hg = warp(new THREE.IcosahedronGeometry(0.5, 1), (v) => { v.x *= 0.4; v.y *= 0.36; v.z *= 0.38; if (v.y < 0) { const t = Math.min(1, -v.y / 0.18); v.x *= 1 - 0.32 * t; v.z *= 1 - 0.1 * t; v.y *= 1 + 0.12 * t; } });
  head.add(mesh(jit(hg, 0.012, 3), SK, { seed: 21, jitter: 0.045, light: 0.28 }));
  // موی شلخته: همان قالب سر، کمی بزرگ‌تر، فقط بالا/پشت/کنار + چتری مثلثی جلو
  const hair = clipTris(warp(new THREE.IcosahedronGeometry(0.5, 1), (v) => { v.x *= 0.43; v.y *= 0.39; v.z *= 0.42; v.y += 0.012; }), (m) => (m.z > 0.07 ? m.y > 0.105 + (Math.abs(m.x) > 0.12 ? -0.03 : 0) : m.y > -0.02));
  head.add(mesh(jit(hair, 0.02, 9), HAIR, { seed: 31, jitter: 0.05, light: 0.03 }));
  for (const [x, y, z, r, q] of [[-0.1, 0.165, 0.02, -0.45, 1], [0.0, 0.185, 0.0, 0.05, 2], [0.1, 0.165, -0.02, 0.5, 3]]) head.add(place(mesh(new THREE.ConeGeometry(0.035, 0.085, 4), HAIR, { seed: 40 + q }), x, y, z, 0, 0, r));
  for (const s of [-1, 1]) {
    head.add(place(scaled(mesh(new THREE.IcosahedronGeometry(0.055, 0), SK, { seed: 23 }), 0.6, 1, 0.8), s * 0.195, -0.01, -0.005));
    head.add(place(scaled(plain(new THREE.SphereGeometry(0.03, 8, 6), '#17171c'), 0.85, 1.3, 0.35), s * 0.08, 0.0, 0.175));
    head.add(place(box(0.095, 0.02, 0.014, '#2e2018', { jitter: 0 }), s * 0.083, 0.07, 0.17));
  }
  head.add(place(mesh(new THREE.ConeGeometry(0.04, 0.09, 3), SK, { seed: 24, light: 0.4 }), 0, -0.04, 0.19, Math.PI / 2, 0, 0));
  head.add(place(box(0.1, 0.014, 0.012, '#bf5a40', { jitter: 0 }), 0, -0.105, 0.155));
  return g;
}
