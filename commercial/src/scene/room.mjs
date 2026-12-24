// صحنهٔ اتاق (Three.js): میز، لپ‌تاپ، آدم پشت میز، کلود روی میز روبه‌روی آدم، گربه با بالشتک روی زمین.
// واحد = متر. دوربین از +z به -z نگاه می‌کند. مدل‌ها به +z نگاه می‌کنند.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o });
const bx = (w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// مجسمهٔ رشته‌کوه: یک تکهٔ واحد (شبکهٔ ارتفاعی کم‌وجه). ارتفاع = پروفیل قله‌ها در امتداد x × برجستگی کم در عمق z؛ برف از ارتفاع و شیب.
function mountainStatue(x, y, z) {
  const NX = 44, NZ = 8, W = .5, D = .15, peaks = [[0, .25, .15], [-.11, .17, .09], [.12, .19, .1], [-.21, .1, .07], [.22, .09, .07], [.03, .12, .06], [-.04, .2, .05]];
  const prof = (px) => { let h = .012; for (const [c, ph, hw] of peaks) h = Math.max(h, ph * Math.max(0, 1 - Math.abs(px - c) / hw)); return h * (.93 + .14 * hash(Math.round(px * 60), 3)); };
  const H = (i, j) => { const px = -W / 2 + W * i / NX, pz = -D / 2 + D * j / NZ, t = 1 - Math.pow(Math.abs(pz) / (D / 2), 1.6); return Math.max(0, prof(px) * (.15 + .85 * t) * (1 + (hash(i * 7, j * 13) - .5) * .18)); };
  const pts = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) pts.push(new THREE.Vector3(-W / 2 + W * i / NX + (hash(i, j) - .5) * .006, H(i, j), -D / 2 + D * j / NZ + (hash(j, i) - .5) * .006));
  const idx = (i, j) => j * (NX + 1) + i, tri = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = pts[idx(i, j)], b = pts[idx(i + 1, j)], c = pts[idx(i + 1, j + 1)], d = pts[idx(i, j + 1)]; if ((i + j) % 2) tri.push([a, d, b], [b, d, c]); else tri.push([a, d, c], [a, c, b]); }
  const posA = [], colA = [], snow = new THREE.Color('#f3f6fb'), r1 = new THREE.Color('#6a4a34'), r2 = new THREE.Color('#33231a'), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  tri.forEach(([a, b, c], k) => { e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize(); if (n.y < 0) n.negate(); const cy = (a.y + b.y + c.y) / 3, no = hash(k, 5) - .5; const isSnow = cy > .075 + no * .05 || (cy > .045 && n.y > .62 + no * .2); const col = isSnow ? snow.clone().multiplyScalar(.9 + .1 * hash(k, 8)) : r1.clone().lerp(r2, Math.min(1, Math.max(0, .6 - cy * 5 + no))); for (const v of [a, b, c]) { posA.push(v.x, v.y, v.z); colA.push(col.r, col.g, col.b); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.position.set(x, y + .005, z);
  return m;
}
// چیدمان v3.4: آدم کنار میز (پا روی پا) فرمان می‌دهد؛ کلود پشت لپ‌تاپ می‌نشیند و کد می‌زند
export const LAYOUT = { human: [-1.25, 0, -0.45], humanYaw: .9, claude: [-0.1, 0.78, -0.44], claudeCorner: [.5, 0.78, -.5], claudeCornerYaw: -1.35, claudeScale: .55, cat: [-0.25, 0, 0.95], laptop: [-0.1, 0.78, -0.12], laptopScale: 1.0 };

// وسایل روی میز: کاغذ، کلاسور، اسناد، دوربین، پهپاد (هلی‌شات)، کابل‌ها، هدفون، موبایل، لیوان. منطقهٔ پای آدم (x −.65…−.25، z 0….3) خالی می‌ماند.
function desk(g) {
  const Y = .78, cyl = (r1, r2, h, c, x, y, z, seg = 10, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), std(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
  g.add(bx(.1, .12, .1, '#5d7a99', .32, Y + .06, .2)); // لیوان
  // کاغذها و اسناد
  for (let i = 0; i < 7; i++) g.add(rot(bx(.21, .003, .29, i % 2 ? '#e9e4d4' : '#d8d3c3', .62 + (i % 3) * .01, Y + .002 + i * .0032, -.32), 0, .25 + i * .06, 0));
  for (let i = 0; i < 3; i++) g.add(rot(bx(.2, .003, .27, '#cfd6e6', .3 + i * .05, Y + .002 + i * .003, -.5), 0, -.2 + i * .15, 0));
  g.add(rot(bx(.24, .008, .32, '#d9b574', .88, Y + .005, -.12), 0, -.3, 0)); g.add(rot(bx(.2, .003, .27, '#f1efe6', .88, Y + .011, -.12), 0, -.15, 0)); // پوشهٔ اسناد
  g.add(rot(bx(.2, .003, .27, '#f1efe6', -.95, Y + .003, .12), 0, .5, 0)); g.add(rot(bx(.2, .003, .27, '#e4dfcf', -.9, Y + .006, .08), 0, .1, 0));
  // کلاسورها (ایستاده، پشت چپ) و یکی خوابیده
  [['#c0504d', -.62], ['#3f7fbf', -.55], ['#4f9d6b', -.485], ['#e6b12c', -.42]].forEach(([c, x], i) => { g.add(rot(bx(.06, .3 - i * .01, .24, c, x, Y + .15 - i * .005, -.5), 0, .05 * (i - 1.5), 0)); g.add(bx(.062, .02, .02, '#cfd3d8', x, Y + .27 - i * .01, -.38)); });
  g.add(rot(bx(.3, .045, .24, '#2f5fb0', .45, Y + .0225, -.12), 0, .35, 0)); g.add(rot(bx(.3, .008, .01, '#cfd3d8', .45, Y + .046, -.12), 0, .35, 0));
  // دوربین عکاسی
  { const c = new THREE.Group(); c.position.set(.5, Y, .12); c.rotation.y = -.5; c.scale.setScalar(1.4);
    c.add(bx(.17, .1, .08, '#1f2128', 0, .05, 0)); c.add(bx(.06, .02, .05, '#2b2e38', -.03, .11, 0)); c.add(bx(.035, .035, .035, '#b8bcc6', .04, .12, 0));
    const ln = cyl(.036, .04, .09, '#2a2d36', 0, .055, .085, 12); ln.rotation.x = Math.PI / 2; c.add(ln); const gl = cyl(.028, .028, .004, '#3f6aa8', 0, .055, .132, 12, { emissive: '#17325e', emissiveIntensity: .5, roughness: .2 }); gl.rotation.x = Math.PI / 2; c.add(gl);
    const rg = cyl(.04, .04, .012, '#8b8f99', 0, .055, .06, 12); rg.rotation.x = Math.PI / 2; c.add(rg); g.add(c); }
  // پهپاد (هلی‌شات)
  { const d = new THREE.Group(); d.position.set(.98, Y + .012, -.04); d.rotation.y = .35; d.scale.setScalar(1.9); d.add(bx(.2, .012, .2, '#1b1d24', 0, -.004, 0));
    d.add(bx(.1, .04, .12, '#e8e8ee', 0, .045, 0)); d.add(bx(.06, .016, .05, '#2b2e38', 0, .07, .02));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const arm = bx(.012, .008, .13, '#cfd0d6', sx * .06, .05, sz * .04); arm.rotation.y = -sx * sz * .6; d.add(arm); d.add(cyl(.016, .016, .02, '#2b2e38', sx * .1, .06, sz * .09, 8)); d.add(cyl(.05, .05, .003, '#8e93a0', sx * .1, .075, sz * .09, 14, { transparent: true, opacity: .55 })); d.add(bx(.006, .03, .006, '#2b2e38', sx * .05, .015, sz * .045)); }
    const gb = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), std('#1b1d24')); gb.position.set(0, .03, .075); d.add(gb); g.add(d); }
  // کابل‌ها
  const cab = (pts, col, r = .004) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], Y + r + (p[3] || 0), p[2]))), 40, r, 5), std(col)); m.castShadow = true; return m; };
  g.add(cab([[.05, 0, -.3], [.25, 0, -.42], [.45, 0, -.28], [.6, 0, -.02], [.8, 0, .12]], '#202228'));
  g.add(cab([[-.2, 0, -.28], [-.35, 0, -.4], [-.55, 0, -.3], [-.7, 0, -.12], [-.8, 0, .05]], '#e8e8ee'));
  g.add(cab([[.2, 0, .02], [.3, 0, .1], [.4, 0, .06], [.46, 0, .02]], '#3a6fd0', .003));
  { const coil = new THREE.Mesh(new THREE.TorusGeometry(.05, .006, 6, 18), std('#e8e8ee')); coil.rotation.x = Math.PI / 2; coil.position.set(.7, Y + .008, .22); g.add(coil); const c2 = coil.clone(); c2.scale.setScalar(.72); c2.position.y += .008; g.add(c2); }
  // هدفون و موبایل
  { const h = new THREE.Group(); h.position.set(-.95, Y, .18); h.rotation.y = .3; const band = new THREE.Mesh(new THREE.TorusGeometry(.07, .008, 6, 14, Math.PI), std('#2b2e38')); band.rotation.x = Math.PI / 2; band.rotation.z = Math.PI; band.position.y = .012; h.add(band); for (const sx of [-1, 1]) h.add(cyl(.032, .032, .025, '#e6572e', sx * .07, .014, 0, 10)); g.add(h); }
  g.add(rot(bx(.07, .008, .14, '#16181e', .18, Y + .004, .24), 0, .4, 0)); g.add(rot(bx(.06, .002, .12, '#27407a', .18, Y + .0085, .24), 0, .4, 0));
  g.add(rot(bx(.2, .01, .14, '#2b2e38', -.35, Y + .005, -.4), 0, -.2, 0)); // تبلت
}

