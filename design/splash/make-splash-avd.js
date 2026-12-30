/* Qero — تولید اسپلش سیستمی اندروید ۱۲+ (AnimatedVectorDrawable) از همان مدل حرکت KD روی هندسهٔ G.
   اجرا: node design/splash/make-splash-avd.js  → resources/android/drawable/hk_splash_vd.xml و drawable-v31/hk_splash_icon.xml
   مسیرها هر ۲۵ms نمونه‌برداری و بین نمونه‌ها خطی درون‌یابی می‌شوند (ساختار مسیر ثابت، pathData قابل درون‌یابی). */
const G = require('./qero-geo.js'), A = require('./qero-anim.js'), fs = require('fs'), path = require('path');
const DUR = 800, N = 32, STEP = DUR / N;
const VP = 288, S = +(process.env.SPLASH_S || 0.078), ALPHA0 = +(process.env.SPLASH_A || 30);                      // نمای ۲۸۸dp؛ لوگو داخل دایرهٔ ۱۹۲dp جا می‌شود
const CX = 720, CY = 1052.5;                     // مرکز «۰» (نه کادر لوگو با ساقه)؛ فاصلهٔ بالا و پایین «۰» از دایره یکسان
const m = (x, y) => [VP / 2 + (x - CX) * S, VP / 2 + (y - CY) * S];
const f = (v) => (Math.round(v * 100) / 100).toString();
function dOf(b) {
  const n = b.v.length; let s = 'M' + f(b.v[0][0]) + ',' + f(b.v[0][1]);
  for (let k = 0; k < n; k++) {
    const q = (k + 1) % n, p0 = b.v[k], o = b.o[k], i = b.i[q], p1 = b.v[q];
    s += 'C' + f(p0[0] + o[0]) + ',' + f(p0[1] + o[1]) + ' ' + f(p1[0] + i[0]) + ',' + f(p1[1] + i[1]) + ' ' + f(p1[0]) + ',' + f(p1[1]);
  }
  return s + 'Z';
}
const bez = (pts) => dOf(G.toBezier(G.rounded(pts), m));
const gr = G.gapR('G'), pv = G.pivotFor('G'), pvm = m(pv.x, pv.y);
const FINALKEY = (() => { const st = A.stateKD(1, { alpha0: ALPHA0 }); return st; })();
function keyAt(u) {
  const st = A.stateKD(Math.min(1, u), { alpha0: ALPHA0 }), k = st.key, yo = st.final ? 0 : st.yOff;
  const par = Object.assign({}, k); if (st.final) par.phi = 0;
  par.edgeMin = Math.max(par.edgeMin || 0, 0.025);   // ساختار مسیر ثابت بماند
  let pts = G.keyPts(par).map(p => ({ x: p.x, y: p.y, r: p.r }));
  if (k.pitch && !st.final) { const c = Math.cos(k.pitch * Math.PI / 180); pts = pts.map(p => ({ x: p.x, y: 1640 + (p.y - 1640) * c, r: p.r })); }
  pts = pts.map(p => ({ x: p.x, y: p.y + yo, r: p.r }));
  return { d: bez(pts), n: G.rounded(pts).length };
}
const keys = [], alphas = [], ops = [];
for (let i = 0; i <= N; i++) { const u = i / N, st = A.stateKD(u, { alpha0: ALPHA0 }); keys.push(keyAt(u)); alphas.push(st.final ? 0 : -st.alpha); ops.push(st.ringOpacity); }
const nset = new Set(keys.map(k => k.n)); if (nset.size !== 1) throw new Error('key path structure changes: ' + [...nset]);
const pinR = G.T / 2 * S, c = pvm;
const pin = `M${f(c[0] - pinR)},${f(c[1])}a${f(pinR)},${f(pinR)} 0 1,0 ${f(2 * pinR)},0a${f(pinR)},${f(pinR)} 0 1,0 ${f(-2 * pinR)},0Z`;
const COL = '#CCFF00';
const vd = `<?xml version="1.0" encoding="utf-8"?>
<!-- ساختهٔ design/splash/make-splash-avd.js؛ دستی ویرایش نشود -->
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${VP}dp" android:height="${VP}dp" android:viewportWidth="${VP}" android:viewportHeight="${VP}">
    <group android:name="up" android:pivotX="${f(pvm[0])}" android:pivotY="${f(pvm[1])}" android:rotation="${f(alphas[0])}">
        <path android:name="pu" android:fillColor="${COL}" android:fillAlpha="${f(ops[0])}" android:pathData="${bez(G.upperPtsD())}"/>
    </group>
    <path android:name="pl" android:fillColor="${COL}" android:fillAlpha="${f(ops[0])}" android:pathData="${bez(G.lowerLeftPtsD(gr))}"/>
    <path android:name="pr" android:fillColor="${COL}" android:fillAlpha="${f(ops[0])}" android:pathData="${bez(G.lowerRightPtsD(gr))}"/>
    <path android:name="pk" android:fillColor="${COL}" android:pathData="${keys[0].d}"/>
</vector>
`;
const lin = '@android:interpolator/linear';
/* یک انیمیشن با کلیدفریم‌های کسری برای هر ویژگی (درست‌تر از چندین animator با startOffset) */
const holder = (prop, vt, vals, upto) => {
  let h = '';
  for (let i = 0; i <= upto; i++) h += `                    <keyframe android:fraction="${(i / N).toFixed(5)}" android:value="${vals[i]}"/>\n`;
  return `                <objectAnimator android:duration="${DUR}" android:interpolator="${lin}">\n                    <propertyValuesHolder android:propertyName="${prop}" android:valueType="${vt}">\n${h}                    </propertyValuesHolder>\n                </objectAnimator>\n`;
};
const target = (name, body) => `    <target android:name="${name}">\n        <aapt:attr name="android:animation">\n            <set xmlns:android="http://schemas.android.com/apk/res/android" android:ordering="together">\n${body}            </set>\n        </aapt:attr>\n    </target>\n`;
const fadeEnd = ops.findIndex(v => v >= 0.999); const fadeN = Math.max(1, fadeEnd);
const fadeVals = ops.map(v => f(Math.min(1, v)));
let ar = '<?xml version="1.0" encoding="utf-8"?>\n<!-- ساختهٔ design/splash/make-splash-avd.js؛ دستی ویرایش نشود -->\n<animated-vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt" android:drawable="@drawable/hk_splash_vd">\n';
ar += target('pk', holder('pathData', 'pathType', keys.map(k => k.d), N)) + target('up', holder('rotation', 'floatType', alphas.map(f), N));
for (const nm of ['pu', 'pl', 'pr']) ar += target(nm, holder('fillAlpha', 'floatType', fadeVals, N));
ar += '</animated-vector>\n';
const root = path.resolve(__dirname, '../../resources/android');
if (process.env.SPLASH_AVD && !process.env.SPLASH_DATA) { /* ۱.۴.۷۹: فایل AVD فقط با SPLASH_AVD=1 نوشته می‌شود؛ اسپلش سیستمی دیگر متحرک نیست */ fs.mkdirSync(root + '/drawable', { recursive: true }); fs.mkdirSync(root + '/drawable-v31', { recursive: true });
fs.writeFileSync(root + '/drawable/hk_splash_vd.xml', vd); fs.writeFileSync(root + '/drawable-v31/hk_splash_icon.xml', ar); }
fs.writeFileSync(process.env.SPLASH_DATA || (__dirname + '/splash-data.json'), JSON.stringify({ DUR, N, fadeN, pu: bez(G.upperPtsD()), pl: bez(G.lowerLeftPtsD(gr)), pr: bez(G.lowerRightPtsD(gr)), piv: [f(pvm[0]), f(pvm[1])], al: alphas.map(f), keys: keys.map(k => k.d) }));
console.log('ok; key path n =', [...nset][0], 'fadeN', fadeN, 'vd bytes', vd.length, 'avd bytes', ar.length);
