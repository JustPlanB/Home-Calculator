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
  /* اسپلش وب/iOS (بی HkSys): شروع، Reduce Motion، بازگشت کوتاه؛ اندروید (HkSys ساختگی): اسپلش وب خاموش و appReady یک‌بار پس از بوت */
  const mk = async (opts, init) => {
    const cx = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, opts || {}));
    await cx.addInitScript(() => { window.HK_SPLASH_TEST = true; window.__T = { seen: 0, out: 0, off: 0, mv: 0, d0: '' };
      (function s() { var e = document.getElementById('hkSplash'), n = performance.now(); if (e) { if (!__T.seen) { __T.seen = n; __T.d0 = document.getElementById('hkSpKey').getAttribute('d'); } else if (!__T.mv && document.getElementById('hkSpKey').getAttribute('d') !== __T.d0) __T.mv = n; if (e.className === 'hk-sp-out' && !__T.out) __T.out = n; if (e.className === 'hk-sp-off' && !__T.off) __T.off = n; } requestAnimationFrame(s); })(); });
    if (init) await cx.addInitScript(init);
    const pg = await cx.newPage(); await pg.goto('file://' + INDEX); await pg.waitForTimeout(1700); return pg;
  };
  {
    const q = await mk();
    const C0 = await q.evaluate(() => ({ out: __T.out - __T.mv, off: __T.off - __T.out, hid: document.getElementById('hkSplash').className === 'hk-sp-off' }));
    ok(C0.out > 330 && C0.out < 700 && C0.hid, 'شروع وب/iOS: انیمیشن ≈۴۵۰ms سپس محو (' + Math.round(C0.out) + ')');
    await q.context().close();
  }
  {
    const q = await mk({ reducedMotion: 'reduce' });
    const R3 = await q.evaluate(() => ({ out: __T.out - __T.seen, hid: document.getElementById('hkSplash').className === 'hk-sp-off' }));
    ok(R3.out > 280 && R3.out < 520 && R3.hid, 'Reduce Motion: لوگوی ثابت ≈۳۰۰ms سپس محو (' + Math.round(R3.out) + ')');
    await q.context().close();
  }
  {
    const q = await mk();
    const T = await q.evaluate(async () => {
      hkSplashArm(); __T.out = 0; const t0 = performance.now();
      document.dispatchEvent(new Event('visibilitychange')); document.dispatchEvent(new Event('visibilitychange'));
      const early = document.getElementById('hkSplash').className; await new Promise(r => setTimeout(r, 450));
      return { early, out: __T.out - t0, hid: document.getElementById('hkSplash').className };
    });
    ok(T.early !== 'hk-sp-off' && T.out > 120 && T.out < 330, 'وب/iOS: بازگشت از پس‌زمینه انیمیشن کوتاه ≈۱۵۰ms؛ لمس تکراری فقط یک اجرا (' + Math.round(T.out) + ')');
    await q.waitForTimeout(500);
    ok(await q.evaluate(() => document.getElementById('hkSplash').className === 'hk-sp-off'), 'وب/iOS: پس از بازگشت اسپلش بسته می‌شود');
    await q.context().close();
  }
  {
    const q = await mk({}, () => { window.__ready = 0; window.__readyAt = 0; window.__loadAt = 0; window.HkSys = { sdk: () => 34, sysSplash: () => true, appReady: () => { __ready++; if (!__readyAt) __readyAt = performance.now(); } }; window.addEventListener('load', () => { __loadAt = performance.now(); }); });
    const H = await q.evaluate(() => ({ held: document.getElementById('hkSplash').className !== 'hk-sp-off', go: typeof hkSplashGo, op: document.getElementById('hkSpUp').getAttribute('opacity') }));
    ok(H.held && H.go === 'function' && H.op === '1', 'اندروید: اسپلش صفحه روی فریم شروع (با «۰» کاملاً دیده‌شده؛ همان عکس ثابت اسپلش سیستمی) می‌ماند تا بومی hkSplashGo() بزند');
    const F = await q.evaluate(() => { hkSplashFit(100, 200, 253.5); const v = document.querySelector('#hkSplash svg'), r = v.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.left), Math.round(r.top)]; });
    ok(F[0] === 576 && F[1] === 100 - 141 && F[2] === 200 - 107, 'اندروید: hkSplashFit از کادر «۰» اسپلش سیستمی مقیاس و جای لوگو را می‌سازد (۲× → عرض ۵۷۶، چپ −۴۱، بالا ۹۳)');
    await q.evaluate(() => hkSplashGo()); await q.waitForTimeout(900);
    const A = await q.evaluate(() => { const e = document.getElementById('hkSplash'); hkAppReady(); hkAppReady(); return { off: !e || e.className === 'hk-sp-off', ready: __ready, early: __readyAt > 0 && __readyAt <= __loadAt, seen: __T.seen }; });
    ok(A.off && A.seen > 0, 'اندروید: اسپلش داخل صفحه هم انیمیشن را پخش می‌کند (از همان فریم شروع اسپلش سیستمی) و بعد بسته می‌شود');
    ok(A.ready === 1 && A.early, 'اندروید: appReady یک‌بار و پیش از رویداد load (پایان بوت همگام)؛ تکرار و load بی‌اثر');
    ok(await q.evaluate(async () => { var n = 0; hkSplashArm(function () { n++; }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 200)); return n === 1 && document.getElementById('hkSplash').className === 'hk-sp-off'; }), 'اندروید: بازگشت از پس‌زمینه اسپلش وب پخش نمی‌کند و پس از Back فوراً ادامه می‌دهد');
    await q.context().close();
  }
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