// چیدمان اتاق: فرش، قفسهٔ کتاب، گلدان، قاب‌ها، پرده، چراغ ایستاده، در، مبل، چراغ آویز، قرنیز. (ساده؛ بیرون از مدار چرخش دوربین)
function dress(g) {
  const cyl = (r1, r2, h, c, x, y, z, seg = 14, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), std(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const sph = (r, c, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), std(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
  // فرش
  g.add(bx(4.2, .015, 3.0, '#4a3550', -.5, .008, .2)); g.add(bx(3.8, .017, 2.6, '#5d4468', -.5, .009, .2)); g.add(bx(3.3, .019, 2.1, '#3f2f4a', -.5, .01, .2));
  // قرنیز
  g.add(bx(8, .12, .03, '#2b2d52', 0, .06, -3.13)); g.add(bx(.03, .12, 8, '#2b2d52', -3.93, .06, -1.5)); g.add(bx(.03, .12, 8, '#2b2d52', 3.93, .06, -1.5));
  // قفسهٔ کتاب (دیوار پشت، چپ)
  { const X = -2.5, Z = -2.98, W = 1.5, H = 2.1, D = .32; g.add(bx(.04, H, D, '#5b3b2a', X - W / 2, H / 2, Z)); g.add(bx(.04, H, D, '#5b3b2a', X + W / 2, H / 2, Z)); g.add(bx(W, H, .02, '#4a2f21', X, H / 2, Z - D / 2 + .01));
    const cols = ['#c9873a', '#3f7fbf', '#8a5fb0', '#c0504d', '#4f9d6b', '#d9b574', '#5d7a99', '#e6b12c'];
    for (let r = 0; r < 5; r++) { const y = .04 + r * .5; g.add(bx(W, .04, D, '#5b3b2a', X, y, Z)); let x = X - W / 2 + .06;
      while (x < X + W / 2 - .1) { const w = .04 + hash(x * 9, r) * .05, h = .26 + hash(x * 5, r + 3) * .16; if (hash(x, r * 3) > .88) { x += .16; continue; } g.add(bx(w, h, .2, cols[Math.floor(hash(x * 3, r) * 8)], x + w / 2, y + .02 + h / 2, Z)); x += w + .004; } }
    g.add(cyl(.05, .04, .12, '#d9b574', X + .4, 2.16, Z)); }
  // گلدان‌ها
  const plant = (x, z, s = 1) => { g.add(cyl(.14 * s, .1 * s, .26 * s, '#a0522d', x, .13 * s, z, 12)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; g.add(sph(.11 * s, i % 2 ? '#2f7d3f' : '#3f9a50', x + Math.cos(a) * .1 * s, (.42 + .08 * (i % 3)) * s, z + Math.sin(a) * .1 * s)); } g.add(sph(.15 * s, '#2f7d3f', x, .5 * s, z)); };
  plant(-3.55, -2.7, 1.3); plant(3.4, -2.8, 1.1); plant(2.2, -2.9, .8);
  // پنجره: پرده‌ها
  g.add(bx(.45, 1.95, .06, '#6b3b4f', -.62, 2.1, -3.0)); g.add(bx(.45, 1.95, .06, '#6b3b4f', 2.42, 2.1, -3.0)); g.add(bx(3.4, .04, .04, '#cfc4a8', .9, 3.1, -3.0));
  g.add(bx(2.8, .05, .14, '#4d3223', .9, 1.22, -3.05)); // طاقچه
  // قاب‌ها
  const frame = (x, y, z, w, h, c1, c2, ry = 0) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; f.add(bx(w, h, .03, '#2a1f18', 0, 0, 0)); f.add(bx(w - .06, h - .06, .035, c1, 0, 0, .004)); f.add(bx((w - .06) * .6, (h - .06) * .4, .04, c2, 0, -.03, .006)); g.add(f); };
  frame(3.3, 2.55, -3.12, .35, .45, '#d8c6e6', '#8a5fb0'); frame(2.9, 2.1, -3.12, .6, .45, '#cfe0f0', '#3f7fbf');
  frame(-3.96, 2.0, -1.2, .55, .4, '#e8d9b8', '#c9873a', Math.PI / 2); frame(-3.96, 2.3, .4, .4, .5, '#d8e6c6', '#4f9d6b', Math.PI / 2); frame(3.96, 2.1, -.8, .7, .5, '#f0d0c8', '#c0504d', -Math.PI / 2);
  // در (دیوار راست)
  g.add(bx(.06, 2.15, .95, '#6a4630', 3.95, 1.08, 1.6)); g.add(bx(.07, 2.2, .05, '#3b281c', 3.95, 1.1, 1.1)); g.add(bx(.07, 2.2, .05, '#3b281c', 3.95, 1.1, 2.1)); g.add(bx(.07, .05, 1.05, '#3b281c', 3.95, 2.2, 1.6)); g.add(cyl(.025, .025, .09, '#d9b574', 3.88, 1.05, 1.28, 8));
  // مبل (دیوار راست)
  { const X = 3.2, Z = -1.4; g.add(bx(.9, .28, 1.9, '#3d4f7a', X, .3, Z)); g.add(bx(.2, .5, 1.9, '#33436a', X + .35, .7, Z)); g.add(bx(.9, .22, .22, '#33436a', X, .52, Z - .96)); g.add(bx(.9, .22, .22, '#33436a', X, .52, Z + .96));
    g.add(bx(.7, .12, .55, '#c0804d', X - .05, .5, Z - .4)); g.add(bx(.7, .12, .55, '#e6b12c', X - .05, .5, Z + .45)); }
  // چراغ ایستاده
  { const X = 3.3, Z = -2.6; g.add(cyl(.12, .12, .03, '#2b2e38', X, .015, Z)); g.add(cyl(.015, .015, 1.55, '#8a7a60', X, .8, Z, 8)); g.add(cyl(.12, .2, .26, '#f2d9a8', X, 1.7, Z, 14, { emissive: '#ffbb66', emissiveIntensity: .8 })); }
  // چراغ آویز
  { g.add(cyl(.006, .006, 1.2, '#2b2e38', -.4, 3.9, -.2, 6)); g.add(cyl(.05, .24, .2, '#d9b574', -.4, 3.25, -.2, 16, { emissive: '#ffbb66', emissiveIntensity: .5 })); }
}

// بافت صفحهٔ لپ‌تاپ: ویرایشگر کد تیره با خط‌های رنگی (محتوای عمومی کدنویسی؛ نه رابط ساختگی اپ). دو برابر ارتفاع برای اسکرول.
function codeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const x = c.getContext('2d');
  x.fillStyle = '#12151c'; x.fillRect(0, 0, 512, 640); x.fillStyle = '#1b1f29'; x.fillRect(0, 0, 512, 22); x.fillStyle = '#ff5f57'; x.beginPath(); x.arc(14, 11, 4, 0, 7); x.fill(); x.fillStyle = '#febc2e'; x.beginPath(); x.arc(28, 11, 4, 0, 7); x.fill(); x.fillStyle = '#28c840'; x.beginPath(); x.arc(42, 11, 4, 0, 7); x.fill();
  x.fillStyle = '#171a22'; x.fillRect(0, 22, 60, 618);
  const cols = ['#7aa2f7', '#9ece6a', '#e0af68', '#bb9af7', '#f7768e', '#7dcfff', '#c0caf5'];
  for (let i = 0; i < 40; i++) { const y = 34 + i * 15; x.fillStyle = '#4a5068'; x.fillRect(22, y, 14, 5); let px = 72 + (hash(i, 9) > .6 ? 24 : 0) + (hash(i, 8) > .8 ? 24 : 0), n = 2 + Math.floor(hash(i, 1) * 4); for (let k = 0; k < n; k++) { const w = 14 + Math.floor(hash(i, k + 2) * 60); x.fillStyle = cols[Math.floor(hash(i + 3, k) * 7)]; x.fillRect(px, y, w, 5); px += w + 8; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, .6); codeTexture.last = t; return t;
}
export async function buildRoom() {
  const g = new THREE.Group(), L = new GLTFLoader(), load = (n) => new Promise((r) => L.load(`/assets/models/${n}.glb`, (x) => r(x.scene)));
  // کف و دیوارها
  g.add(bx(10, .1, 8, '#3a2a28', 0, -.05, -1.5));
  g.add(bx(10, 5, .1, '#1c1f3e', 0, 2.4, -3.2)); g.add(bx(.1, 5, 8, '#191b38', -4, 2.4, -1.5)); g.add(bx(.1, 5, 8, '#191b38', 4, 2.4, -1.5));
  // پنجره شبانه با چراغ‌های شهر
  { const wp = bx(2.6, 1.7, .04, '#10163a', 0.9, 2.1, -3.13, { emissive: '#1a2660', emissiveIntensity: .22 }); wp.name = 'winPane'; g.add(wp); }
  g.add(bx(.06, 1.7, .06, '#2c2748', .9, 2.1, -3.08)); g.add(bx(2.6, .06, .06, '#2c2748', .9, 2.1, -3.08));
  dress(g);
  // ساعت دیواری
  const clk = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .04, 24), std('#cfc4a8')); clk.rotation.x = Math.PI / 2; clk.position.set(-1.3, 2.6, -3.12); clk.scale.set(1.45, 1, 1.45); g.add(clk);
  { const cp = new THREE.Group(); cp.position.set(-1.3, 2.6, -3.098); cp.name = 'clockMin'; cp.scale.setScalar(1.45); cp.add(bx(.014, .12, .01, '#2a2420', 0, .045, 0)); g.add(cp);
    const hp = new THREE.Group(); hp.position.set(-1.3, 2.6, -3.098); hp.name = 'clockHr'; hp.scale.setScalar(1.45); const h2 = bx(.014, .085, .01, '#2a2420', .025, 0, 0); h2.rotation.z = -1.2; hp.add(h2); g.add(hp); }
  // میز
  g.add(bx(2.2, .06, .9, '#6a4630', 0, .75, -.15)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(.06, .75, .06, '#4d3223', sx * 1.0, .375, -.15 + sz * .38));
  // وسایل روی میز
  { const ms = mountainStatue(.42, .795, -.42); ms.scale.setScalar(1.35); g.add(ms); g.add(bx(.7, .03, .2, '#2a1f18', .42, .795, -.42)); }
  desk(g);
  // لامپ رومیزی
  g.add(bx(.04, .5, .04, '#8a7a60', 1.12, 1.03, -.4)); g.add(bx(.26, .16, .26, '#d9b574', 1.12, 1.35, -.4, { emissive: '#ffbb66', emissiveIntensity: .55 }));
  // لپ‌تاپ (پشت به دوربین، صفحه رو به آدم)
  const lp = new THREE.Group(); lp.position.set(...LAYOUT.laptop);
  lp.scale.setScalar(LAYOUT.laptopScale); lp.add(bx(.37, .018, .26, '#5a606e', 0, .009, 0)); lp.add(bx(.35, .004, .22, '#2a2e38', 0, .019, -.005)); lp.add(bx(.12, .004, .07, '#7b8190', 0, .02, -.06)); const sc = bx(.37, .24, .01, '#4a4f5d', 0, .14, 0.12); sc.rotation.x = -0.12; lp.add(sc); { const lg = new THREE.Mesh(new THREE.CircleGeometry(.022, 20), new THREE.MeshStandardMaterial({ color: '#9aa1b3', emissive: '#6a7390', emissiveIntensity: .25, roughness: .4 })); lg.position.set(0, .14, .1255); lg.rotation.x = -0.12; lg.rotation.y = Math.PI; lg.rotation.y = 0; lp.add(lg); lp.add(bx(.37, .012, .012, '#454a57', 0, .262, .114)); }
  const face = bx(.33, .21, .004, '#ffffff', 0, .14, 0.112, { map: codeTexture(), emissive: '#ffffff', emissiveMap: codeTexture.last, emissiveIntensity: .9 }); face.name = 'laptopFace'; face.rotation.x = -0.12; lp.add(face); g.add(lp);
  g.add(bx(2.1, .72, .03, '#5a3b28', 0, .38, .26)); // پیشانی میز: پاها را از جلو می‌پوشاند
  { const ch = new THREE.Group(); ch.position.set(LAYOUT.human[0], 0, LAYOUT.human[2]); ch.rotation.y = LAYOUT.humanYaw; // صندلی آدم (جهت‌دار)
    ch.add(bx(.55, .06, .55, '#2e3350', 0, .47, .05)); ch.add(bx(.55, .7, .06, '#2e3350', 0, .85, -.25));
    for (const [dx, dz] of [[-.24, .3], [.24, .3], [-.24, -.2], [.24, -.2]]) ch.add(bx(.04, .46, .04, '#1d2036', dx, .23, dz)); g.add(ch); }
  { const fw = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), std('#191b38')); fw.position.set(0, 2.4, 5.4); fw.rotation.y = Math.PI; g.add(fw); } // دیوار جلو (فقط از داخل دیده می‌شود؛ برای چرخش کامل دوربین)
  // آدم، کلود، گربه
  const [hu, cl, ca, hs] = await Promise.all([load('human_seated'), load('claude'), load('cat'), load('human')]);
  cl.traverse((o) => { if (o.isMesh && /^eye/.test(o.name)) { o.geometry = o.geometry.clone(); o.material = o.material.clone(); o.material.color.set('#1a0a10'); } }); // چشم کلاود: مربع کوچک؛ کمی جلوتر از صورت تا هم‌سطح (z-fight) نشود
  for (const h of [hu, hs]) h.traverse((o) => { if (o.isMesh && /^shoe/.test(o.name)) { o.material = o.material.clone(); o.material.color.set('#4a4e5a'); o.geometry = o.geometry.clone(); o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, ps = o.geometry.attributes.position; for (let i = 0; i < ps.count; i++) ps.setXYZ(i, cx + (ps.getX(i) - cx) * .74, bb.max.y + (ps.getY(i) - bb.max.y) * .6, cz + (ps.getZ(i) - cz) * .78); ps.needsUpdate = true; o.geometry.computeVertexNormals(); } });
  hs.visible = false; hs.name = 'huStand'; hu.name = 'huSeat'; hs.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(hs);
  { const mg = new THREE.Group(); mg.name = 'handMug'; mg.visible = false; const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .09, 12), std('#f2efe6')); cup.castShadow = true; mg.add(cup); const cf = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .004, 12), std('#3a2418')); cf.position.y = .043; mg.add(cf); const hd = new THREE.Mesh(new THREE.TorusGeometry(.025, .006, 6, 10, Math.PI), std('#f2efe6')); hd.rotation.z = -Math.PI / 2; hd.position.x = .04; mg.add(hd); g.add(mg); }
  hu.position.set(LAYOUT.human[0], 0, LAYOUT.human[2] - .03); hu.rotation.y = LAYOUT.humanYaw; cl.position.set(...LAYOUT.claude); cl.scale.setScalar(LAYOUT.claudeScale); cl.rotation.y = 0; ca.position.set(...LAYOUT.cat); ca.scale.setScalar(.8); ca.rotation.y = 0.35;
  ca.traverse((o) => { if (/^lid_/.test(o.name)) o.scale.y = .001; if (o.isMesh && /cushion/i.test((o.name || '') + (o.parent?.name || ''))) { o.material = o.material.clone(); o.material.color.set('#d9bd8c'); } });
  for (const m of [hu, cl, ca]) { m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(m); }
  // نورها
  const L1 = (c, i, p, d) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(...p); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.shadow.normalBias = 0.03; g.add(l); return l; };
  // نورپردازی فیزیکی (واحد کاندلا/لوکس): نور محیطی ضعیف شب، نور ماه از پنجره، لامپ گرم رومیزی، تابش آبی صفحهٔ لپ‌تاپ
  RectAreaLightUniformsLib.init();
  { const hm = new THREE.HemisphereLight('#3a4580', '#1c1618', 0.9); hm.name = 'hemiL'; g.add(hm); }
  const moon = new THREE.DirectionalLight('#8fa8ff', 1.4); moon.name = 'moonL'; moon.position.set(1.5, 3.2, -4); moon.target.position.set(0, .8, 0); g.add(moon, moon.target);
  const fill = new THREE.DirectionalLight('#aab4e8', .5); fill.position.set(-1.5, 2.5, 6); g.add(fill);
  const lampSpot = new THREE.SpotLight('#ffb866', 10, 8, .85, .7, 2); lampSpot.position.set(1.12, 1.4, -.3); lampSpot.target.position.set(.2, .78, -.1); lampSpot.castShadow = true; lampSpot.shadow.mapSize.set(2048, 2048); lampSpot.shadow.bias = -0.0005; lampSpot.shadow.normalBias = .02; g.add(lampSpot, lampSpot.target);
  L1('#ffcf90', .7, [1.12, 1.45, -.3], 6); L1('#ffd7a8', 2.4, [.5, 1.3, .8], 4);
  const screen = new THREE.RectAreaLight('#5f8dff', 7, .5, .32); screen.position.set(.22, 1.0, .0); screen.lookAt(-.35, 1.3, -.8); g.add(screen);
  return g;
}
export const SHOTS = {
  wide: { p: [-0.5, 1.8, 6.6], t: [-0.6, 0.85, -0.3], fov: 46, focus: 7.0 },
  human: { p: [1.0, 1.4, 3.4], t: [-1.1, 1.2, -0.45], fov: 30 },
  claude: { p: [0.5, 1.3, 3.0], t: [-0.1, 1.0, -0.44], fov: 34 },
  cat: { p: [0.45, 0.85, 3.0], t: [-0.25, 0.2, 0.95], fov: 32 },
  two: { p: [-0.2, 1.3, 4.3], t: [-0.65, 1.05, -0.4], fov: 42 },
  catEye: { p: [0.05, 0.42, 2.3], t: [-0.27, 0.27, 1.12], fov: 24 },
  // مسیر پن منحنی (کِرو) نمای تایم‌لپس S14: راست ← چپ؛ سه کلید برای منحنی (بعداً درون‌یابی Catmull-Rom)
  panA: { p: [2.4, 1.35, 3.6], t: [0.7, 1.0, -0.2], fov: 36 },
  panB: { p: [0.4, 1.45, 4.4], t: [0.1, 0.95, -0.3], fov: 38 },
  panC: { p: [-1.9, 1.3, 3.7], t: [-0.5, 1.0, -0.4], fov: 36 },
  statue: { p: [-.55, 1.05, 1.3], t: [-.85, .92, -.1], fov: 28 },
  // پیش از تایم‌لپس: کلاود گوشهٔ میز روبروی آدم (x≈.5)
  twoA: { p: [-0.4, 1.3, 5.0], t: [-0.4, 1.1, -0.45], fov: 44 },
  huA: { p: [0.55, 1.3, 0.5], t: [-1.25, 1.15, -0.45], fov: 40 },      // POV کلاود به آدم
  clA: { p: [-1.1, 1.35, 1.2], t: [0.5, 1.0, -0.5], fov: 38 },           // POV آدم به کلاود
  huOTS: { p: [2.0, 1.35, 0.4], t: [-1.25, 1.2, -0.45], fov: 30 },   // از پشت شانهٔ کلاود
  clOTS: { p: [-2.0, 1.6, 1.0], t: [0.5, 1.05, -0.5], fov: 34 },       // از پشت شانهٔ آدم
  // بعد از تایم‌لپس: کلاود پشت لپ‌تاپ
  huB: { p: [0.4, 1.3, 0.45], t: [-1.25, 1.15, -0.45], fov: 40 },
  clB: { p: [-0.95, 1.3, 0.3], t: [-0.1, 1.0, -0.44], fov: 40 },
  top: { p: [-0.4, 4.6, 1.2], t: [-0.4, 0.0, -0.6], fov: 40 },
};

