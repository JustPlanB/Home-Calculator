// انیمیشن پیش‌نمایش: همهٔ حرکت‌ها تابعی از زمان t (قطعی). استخوان‌ها از blender/rig.py.
// محورها (تجربی از آزمون pose): arm.X=بالا آوردن، head.Y=چرخش، head.X=تکان سر، spine.X=خم شدن، tail.Z=تکان.
import * as THREE from 'three';
const S = (x) => x * x * x * (x * (x * 6 - 15) + 10), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// نویز هموار قطعی (مجموع سینوس‌ها با فاز ثابت)
const wob = (t, seed, f = 1) => (Math.sin(t * f * 1.7 + seed * 5.1) + Math.sin(t * f * 2.9 + seed * 2.3) * .6 + Math.sin(t * f * .8 + seed * 7.7) * .8) / 2.4;
export function bind(chars) { // chars: {hu, cl, ca}
  const out = {};
  for (const [k, root] of Object.entries(chars)) {
    out[k] = {}; root.updateWorldMatrix(true, true); root.traverse((o) => { if (['hips', 'spine', 'head', 'arm_L', 'arm_R', 'torso', 'body', 'tail', 'root', 'lid_L', 'lid_R', 'leg_L', 'leg_R', 'thigh_L', 'thigh_R', 'shin_L', 'shin_R'].includes(o.name)) out[k][o.name] = { o, q: o.quaternion.clone(), s: o.scale.clone() }; });
    for (const n of ['arm_L', 'arm_R']) { const r = out[k][n]; if (!r) continue; let f = null; r.o.traverse((c) => { if (!f && /^fist/.test(c.name)) f = c; }); const sx = n === 'arm_R' ? 1 : -1;
      if (f) { const w = new THREE.Vector3(); f.getWorldPosition(w); r.fist = r.o.worldToLocal(w); } else if (k === 'cl') r.fist = r.o.worldToLocal(root.localToWorld(new THREE.Vector3(sx * .69, .6, 0))); } // کلاود: نوک بازو
    for (const n of ['leg_L', 'leg_R', 'thigh_L', 'thigh_R']) { const r = out[k][n]; if (r) r.fist = r.o.worldToLocal(root.localToWorld(new THREE.Vector3(n.endsWith('R') ? .11 : -.11, .54, .47))); } // آدم: زانو
    for (const n of ['shin_L', 'shin_R']) { const r = out[k][n]; if (r) r.fist = r.o.worldToLocal(root.localToWorld(new THREE.Vector3(n.endsWith('R') ? .11 : -.11, .08, .46))); } // مچ پا
  }
  if (out.hs) for (const n of ['leg_L', 'leg_R']) { const r = out.hs[n]; if (r) r.fist = r.o.worldToLocal(chars.hs.localToWorld(new THREE.Vector3(n.endsWith('R') ? .11 : -.11, .05, 0))); } // آدم ایستاده: مچ پا
  return out;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion();
export function pose(b, who, name, x = 0, y = 0, z = 0) { const r = b[who]?.[name]; if (!r) return; E.set(x, y, z); r.o.quaternion.copy(r.q).multiply(Q.setFromEuler(E)); }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion();
// دست (مشت) را به‌سمت نقطهٔ هدف جهانی می‌چرخاند (بازوی سخت، چرخش حول شانه)
export function reach(b, who, name, target, maxK = 1) {
  const r = b[who]?.[name]; if (!r || !r.fist) return; const o = r.o;
  o.quaternion.copy(r.q); o.scale.copy(r.s); o.updateWorldMatrix(true, false);
  o.getWorldPosition(_a); _b.copy(r.fist); o.localToWorld(_b);
  const d0 = _b.sub(_a), d1 = target.clone().sub(_a).normalize();
  const len0 = d0.length(), dist = target.clone().sub(_a).length(); if (maxK > 1) o.scale.y = r.s.y * Math.min(maxK, Math.max(1, dist / len0)); // تلسکوپی
  d0.normalize();
  const dq = new THREE.Quaternion().setFromUnitVectors(d0, d1);
  o.getWorldQuaternion(_q); _q.premultiply(dq); o.parent.getWorldQuaternion(_p); o.quaternion.copy(_p.invert().multiply(_q));
}
export function resetAll(b) { for (const g of Object.values(b)) for (const r of Object.values(g)) { r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); } }
// حالت‌ها
import { LAYOUT } from '../scene/room.mjs';
const LP = LAYOUT.laptop, KY = LAYOUT.laptopScale; // کیبورد: جلوی لپ‌تاپ، سمت کلاود
const KB = { x: LP[0], y: LP[1] + .03 * KY, z: LP[2] - .06 * KY };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WALK = new THREE.CatmullRomCurve3([V(-1.5, 0, -.1), V(-2.3, 0, .7), V(-2.1, 0, 1.9), V(-1.1, 0, 2.3), V(-.95, 0, 1.2), V(-1.5, 0, .1)], false, 'catmullrom', .5);
let CL = V(LAYOUT.claude[0], LAYOUT.claude[1] + .35, LAYOUT.claude[2]); // سر کلاود (جهانی)
function lid(b, k, side) { const r = b.ca['lid_' + side]; if (r) r.o.scale.y = Math.max(.001, clamp(k)); }
export function animate(b, t, sh, ctx) {
  resetAll(b);
  const { talk, lap, u } = ctx; // talk: 'human'|'claude'|null ؛ lap: تایم‌لپس؟ ؛ u: پیشرفت نما 0..1
  // ——— گربه: همیشه آهسته (طنز تضاد در تایم‌لپس)
  const br = Math.sin(t * 2 * Math.PI / 3.2);
  if (b.ca.body) b.ca.body.o.scale.set(1, 1 + .02 * br, 1 + .035 * br);
  const eyeShot = ctx.cam === 'catEye';
  const flick = lap ? S(clamp((u - .42) / .3)) * (1 - S(clamp((u - .72) / .25))) : (Math.sin(t * .9) * .5 + .5) ** 3;
  pose(b, 'ca', 'tail', 0, 0, .18 * Math.sin(t * .8) + .55 * (eyeShot ? S(clamp((u - .45) / .25)) * (1 - S(clamp((u - .8) / .2))) : flick));
  pose(b, 'ca', 'head', .02 * br, .1 * Math.sin(t * .45), 0);
  let kL, kR; const bl = (period, ph, dur) => { const m = ((t + ph) % period) / dur; return m < 1 ? Math.sin(Math.PI * m) : 0; };
  if (eyeShot) { const bk = Math.sin(Math.PI * clamp((u - .52) / .16)); kL = kR = bk > 0 ? bk : 0; }
  else if (ctx.catSleep) kL = kR = 1;
  else if (lap) { const sl = S(clamp((u - .2) / .1)) * (1 - S(clamp((u - .34) / .12))); kL = kR = .3 + .7 * sl; }
  else kL = kR = bl(5.3, 1.1, .35);
  lid(b, kL, 'L'); lid(b, kR, 'R');
  if (lap) t = Math.floor(t * 4) / 4; // تایم‌لپس: حرکت آدم‌ها هر ۰٫۲۵ث یک‌بار نمونه می‌شود (فاصلهٔ بین عکس‌ها)؛ ریز حرکت‌ها گم می‌شود و فرم کلی می‌ماند
  // ——— آدم: نشسته، پا روی میز، فرمان می‌دهد؛ در تایم‌لپس: پا عوض می‌کند، بلند می‌شود، راه می‌رود، قهوه می‌خورد، برمی‌گردد و می‌نشیند
  // ——— جای کلاود: پیش از تایم‌لپس گوشهٔ میز روبروی آدم؛ با شروع تایم‌لپس می‌رود پشت لپ‌تاپ
  const clO = ctx.chars.cl, mvK = ctx.lapT0 == null ? 1 : S(clamp((t - ctx.lapT0) / 1.1)), cc0 = LAYOUT.claudeCorner, cc1 = LAYOUT.claude;
  clO.position.set(cc0[0] + (cc1[0] - cc0[0]) * mvK, cc0[1] + .16 * Math.sin(Math.PI * mvK), cc0[2] + (cc1[2] - cc0[2]) * mvK); clO.rotation.y = LAYOUT.claudeCornerYaw * (1 - mvK); clO.updateWorldMatrix(true, true);
  { let k = 0; const per = 3.7, m = ((t + 1.3) % per) / .17; k = m < 1 ? Math.sin(Math.PI * m) : 0; clO.traverse((o) => { if (o.isMesh && /^eye/.test(o.name)) { o.userData.s0 ??= o.scale.clone(); o.scale.copy(o.userData.s0); o.scale.y *= 1 - .88 * k; } }); } // پلک‌زدن کلاود
  const hu = ctx.chars.hu, hs = ctx.chars.hs, mug = ctx.room && ctx.room.getObjectByName('handMug'), LU = lap ? Math.floor(clamp(ctx.T.u) * ctx.T.n) / ctx.T.n : 0;
  const walk = 0, endK = S(clamp((LU - .9) / .1)); CL = V(clO.position.x, clO.position.y + .35, clO.position.z);
  const gH = lap ? 1 + (ctx.wh - 1) * endK : ctx.wh, gC = lap ? 1 + (ctx.wc - 1) * endK : ctx.wc;
  hu.visible = walk < .5; if (hs) hs.visible = walk >= .5; hu.updateWorldMatrix(true, true);
  const hl = (x, y, z) => hu.localToWorld(V(x, y, z));
  const H = { spine: [.02 * Math.sin(t * 1.0), .25, 0], head: [0, .6, 0] };
  const sh_ = (side) => { const r = b.hu['arm_' + side]; r.o.updateWorldMatrix(true, false); return r.o.getWorldPosition(new THREE.Vector3()); };
  const toward = (side, pt, R = .6) => sh_(side).add(pt.clone().sub(sh_(side)).normalize().multiplyScalar(R));
  // پاها روی میز، مچ‌ها روی هم؛ در تایم‌لپس سریع بین «راست روی چپ» و «چپ روی راست» عوض می‌شود
  const legIK = (side, ankle) => {
    const th = b.hu['thigh_' + side], sn = b.hu['shin_' + side]; if (!th || !sn) return; th.o.quaternion.copy(th.q); sn.o.quaternion.copy(sn.q); hu.updateWorldMatrix(true, true);
    const Hp = th.o.getWorldPosition(new THREE.Vector3()), L1 = .5, L2 = .46, d = ankle.clone().sub(Hp), D = Math.min(L1 + L2 - .01, d.length()), dir = d.clone().normalize();
    const a_ = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h_ = Math.sqrt(Math.max(0, L1 * L1 - a_ * a_)), up = V(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize();
    const knee = Hp.clone().add(dir.clone().multiplyScalar(a_)).add(up.multiplyScalar(h_));
    reach(b, 'hu', 'thigh_' + side, knee); hu.updateWorldMatrix(true, true); reach(b, 'hu', 'shin_' + side, ankle);
  };
  const DK = LAYOUT.laptop[1]; // سطح میز
  const swapE = lap ? 1 : 0, kSw = swapE * (.5 - .5 * Math.cos(2 * Math.PI * LU * 24));
  const AL = V(-.62, DK + .09, .08), AR = V(-.57, DK + .17 + .006 * Math.sin(t * .9), .1);
  legIK('L', AL.clone().lerp(AR, kSw)); legIK('R', AR.clone().lerp(AL, kSw));
  hu.updateWorldMatrix(true, true);
  // دست‌ها: بیکار = پشت سر؛ فرمان‌دادن = اشاره/کف دست/چانه/«ادامه بده» (وزن هموار gH؛ بدون پرش بین نماها)
  const rate = lap ? 2.6 : .55, ph = t * rate, cyc = (ph / (lap ? 2.0 : 3.4)) % 4, w = (i) => S(S(clamp(1 - Math.abs(cyc - i - .5) * 1.25)));
  const pt = toward('R', V(CL.x, CL.y, CL.z)), palm = hl(.12, 1.05, .65), chin = hl(0, 1.4, .22), go = hl(-.08 + .07 * Math.sin(t * (lap ? 9 : 4)), 1.0 + .03 * Math.cos(t * (lap ? 9 : 4)), .6);
  const gestR = hl(.15, .85, .4).lerp(pt, w(0)).lerp(palm, w(1)).lerp(chin, w(2)).lerp(go, w(3));
  const wl = S(clamp(1 - Math.abs(((ph / (lap ? 1.6 : 3)) % 3) - 1.5) * 1.3)), gestL = hl(-.15, .8, .35).lerp(toward('L', V(LP[0], LP[1] + .3, LP[2] + .1)), .85 * wl);
  // دست از توی بدنه رد نشود: هدف باید از جلوی سینه بگذرد (زاویهٔ بازو نسبت به شانه محدود می‌شود)
  const safeT = (side, Tw) => { const S0 = hu.worldToLocal(sh_(side)), l = hu.worldToLocal(Tw.clone()), d = l.clone().sub(S0), sx = Math.sign(S0.x) || 1; if (d.z > .03) { d.x = sx * Math.max(d.x * sx, -.12 * d.z + .02); d.y = Math.max(d.y, -.9 - d.z * 0); } return hu.localToWorld(S0.add(d)); };
  let tgtR = safeT('R', hl(.12, 1.55, -.1).lerp(gestR, gH)), tgtL = safeT('L', hl(-.12, 1.55, -.1).lerp(gestL, gH));
  const dW = lap && LU >= .27 && LU < .40 ? 1 : 0; // قهوه خوردن نشسته
  if (dW > 0) tgtR.lerp(hl(.04, 1.3 + .03 * Math.sin(t * 3), .2), dW);
  H.head = [(.04 + .02 * Math.sin(t * 1.0)) * (1 - gH) + .04 * Math.sin(t * (lap ? 3 : 2)) * gH, (.6 + .04 * Math.sin(t * .8)) * (1 - gH) + (.5 + .15 * Math.sin(t * .8)) * gH, 0]; H.spine = [.02, .25 + .06 * gH * Math.sin(t * .8), 0];
  if (hu.visible) { for (const [k, v] of Object.entries(H)) pose(b, 'hu', k, ...v); hu.updateWorldMatrix(true, true); reach(b, 'hu', 'arm_L', tgtL); reach(b, 'hu', 'arm_R', tgtR); }
  let mugAt = null, mugYaw = 0;
  if (hu.visible && dW > .02) { const r = b.hu.arm_R; hu.updateWorldMatrix(true, true); mugAt = r.o.localToWorld(r.fist.clone()); mugYaw = LAYOUT.humanYaw; }
  // ——— آدم ایستاده (نیمهٔ دوم تایم‌لپس): در اتاق قدم می‌زند و چند بار می‌ایستد و فکر می‌کند (دست روی چانه)
  if (hs && hs.visible) {
    const sN = clamp((LU - .5) / .4), q4 = sN * 4, fr = q4 - Math.floor(q4), think = fr > .72 ? 1 : 0, sM = (Math.floor(q4) + clamp(fr / .72)) / 4;
    const pt0 = WALK.getPointAt(Math.min(.999, sM)), tn = WALK.getTangentAt(Math.min(.999, sM)), yaw = Math.atan2(tn.x, tn.z) + think * .5 * Math.sin(Math.floor(q4) * 2.1), phz = sM * 60;
    hs.position.set(pt0.x, think ? 0 : .015 * Math.abs(Math.sin(phz)), pt0.z); hs.rotation.y = yaw; hs.updateWorldMatrix(true, true);
    const fw = V(Math.sin(yaw), 0, Math.cos(yaw)), hsL = (x, y, z) => hs.localToWorld(V(x, y, z)), A = 1 - think;
    pose(b, 'hs', 'spine', .06 * A * Math.sin(phz * 2) + .08 * think, .05 * A * Math.sin(phz), 0); pose(b, 'hs', 'head', .15 * think, think ? .4 * Math.sin(Math.floor(q4) * 1.7) : .25 * Math.sin(sM * 9), 0); hs.updateWorldMatrix(true, true);
    for (const [side, ph0, sx] of [['L', 0, -1], ['R', Math.PI, 1]]) { const sw = .6 * Math.sin(phz + ph0) * A, hip = hsL(sx * .11, .65, 0); reach(b, 'hs', 'leg_' + side, hip.clone().add(fw.clone().multiplyScalar(.6 * Math.sin(sw))).add(V(0, -.6 * Math.cos(sw) + .05 * A * Math.max(0, Math.cos(phz + ph0)), 0))); }
    hs.updateWorldMatrix(true, true);
    const shL = hs.getObjectByName('arm_L').getWorldPosition(V(0, 0, 0)), shR = hs.getObjectByName('arm_R').getWorldPosition(V(0, 0, 0));
    reach(b, 'hs', 'arm_L', shL.clone().add(fw.clone().multiplyScalar(.4 * Math.sin(phz) * A)).add(V(0, -.55, 0)));
    reach(b, 'hs', 'arm_R', shR.clone().add(fw.clone().multiplyScalar(-.4 * Math.sin(phz) * A)).add(V(0, -.55, 0)).lerp(hsL(.1, 1.36, .42), think));
  }
  if (mug) { mug.visible = !!mugAt; if (mugAt) { mug.position.copy(mugAt).add(V(0, .03, 0)); mug.rotation.set(0, mugYaw, 0); } }
  // ——— کلاود: پشت لپ‌تاپ، تایپ و کدنویسی؛ بازوی تلسکوپی تا کیبورد
  const C = { torso: [.12, -.2 * (talk ? 1 : .5), 0] };
  const cl = ctx.chars.cl; let tl = V(KB.x - .07, KB.y, KB.z), tr = V(KB.x + .07, KB.y, KB.z);
  const amp = lap ? 1 : Math.max(.6 * gC, ctx.claudeBusy ? .6 : 0), ty = t * (lap ? 16 : 9);
  {
    tl = V(KB.x - .08 + amp * .04 * Math.sin(ty * .4), KB.y + amp * .018 * Math.max(0, Math.sin(ty)), KB.z + amp * .03 * Math.sin(ty * .7 + 1));
    tr = V(KB.x + .08 + amp * .04 * Math.sin(ty * .43 + 2), KB.y + amp * .018 * Math.max(0, Math.sin(ty + 2.3)), KB.z + amp * .03 * Math.sin(ty * .8 + 3));
    C.torso = [.12 + amp * (.04 + .06 * Math.sin(ty * .5)), -.2 * (1 - amp * .5) - amp * (lap ? -.0 : .15) + .04 * wob(t, 6, 1), amp * .05 * Math.sin(ty * .3)];
  }
  if (ctx.id === 'S20' || ctx.id === 'S18') C.torso = [.28 + .03 * Math.sin(t * 1.2), -.3, 0]; // خسته/خمیده
  if (ctx.id === 'S22') C.torso[0] += .05 * Math.sin(t * 5);
  for (const [k, v] of Object.entries(C)) pose(b, 'cl', k, ...v);
  cl.updateWorldMatrix(true, true);
  const rest = (sx) => { const g = talk === 'claude' ? .08 * Math.sin(t * 3.1 + sx) : 0; return cl.localToWorld(V(sx * (.62 + g), .42 + g, .5)); };
  const tK = ctx.lapT0 == null ? 1 : mvK; // قبل از تایم‌لپس: بازوها آزاد/ژستی؛ بعد: تایپ
  reach(b, 'cl', 'arm_L', rest(-1).lerp(tl, tK), 1.5); reach(b, 'cl', 'arm_R', rest(1).lerp(tr, tK), 1.5);
}
// دوربین
const cr = (p0, p1, p2, p3, k) => { const k2 = k * k, k3 = k2 * k; return .5 * ((2 * p1) + (-p0 + p2) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k2 + (-p0 + 3 * p1 - 3 * p2 + p3) * k3); };
export function camAt(SHOTS, shot, t) {
  const u = clamp((t - shot.t0) / (shot.t1 - shot.t0));
  if (shot.cam === 'pan') { // دایرهٔ کامل (۳۶۰°) دور کاراکترها: از جلو-راست، به چپ، پشت، راست، تا جلو
    const c = V(-.55, 1.45, -.35), g = u < .65 ? u * .585 : .38 + (u - .65) / .35 * .62, phi = .9 - 2 * Math.PI * (g + .0 * S(u)), cs = Math.cos(phi), r = cs > 0 ? 4.4 : 2.5, p = V(c.x + 3.2 * Math.sin(phi), 1.35 + .2 * Math.sin(2 * phi), c.z + r * cs);
    const d = p.distanceTo(c), vf = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.atan(1.7 / d)) * 16 / 9));
    return { p: p.toArray(), t: [c.x, c.y, c.z], fov: Math.min(62, Math.max(38, vf)), base: SHOTS.wide };
  }
  const s = SHOTS[shot.cam] || SHOTS.wide, push = .05 * S(u) + .01; // فشار خیلی کم
  const p = s.p.map((v, i) => v + (s.t[i] - v) * push);
  return { p, t: s.t, fov: s.fov, base: s };
}
export { clamp, S, hash };
