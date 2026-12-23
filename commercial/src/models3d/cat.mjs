// گربهٔ سفید روی بالشتک بنفش؛ چشم چپ (از دید بیننده) آبی، راست کهربایی؛ دم حلقه‌شده. مبدأ = کف بالشتک، سر به +x و +z.
import * as THREE from 'three';
import { mesh, box, place, scaled, plain, jit, warp } from './lowpoly.mjs';
const W1 = '#e6e7f2', W2 = '#f6f6fb';
export function buildCat() {
  const g = new THREE.Group();
  g.add(place(mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.14, 14), '#4d3f8c', { seed: 71, jitter: 0.04, light: 0.2 }), 0, 0.07, 0));
  g.add(place(mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.05, 14), '#6e5cb4', { seed: 72, jitter: 0.03 }), 0, 0.15, 0));
  const cat = new THREE.Group(); cat.position.y = 0.17; cat.rotation.y = -Math.PI / 2 + 0.25; g.add(cat);
  // بدن چندوجهی، دراز و کم‌ارتفاع
  cat.add(place(scaled(mesh(jit(new THREE.IcosahedronGeometry(0.24, 1), 0.04, 5), W1, { seed: 73, jitter: 0.045, light: 0.3 }), 1.55, 0.72, 1.0), -0.1, 0.12, -0.02));
  const head = new THREE.Group(); head.position.set(0.3, 0.16, 0.15); head.rotation.y = Math.PI / 2 - 0.3; cat.add(head);
  head.add(scaled(mesh(jit(new THREE.IcosahedronGeometry(0.17, 1), 0.03, 9), W2, { seed: 74, jitter: 0.04, light: 0.3 }), 1.18, 0.88, 0.95));
  for (const s of [-1, 1]) {
    head.add(place(mesh(new THREE.ConeGeometry(0.075, 0.2, 3), W1, { seed: 75, light: 0.2 }), s * 0.1, 0.19, -0.02, 0, 0, -s * 0.22));
    head.add(place(plain(new THREE.ConeGeometry(0.045, 0.13, 3), '#e9a2b8'), s * 0.1, 0.17, 0.0, 0, 0, -s * 0.22));
    const eye = s < 0 ? '#3d9bff' : '#e0a21c';
    head.add(place(box(0.065, 0.045, 0.012, eye, { jitter: 0 }), s * 0.075, 0.03, 0.16));
    head.add(place(box(0.016, 0.045, 0.014, '#15121a', { jitter: 0 }), s * 0.075, 0.03, 0.164));
    for (const k of [-1, 1]) head.add(place(box(0.14, 0.004, 0.004, '#bfc0d8', { jitter: 0 }), s * 0.16, -0.045 + k * 0.012, 0.15, 0, 0, s * k * 0.1));
  }
  head.add(place(plain(new THREE.ConeGeometry(0.022, 0.025, 3), '#ee8fae'), 0, -0.02, 0.17, Math.PI, 0, 0));
  // دم حلقه‌شده دور بالشتک
  const curve = new THREE.CatmullRomCurve3([[-0.28, 0.04, -0.1], [-0.42, 0.04, -0.12], [-0.5, 0.03, 0.0], [-0.42, 0.03, 0.14], [-0.28, 0.03, 0.2]].map((a) => new THREE.Vector3(...a)));
  cat.add(mesh(new THREE.TubeGeometry(curve, 10, 0.05, 5, false), W1, { seed: 80, jitter: 0.04, light: 0.3 }));
  // دو پنجهٔ جلو
  for (const s of [-1, 1]) cat.add(place(box(0.07, 0.05, 0.17, '#ffffff', { jitter: 0.02 }), 0.36 + s * 0.02, 0.02, 0.0 + (s + 1) * 0.07 + 0.08));
  return g;
}
