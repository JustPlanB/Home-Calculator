// ابزار مدل‌سازی low-poly: هندسهٔ تخت‌سایه با رنگ هر وجه (وفادار به وجه‌های طراحی ۲بعدی).
import * as THREE from 'three';
const h = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
export const col = (hex) => new THREE.Color(hex);
// رنگ هر وجه = رنگ پایه، روشن/تیره‌شده با جهت نرمال (نور از بالا-راست) + کمی پراکندگی ثابت
export function faceted(geo, base, { jitter = 0.06, light = 0.22, seed = 1 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
  const pos = g.attributes.position, n = g.attributes.normal, c = new Float32Array(pos.count * 3), b = col(base), L = new THREE.Vector3(0.5, 0.8, 0.5).normalize();
  for (let i = 0; i < pos.count; i += 3) {
    const nv = new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)), k = nv.dot(L), j = (h(i, seed) - 0.5) * jitter * 2, t = Math.max(-0.4, Math.min(0.4, k * light + j));
    const cc = b.clone(); if (t >= 0) cc.lerp(col('#ffffff'), t * 0.55); else cc.lerp(col('#000000'), -t);
    for (let v = 0; v < 3; v++) { c[(i + v) * 3] = cc.r; c[(i + v) * 3 + 1] = cc.g; c[(i + v) * 3 + 2] = cc.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const mesh = (geo, base, o = {}) => { const m = new THREE.Mesh(faceted(geo, base, o), MAT); return m; };
export const box = (w, hh, d, base, o) => mesh(new THREE.BoxGeometry(w, hh, d), base, o);
export const place = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
export const scaled = (m, x, y, z) => { m.scale.set(x, y, z); return m; };
export const plain = (geo, hex) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: 0.8 }));

// تغییر مختصات رأس‌ها با تابع (برای فک V، نوک کفش و …)؛ هندسهٔ بدون‌اندیس برمی‌گرداند.
export function warp(geo, fn) { const g = geo.index ? geo.toNonIndexed() : geo; const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } return g; }
// لرزش ثابت رأس‌ها (هر رأس مشترک، هم‌جابه‌جایی یکسان) برای حالت سنگ‌تراش‌خورده
export const jit = (geo, amt = 0.02, seed = 1) => warp(geo, (v) => { v.x += (h(v.x * 91 + v.y * 17, seed + v.z * 53) - 0.5) * amt; v.y += (h(v.y * 73 + v.z * 29, seed + v.x * 41) - 0.5) * amt; v.z += (h(v.z * 61 + v.x * 13, seed + v.y * 37) - 0.5) * amt; });
// نگه‌داشتن فقط مثلث‌هایی که مرکزشان شرط را دارد
export function clipTris(geo, pred) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, out = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); m.copy(a).add(b).add(c).multiplyScalar(1 / 3); if (pred(m)) out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return r; }