// بوکهٔ چراغ‌های پشت: دیسک‌های دیافراگمی (روشن‌تر در لبه، لبهٔ نرم) که قطرشان از فاصلهٔ چراغ تا صفحهٔ فوکوس و میدان دید دوربین محاسبه می‌شود؛
// جمع‌شونده (additive) و با آزمون عمق، پس هرگز روی جلوی صحنه نمی‌افتند.
function discTexture() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 124); [[0, .8], [.7, .85], [.88, .9], [.97, .45], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`)); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function addBokeh(group, sh, H) {
  const tex = discTexture(), cam = new THREE.Vector3(...sh.p), focus = sh.focus || cam.distanceTo(new THREE.Vector3(...sh.t)), pxToM = (z) => 2 * z * Math.tan(THREE.MathUtils.degToRad(sh.fov) / 2) / H;
  const warm = ['#ffd9a0', '#ffb870', '#ffe9b8', '#ffc27a'], cool = ['#9ec0ff', '#ffd9a0', '#ff9a6a', '#ffe9b8', '#8fb4ff'], list = [];
  const winCols = ['#ffb347', '#ff8a5c', '#7fd6c8', '#a9c4ff', '#ffe08a', '#ff9fb8', '#ffffff', '#c4a3ff'];
  const winDepth = [-3.6, -26, -5.5, -14, -4, -9, -20, -3.3, -7, -32, -11]; // عمق مجازی نور پشت پنجره (برای عمق میدان)
  const WIN = { x0: -.38, x1: 2.18, y0: 1.27, y1: 2.93 }; // کادر داخلی پنجره
  for (let i = 0; i < 11; i++) list.push([WIN.x0 + hash(i, 1) * (WIN.x1 - WIN.x0), WIN.y0 + hash(i, 2) * (WIN.y1 - WIN.y0), -3.02, winCols[i % 8], .45 + hash(i, 4) * .5, 'win', .6 + hash(i, 12) * .4, winDepth[i % winDepth.length]]);
  for (const [lx0, ly0, lz, col, op, kind, sc, zv] of list) {
    let lx = lx0, ly = ly0;
    const z = cam.distanceTo(new THREE.Vector3(lx, ly, lz)), zc = Math.max(1, cam.z - (zv ?? lz)), coc = Math.min(95, 150 * Math.abs(zc - focus) / zc) * sc, size = Math.max(14, coc * 2) * pxToM(z);
    if (kind === 'win') { const r = size / 2; lx = Math.min(WIN.x1 - r, Math.max(WIN.x0 + r, lx)); ly = Math.min(WIN.y1 - r, Math.max(WIN.y0 + r, ly)); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, opacity: Math.min(1, op * (kind === 'win' ? 1.6 : 1) * (.95 - Math.min(.55, coc / 260))), depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(lx, ly, lz + .05); sp.scale.set(size, size, 1); group.add(sp);
  }
}
