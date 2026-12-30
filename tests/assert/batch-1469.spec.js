/* ۱.۴.۶۴: اسپلش Qero، نام و نقطه‌های سه‌بعدی */
const { chromium } = require('playwright'); const path = require('path');
const INDEX = process.env.HK_INDEX || path.resolve(__dirname, '../../index.html');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { window.HK_SPLASH_TEST = true; });
  const p = await c.newPage(); await p.goto('file://' + INDEX);
  await p.waitForTimeout(500);
  let R = await p.evaluate(() => { const e = document.getElementById('hkSplash'); const cs = e && getComputedStyle(e); return { has: !!e, bg: cs && cs.backgroundColor, z: cs && +cs.zIndex, pos: cs && cs.position, title: document.title, stroke: e && getComputedStyle(e.querySelector('#hkSpPl')).fill }; });
  ok(R.has && R.pos === 'fixed' && R.bg === 'rgb(27, 27, 27)', 'اسپلش طوسی تیره و تمام‌صفحه هنگام باز شدن');
  ok(R.z > 100000, 'اسپلش بالاتر از همه (حتی قفل)');
  ok(/204, 255, 0|ccff00/i.test(R.stroke), 'رنگ لوگو #CCFF00');
  ok(R.title === 'Qero', 'نام نرم‌افزار Qero');
  await p.waitForTimeout(2400);
  R = await p.evaluate(() => ({ has: (function () { var e = document.getElementById('hkSplash'); return !!e && getComputedStyle(e).display !== 'none'; })(), lock: !!document.getElementById('appLockOverlay') }));
  ok(!R.has, 'اسپلش پس از پایان پنهان می‌شود');
  ok(R.lock, 'صفحهٔ قفل سر جایش است');
  const D = await p.evaluate(() => { const h = window.hkLoadingHtml('x'); const d = document.createElement('div'); d.innerHTML = h; document.body.appendChild(d); const i = d.querySelectorAll('.hk-loading-dots i'); const r = { n: i.length, an: getComputedStyle(i[0]).animationName, d2: getComputedStyle(i[1]).animationDelay, col: getComputedStyle(i[0]).backgroundColor }; d.remove(); return r; });
  ok(D.n === 3 && D.an === 'hkLoadOrbA' && /^0s$/.test(D.d2), 'سه نقطهٔ سه‌بعدی (مسیر جدا برای هر نقطه، از فیلم مرجع)');
  ok(D.col === 'rgb(8, 181, 245)', 'نقطه‌ها آبی نرم‌افزار');
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await c2.newPage(); await q.goto('file://' + INDEX); await q.waitForTimeout(300);
  ok(await q.evaluate(() => { var e = document.getElementById('hkSplash'); return !e || getComputedStyle(e).display === 'none'; }), 'در تست خودکار اسپلش مانع نمی‌شود');
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
